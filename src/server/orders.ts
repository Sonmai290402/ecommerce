import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  OrderStatus,
  type Prisma,
  type PrismaClient,
} from "../generated/prisma/client";
import { authorize, type Account } from "./auth";
import type { Page } from "./admin";
import { imageUrl } from "./catalog";
import { checkoutCart } from "./cart";
import { fail, invalid, missing } from "./errors";

const checkout = z.strictObject({
  quoteId: z.string().length(64),
  recipientName: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[ .-]/g, ""))
    .pipe(z.string().regex(/^\+?\d{9,15}$/)),
  shippingAddress: z.string().trim().min(1).max(500),
  note: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => v || null),
  paymentMethod: z.literal("COD"),
});
function hash(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
function orderCode() {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" })
    .format(new Date())
    .replaceAll("-", "");
  return "YL-" + day + "-" + randomBytes(5).toString("hex").toUpperCase();
}
function outOfStock(): never {
  return fail(
    409,
    "OUT_OF_STOCK",
    "Số lượng còn lại đã thay đổi. Vui lòng kiểm tra giỏ hàng.",
  );
}
async function calculate(tx: Prisma.TransactionClient, userId: string) {
  const { cart, skus } = await checkoutCart(tx, userId);
  if (cart.items.some((row) => row.overStock)) outOfStock();
  if (!cart.ready)
    fail(
      409,
      "QUOTE_CHANGED",
      "Giỏ hàng trống hoặc có sản phẩm cần kiểm tra lại.",
    );
  if (BigInt(cart.totalVnd) > 9223372036854775807n)
    invalid("Tổng tiền vượt giới hạn. Hãy giảm số lượng sản phẩm.");
  const items = cart.items.map(
    ({
      variantId,
      name,
      color,
      size,
      quantity,
      priceVnd,
      url,
      lineTotalVnd,
    }) => ({
      variantId,
      name,
      color,
      size,
      quantity,
      unitPriceVnd: priceVnd,
      url,
      lineTotalVnd,
    }),
  );
  const { subtotalVnd, shippingVnd: shippingFeeVnd, totalVnd } = cart;
  const quoteId = hash([
    userId,
    cart.version,
    shippingFeeVnd,
    items.map(({ variantId, quantity, unitPriceVnd, name, color, size }) => [
      variantId,
      skus.get(variantId),
      quantity,
      unitPriceVnd,
      name,
      color,
      size,
    ]),
  ]);
  return {
    quote: { quoteId, items, subtotalVnd, shippingFeeVnd, totalVnd },
    skus,
  };
}
export type Quote = Awaited<ReturnType<typeof calculate>>["quote"];
const receipt = {
  code: true,
  status: true,
  paymentStatus: true,
  totalVnd: true,
} as const;
const summary = {
  ...receipt,
  createdAt: true,
  items: {
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      name: true,
      color: true,
      size: true,
      quantity: true,
      unitPriceVnd: true,
      variantId: true,
      variant: {
        select: {
          colorId: true,
          product: {
            select: {
              images: {
                select: { colorId: true, url: true },
                orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
              },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.OrderSelect;
type Summary = Prisma.OrderGetPayload<{ select: typeof summary }>;
function lines(row: Summary) {
  return row.items.map(({ variant, unitPriceVnd, ...item }) => {
    const photo = variant.product.images.find(
      (p) => p.colorId === variant.colorId,
    );
    return {
      ...item,
      url: photo ? imageUrl(photo.url) : null,
      unitPriceVnd: String(unitPriceVnd),
      lineTotalVnd: String(unitPriceVnd * BigInt(item.quantity)),
    };
  });
}
type StockLine = { id: string; variantId: string; quantity: number };
async function moveStock(
  tx: Prisma.TransactionClient,
  items: StockLine[],
  actorId: string,
  kind: "SALE" | "CANCEL",
) {
  // Luôn khóa theo cùng thứ tự khi hai đơn có nhiều biến thể chung.
  for (const { variantId, quantity } of [...items].sort((a, b) =>
    a.variantId.localeCompare(b.variantId),
  )) {
    const sale = kind === "SALE";
    const result = await tx.inventory.updateMany({
      where: {
        variantId,
        availableQty: sale ? { gte: quantity } : { lte: 2147483647 - quantity },
      },
      data: { availableQty: { increment: sale ? -quantity : quantity } },
    });
    if (!result.count) {
      if (sale) outOfStock();
      fail(
        409,
        "STOCK_LIMIT",
        "Không thể hoàn kho. Vui lòng liên hệ cửa hàng.",
      );
    }
  }
  await tx.inventoryMovement.createMany({
    data: items.map(({ id, variantId, quantity }) => ({
      variantId,
      orderItemId: id,
      actorId,
      kind,
      delta: kind === "SALE" ? -quantity : quantity,
    })),
  });
}
export class OrderService {
  constructor(private db: PrismaClient) {}
  async quote(user: Account) {
    authorize(user, "CUSTOMER");
    const { quote } = await this.db.$transaction(
      (tx) => calculate(tx, user.id),
      { isolationLevel: "RepeatableRead" },
    );
    return quote;
  }
  async place(user: Account, key: string | null, body: unknown) {
    authorize(user, "CUSTOMER");
    const userId = user.id;
    const requestKey = z.string().trim().min(1).max(128).parse(key);
    const data = checkout.parse(body);
    const requestHash = hash(data);
    return this.db.$transaction(
      async (tx) => {
        // Cùng khóa với mọi thao tác ghi giỏ. Đọc đơn cũ trước khi xét giỏ đã được dọn.
        await tx.$queryRaw`SELECT id FROM carts WHERE user_id=${userId}::uuid FOR UPDATE`;
        const prior = await tx.order.findUnique({
          where: { userId_requestKey: { userId, requestKey } },
          select: { ...receipt, requestHash: true },
        });
        if (prior) {
          const { requestHash: previous, ...order } = prior;
          if (previous !== requestHash)
            fail(
              409,
              "KEY_REUSED",
              "Yêu cầu đã tạo đơn với thông tin khác. Hãy kiểm tra đơn hàng của tôi.",
            );
          return { created: false, order };
        }
        // Giữ nguyên giá và trạng thái bán cho tới khi các dòng đơn được ghi xong.
        await tx.$queryRaw`
          SELECT v.id FROM carts c
          JOIN cart_items i ON i.cart_id = c.id
          JOIN product_variants v ON v.id = i.variant_id
          JOIN products p ON p.id = v.product_id
          JOIN categories g ON g.id = p.category_id
          WHERE c.user_id = ${userId}::uuid
          ORDER BY p.id, v.id FOR SHARE OF p, v, g`;
        const { quote, skus } = await calculate(tx, userId);
        if (data.quoteId !== quote.quoteId)
          fail(
            409,
            "QUOTE_CHANGED",
            "Giỏ hàng, giá hoặc phí giao đã thay đổi. Hãy xem lại trước khi đặt.",
          );
        const items = quote.items.map(
          ({ variantId, name, color, size, quantity, unitPriceVnd }) => ({
            id: randomUUID(),
            variantId,
            sku: skus.get(variantId)!,
            name,
            color,
            size,
            quantity,
            unitPriceVnd: BigInt(unitPriceVnd),
          }),
        );
        const { recipientName, phone, shippingAddress, note } = data;
        const order = await tx.order.create({
          data: {
            userId,
            code: orderCode(),
            requestKey,
            requestHash,
            recipientName,
            phone,
            shippingAddress,
            note,
            subtotalVnd: BigInt(quote.subtotalVnd),
            shippingFeeVnd: BigInt(quote.shippingFeeVnd),
            totalVnd: BigInt(quote.totalVnd),
            history: {
              create: { actorId: userId, stepNo: 1, toStatus: "PENDING" },
            },
            items: { createMany: { data: items } },
          },
          select: receipt,
        });
        await moveStock(tx, items, userId, "SALE");
        await tx.cart.update({
          where: { userId },
          data: { version: { increment: 1 }, items: { deleteMany: {} } },
        });
        return { created: true, order };
      },
      { timeout: 20000 },
    );
  }
  async list(user: Account, { page, pageSize }: Page, status?: string | null) {
    authorize(user, "CUSTOMER");
    const userId = user.id;
    const filter = status ? z.enum(OrderStatus).parse(status) : undefined;
    const byStatus = this.db.order.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    });
    const [rows, groups] = await this.db.$transaction(
      [
        this.db.order.findMany({
          where: { userId, status: filter },
          select: summary,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: pageSize,
          skip: (page - 1) * pageSize,
        }),
        byStatus,
      ],
      { isolationLevel: "RepeatableRead" },
    );
    const counts: Partial<Record<OrderStatus, number>> = {};
    for (const g of groups) counts[g.status] = g._count._all;
    const total = groups.reduce((sum, g) => sum + g._count._all, 0);
    return {
      page,
      pageSize,
      counts,
      total,
      items: rows.map((row) => ({ ...row, items: lines(row) })),
    };
  }
  async detail(user: Account, code: string) {
    authorize(user, "CUSTOMER");
    const row = await this.db.order.findFirst({
      where: { code, userId: user.id },
      select: {
        ...summary,
        recipientName: true,
        phone: true,
        shippingAddress: true,
        note: true,
        subtotalVnd: true,
        shippingFeeVnd: true,
        paidAt: true,
        history: {
          orderBy: { stepNo: "desc" },
          select: { stepNo: true, toStatus: true, createdAt: true },
        },
      },
    });
    if (!row) return missing();
    return { ...row, items: lines(row) };
  }
  async cancel(user: Account, code: string) {
    authorize(user, "CUSTOMER");
    const userId = user.id;
    return this.db.$transaction(
      async (tx) => {
        const where = { code, userId };
        const updated = await tx.order.updateMany({
          where: { ...where, status: "PENDING" },
          data: { status: "CANCELLED" },
        });
        if (!updated.count) {
          if (!(await tx.order.findFirst({ where, select: { id: true } })))
            return missing();
          fail(
            409,
            "INVALID_TRANSITION",
            "Chỉ có thể hủy đơn đang chờ xác nhận.",
          );
        }
        const { id, items, ...order } = await tx.order.findUniqueOrThrow({
          where: { code },
          select: {
            ...receipt,
            id: true,
            items: { select: { id: true, variantId: true, quantity: true } },
          },
        });
        await moveStock(tx, items, userId, "CANCEL");
        await tx.$executeRaw`UPDATE order_items SET restocked_qty=quantity, updated_at=now() WHERE order_id=${id}::uuid`;
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            actorId: userId,
            stepNo: 2,
            fromStatus: "PENDING",
            toStatus: "CANCELLED",
            reason: "Khách hàng yêu cầu hủy đơn.",
          },
        });
        return order;
      },
      { timeout: 20000 },
    );
  }
}
export type OrderDetail = Awaited<ReturnType<OrderService["detail"]>>;
export type OrderList = Awaited<ReturnType<OrderService["list"]>>;
