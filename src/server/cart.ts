import { SIZES } from "../lib/sizes";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { authorize, type Account } from "./auth";
import { imageUrl, type Product } from "./catalog";
import { fail, invalid, missing } from "./errors";

const quantity = z.int().positive().max(2147483647);
const money = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine((s) => s.length < 19 || s <= "9223372036854775807");
const line = z.strictObject({
  variantId: z.uuid(),
  quantity,
  seenPriceVnd: money,
});
const items = z
  .array(line)
  .max(100)
  .refine((rows) => new Set(rows.map((r) => r.variantId)).size === rows.length);
const mergeBody = z.strictObject({
  mergeKey: z.string().trim().min(1).max(128),
  items,
});
const updateBody = z.strictObject({ quantity, seenPriceVnd: money.optional() });
export type CartInput = z.infer<typeof line>;
const selection = {
  id: true,
  isActive: true,
  color: { select: { id: true, name: true } },
  size: { select: { name: true, code: true } },
  inventory: { select: { availableQty: true } },
  product: {
    select: {
      name: true,
      slug: true,
      priceVnd: true,
      status: true,
      category: { select: { isActive: true } },
      images: {
        select: { url: true, colorId: true },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      },
    },
  },
} satisfies Prisma.ProductVariantSelect;
type Variant = Prisma.ProductVariantGetPayload<{ select: typeof selection }>;
function selling(v: Variant) {
  return (
    v.isActive &&
    v.product.status === "ACTIVE" &&
    v.product.category.isActive &&
    SIZES.some((code) => code === v.size.code) &&
    v.product.images.some((i) => i.colorId === v.color.id)
  );
}
function describe(v: Variant) {
  const p = v.product;
  const photo = p.images.find((i) => i.colorId === v.color.id);
  return {
    name: p.name,
    slug: p.slug,
    color: v.color.name,
    size: v.size.name,
    url: photo ? imageUrl(photo.url) : null,
    priceVnd: String(p.priceVnd),
    availableQty: v.inventory?.availableQty ?? 0,
    active: selling(v),
  };
}
type Info = ReturnType<typeof describe>;
export function shippingFee() {
  const fee = process.env.SHIPPING_FEE_VND ?? "30000";
  if (!/^\d{1,15}$/.test(fee)) throw Error("Phí giao hàng chưa hợp lệ.");
  return BigInt(fee);
}
function present(
  rows: CartInput[],
  details: Map<string, Info>,
  version: bigint,
) {
  let subtotal = 0n;
  const items = rows.map((row) => {
    const data = details.get(row.variantId);
    const active = data?.active ?? false;
    const price = data?.priceVnd ?? row.seenPriceVnd;
    const lineTotal = active ? BigInt(price) * BigInt(row.quantity) : 0n;
    subtotal += lineTotal;
    return {
      ...row,
      name: data?.name ?? "Sản phẩm ngừng bán",
      slug: data?.slug ?? "",
      url: data?.url ?? null,
      color: data?.color ?? "",
      size: data?.size ?? "",
      availableQty: data?.availableQty ?? 0,
      priceVnd: price,
      lineTotalVnd: String(lineTotal),
      active,
      priceChanged: active && price !== row.seenPriceVnd,
      overStock: active && row.quantity > (data?.availableQty ?? 0),
    };
  });
  const shipping = subtotal > 0n ? shippingFee() : 0n;
  return {
    version: String(version),
    items,
    subtotalVnd: String(subtotal),
    shippingVnd: String(shipping),
    totalVnd: String(subtotal + shipping),
    ready:
      items.length > 0 &&
      items.every((i) => i.active && !i.overStock && !i.priceChanged),
  };
}
export type CartView = ReturnType<typeof present>;
export function sampleCart(input: unknown, products: Product[]) {
  const rows = z.strictObject({ items }).parse(input).items;
  const details = new Map<string, Info>();
  for (const p of products)
    for (const v of p.variants)
      details.set(v.id, {
        name: p.name,
        slug: p.slug,
        color: v.color.name,
        size: v.size.name,
        url: p.images.find((i) => i.colorId === v.color.id)?.url ?? null,
        priceVnd: p.priceVnd,
        availableQty: v.availableQty,
        active: true,
      });
  return present(rows, details, 0n);
}

async function snapshot(db: Prisma.TransactionClient, userId: string) {
  const cart = await db.cart.findUnique({
    where: { userId },
    select: {
      version: true,
      items: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          variantId: true,
          quantity: true,
          seenPriceVnd: true,
        },
      },
    },
  });
  return {
    rows: (cart?.items ?? []).map(({ variantId, quantity, seenPriceVnd }) => ({
      variantId,
      quantity,
      seenPriceVnd: String(seenPriceVnd),
    })),
    version: cart?.version ?? 0n,
  };
}
export async function checkoutCart(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const { rows, version } = await snapshot(tx, userId);
  const variants = await tx.productVariant.findMany({
    where: { id: { in: rows.map((row) => row.variantId) } },
    select: { ...selection, sku: true },
  });
  return {
    cart: present(
      rows,
      new Map(variants.map((v) => [v.id, describe(v)])),
      version,
    ),
    skus: new Map(variants.map((v) => [v.id, v.sku])),
  };
}
type LockedCart = { id: string; version: bigint };
export class CartService {
  constructor(private db: PrismaClient) {}
  async preview(input: unknown) {
    const rows = z.strictObject({ items }).parse(input).items;
    return this.priceRows(rows, 0n, true);
  }
  private async priceRows(rows: CartInput[], version: bigint, guest = false) {
    if (!rows.length) return present([], new Map(), version);
    const variants = await this.db.productVariant.findMany({
      where: { id: { in: rows.map((r) => r.variantId) } },
      select: selection,
    });
    return present(
      rows,
      new Map(
        variants
          .filter((v) => (guest ? selling(v) : v.product.status !== "DRAFT"))
          .map((v) => [v.id, describe(v)]),
      ),
      version,
    );
  }
  async read(user: Account) {
    authorize(user, "CUSTOMER");
    const { rows, version } = await this.db.$transaction(
      (tx) => snapshot(tx, user.id),
      {
        isolationLevel: "RepeatableRead",
      },
    );
    return this.priceRows(rows, version);
  }
  private async write(
    user: Account,
    apply: (tx: Prisma.TransactionClient, cart: LockedCart) => Promise<boolean>,
  ) {
    authorize(user, "CUSTOMER");
    await this.db.$transaction(
      async (tx) => {
        await tx.$executeRaw`INSERT INTO carts (id,user_id) VALUES (${randomUUID()}::uuid,${user.id}::uuid) ON CONFLICT (user_id) DO NOTHING`;
        const [cart] = await tx.$queryRaw<
          LockedCart[]
        >`SELECT id,version FROM carts WHERE user_id=${user.id}::uuid FOR UPDATE`;
        if (await apply(tx, cart))
          await tx.cart.update({
            where: { id: cart.id },
            data: { version: { increment: 1 } },
          });
      },
      { timeout: 15000 },
    );
    return this.read(user);
  }
  change(
    user: Account,
    key: string,
    input: unknown,
    remove: boolean,
    expected: string | null,
  ) {
    const variantId = z.uuid().parse(key);
    const data = remove ? null : updateBody.parse(input);
    return this.write(user, async (tx, { id: cartId, version }) => {
      if (expected !== null && String(version) !== expected)
        fail(
          409,
          "CART_CHANGED",
          "Giỏ hàng đã thay đổi. Vui lòng tải lại giỏ.",
        );
      const where = { cartId_variantId: { cartId, variantId } };
      if (!data)
        return (
          (await tx.cartItem.deleteMany({ where: { cartId, variantId } }))
            .count > 0
        );
      const v = await tx.productVariant.findFirst({
        where: {
          id: variantId,
          isActive: true,
          product: {
            status: "ACTIVE",
            category: { isActive: true },
            images: { some: {} },
          },
        },
        select: selection,
      });
      if (!v || !selling(v))
        return fail(409, "UNAVAILABLE_ITEM", "Sản phẩm này đã ngừng bán.");
      const current = await tx.cartItem.findUnique({ where });
      const stock = await tx.inventory.findUnique({ where: { variantId } });
      if (
        data.quantity > (stock?.availableQty ?? 0) &&
        (!current || data.quantity >= current.quantity)
      )
        fail(409, "OUT_OF_STOCK", "Số lượng vượt quá tồn kho hiện tại.");
      const seenPriceVnd = data.seenPriceVnd
        ? BigInt(data.seenPriceVnd)
        : (current?.seenPriceVnd ?? v.product.priceVnd);
      const values = { quantity: data.quantity, seenPriceVnd };
      await tx.cartItem.upsert({
        where,
        create: { cartId, variantId, ...values },
        update: values,
      });
      return true;
    });
  }
  merge(user: Account, input: unknown) {
    const { mergeKey, items } = mergeBody.parse(input);
    if (!items.length) invalid("Giỏ cần gộp đang trống.");
    const requestHash = createHash("sha256")
      .update(
        JSON.stringify(
          [...items].sort((a, b) => a.variantId.localeCompare(b.variantId)),
        ),
      )
      .digest("hex");
    return this.write(user, async (tx, { id: cartId }) => {
      const before = await tx.cartMerge.findUnique({
        where: { cartId_mergeKey: { cartId, mergeKey } },
      });
      if (before) {
        if (before.requestHash !== requestHash)
          fail(409, "KEY_REUSED", "Mã gộp đã dùng cho một giỏ khác.");
        return false;
      }
      const ids = items.map((i) => i.variantId);
      const variants = await tx.productVariant.findMany({
        where: { id: { in: ids } },
        select: { id: true, product: { select: { priceVnd: true } } },
      });
      if (variants.length !== items.length) return missing();
      const prices = new Map(variants.map((v) => [v.id, v.product.priceVnd]));
      const existing = await tx.cartItem.findMany({
        where: { cartId, variantId: { in: ids } },
      });
      const fresh: Prisma.CartItemCreateManyInput[] = [];
      for (const item of items) {
        const old = existing.find((row) => row.variantId === item.variantId);
        const price = BigInt(item.seenPriceVnd);
        if (old) {
          // Giữ cảnh báo nếu giá ở một trong hai giỏ đã khác giá hiện tại.
          const seenPriceVnd =
            price === prices.get(item.variantId) ? old.seenPriceVnd : price;
          const total = quantity.parse(old.quantity + item.quantity);
          await tx.cartItem.update({
            where: { id: old.id },
            data: { quantity: total, seenPriceVnd },
          });
        } else fresh.push({ ...item, cartId, seenPriceVnd: price });
      }
      if (fresh.length) await tx.cartItem.createMany({ data: fresh });
      await tx.cartMerge.create({ data: { cartId, mergeKey, requestHash } });
      return true;
    });
  }
}
