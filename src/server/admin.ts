import { z } from "zod";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { authorize, type Account } from "./auth";
import { fail, invalid, missing } from "./errors";
import { uploadImage } from "./integrations";
import { imageUrl } from "./catalog";

const id = z.uuid();
const name = z.string().trim().min(1).max(160);
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9._-]{0,63}$/);
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(160)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const sortOrder = z.int().min(0).max(999999);
const priceVnd = z
  .string()
  .regex(/^[1-9]\d{0,14}$/)
  .transform(BigInt);
const category = z.strictObject({
  name,
  slug,
  isActive: z.boolean().optional(),
});
const option = z.strictObject({ name, code, sortOrder: sortOrder.optional() });
const measure = z.number().positive().max(999);
const row = z
  .strictObject({
    size: code,
    length: measure,
    chest: measure.optional(),
    waist: measure.optional(),
    hips: measure.optional(),
  })
  .refine((v) => v.chest || v.waist || v.hips);
const guide = z.strictObject({
  unit: z.literal("cm"),
  basis: z.literal("garment"),
  rows: z
    .array(row)
    .min(1)
    .max(100)
    .refine((a) => new Set(a.map((r) => r.size)).size === a.length),
});
const product = z.strictObject({
  categoryId: id,
  name,
  slug,
  priceVnd,
  description: z.string().trim().min(1).max(5000).nullish(),
  material: name.nullish(),
  sizeGuide: guide.optional(),
});
const image = z.strictObject({
  altText: name,
  colorId: id.nullish(),
  sortOrder,
});
const variant = z.strictObject({
  sku: code,
  colorId: id,
  sizeId: id,
  isActive: z.boolean().optional(),
});
const adjustment = z.strictObject({
  variantId: id,
  delta: z
    .int()
    .min(-2147483647)
    .max(2147483647)
    .refine((n) => n !== 0),
  kind: z.enum(["RECEIPT", "ADJUSTMENT"]),
  reason: z.string().trim().min(1).max(500),
});
const byOrder = [{ sortOrder: "asc" }, { id: "asc" }] as const;
const include = {
  category: true,
  variants: {
    include: { color: true, size: true, inventory: true },
    orderBy: { sku: "asc" },
  },
  images: { orderBy: [...byOrder] },
} satisfies Prisma.ProductInclude;

export function pagination(params: URLSearchParams) {
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(1000000)
    .parse(params.get("page") ?? 1);
  const pageSize = z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .parse(params.get("pageSize") ?? 24);
  return { page, pageSize };
}
export type Page = ReturnType<typeof pagination>;
const range = ({ page, pageSize }: Page) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});
async function list<T>(
  page: Page,
  query: Promise<T[]>,
  count: Promise<number>,
) {
  const [items, total] = await Promise.all([query, count]);
  return { ...page, items, total };
}
export class AdminService {
  constructor(private db: PrismaClient) {}
  categories(page: Page, actor?: Account) {
    if (actor) authorize(actor, "ADMIN");
    const where = actor ? {} : { isActive: true };
    return list(
      page,
      this.db.category.findMany({
        where,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        ...range(page),
      }),
      this.db.category.count({ where }),
    );
  }
  saveCategory(actor: Account, body: unknown, key?: string) {
    authorize(actor, "ADMIN");
    return key
      ? this.db.category.update({
          where: { id: id.parse(key) },
          data: category.partial().parse(body),
        })
      : this.db.category.create({ data: category.parse(body) });
  }
  async options(actor: Account) {
    authorize(actor, "ADMIN");
    const [categories, colors, sizes] = await Promise.all([
      this.db.category.findMany({ orderBy: { name: "asc" } }),
      this.db.color.findMany({ orderBy: [...byOrder] }),
      this.db.size.findMany({ orderBy: [...byOrder] }),
    ]);
    return { categories, colors, sizes };
  }
  addOption(actor: Account, kind: "colors" | "sizes", body: unknown) {
    authorize(actor, "ADMIN");
    if (kind === "sizes")
      return this.db.size.create({ data: option.parse(body) });
    return this.db.color.create({
      data: option
        .extend({
          hex: z
            .string()
            .regex(/^#[0-9a-fA-F]{6}$/)
            .nullish(),
        })
        .parse(body),
    });
  }
  products(actor: Account, page: Page) {
    authorize(actor, "ADMIN");
    return list(
      page,
      this.db.product.findMany({
        ...range(page),
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        include: { category: true, _count: { select: { variants: true } } },
      }),
      this.db.product.count(),
    );
  }
  async detail(actor: Account, key: string) {
    authorize(actor, "ADMIN");
    const item = await this.db.product.findUniqueOrThrow({
      where: { id: id.parse(key) },
      include,
    });
    return {
      ...item,
      images: item.images.map((img) => ({ ...img, url: imageUrl(img.url) })),
    };
  }
  create(actor: Account, body: unknown) {
    authorize(actor, "ADMIN");
    return this.db.product.create({ data: product.parse(body) });
  }
  // Mọi thay đổi ảnh, SKU và thông tin chung đều khóa cùng một mẫu trước khi kiểm tra BR01.
  private change<T>(
    key: string,
    write: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    const productId = id.parse(key);
    return this.db.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: { updatedAt: new Date() },
      });
      const result = await write(tx);
      const current = await tx.product.findUniqueOrThrow({
        where: { id: productId },
        select: { status: true, categoryId: true, sizeGuide: true },
      });
      if (current.status === "ACTIVE") {
        const active = await tx.productVariant.findMany({
          where: { productId, isActive: true },
          select: { size: { select: { code: true } } },
        });
        if (
          !(await tx.category.count({
            where: { id: current.categoryId, isActive: true },
          }))
        )
          invalid("Hãy bật danh mục trước khi mở bán.");
        if (!active.length)
          invalid(
            "Cần ít nhất một biến thể đang bán. Hãy ẩn sản phẩm trước khi ngừng bán biến thể cuối.",
          );
        if (!(await tx.productImage.count({ where: { productId } })))
          invalid("Cần ít nhất một ảnh sản phẩm.");
        const parsed = guide.safeParse(current.sizeGuide);
        if (
          !parsed.success ||
          active.some(
            (v) => !parsed.data.rows.some((r) => r.size === v.size.code),
          )
        )
          invalid("Cần bảng số đo cho từng kích cỡ đang bán.");
      }
      return result;
    });
  }
  edit(actor: Account, key: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = product
      .partial()
      .extend({ status: z.enum(["ACTIVE", "HIDDEN", "DRAFT"]).optional() })
      .parse(body);
    return this.change(key, async (tx) => {
      if (data.status === "ACTIVE" && !data.sizeGuide) {
        const old = await tx.product.findUniqueOrThrow({ where: { id: key } });
        if (!old.sizeGuide) invalid("Hãy lưu bảng số đo trước khi mở bán.");
      }
      return tx.product.update({ where: { id: key }, data });
    });
  }
  addVariant(actor: Account, productId: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = variant.parse(body);
    return this.change(productId, (tx) =>
      tx.productVariant.create({
        data: { ...data, productId, inventory: { create: {} } },
      }),
    );
  }
  async toggle(actor: Account, key: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = z.strictObject({ isActive: z.boolean() }).parse(body);
    const item = await this.db.productVariant.findUniqueOrThrow({
      where: { id: id.parse(key) },
    });
    return this.change(item.productId, (tx) =>
      tx.productVariant.update({ where: { id: key }, data }),
    );
  }
  async addImage(actor: Account, productId: string, form: FormData) {
    authorize(actor, "ADMIN");
    const { file, sortOrder, colorId, ...rest } = Object.fromEntries(form);
    if (!(file instanceof File)) return invalid("Hãy chọn ảnh.");
    const data = image.parse({
      ...rest,
      sortOrder: Number(sortOrder ?? 0),
      colorId: colorId || null,
    });
    await this.db.product.findUniqueOrThrow({
      where: { id: id.parse(productId) },
    });
    if (data.colorId)
      await this.db.color.findUniqueOrThrow({ where: { id: data.colorId } });
    const uploaded = await uploadImage(file);
    return this.change(productId, (tx) =>
      tx.productImage.create({ data: { productId, ...data, ...uploaded } }),
    );
  }
  async editImage(actor: Account, key: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = image.partial().parse(body);
    const item = await this.db.productImage.findUniqueOrThrow({
      where: { id: id.parse(key) },
    });
    return this.change(item.productId, (tx) =>
      tx.productImage.update({ where: { id: key }, data }),
    );
  }
  inventory(actor: Account, page: Page, sku?: string) {
    authorize(actor, "ADMIN");
    const where = sku ? { sku: { contains: sku.trim().toUpperCase() } } : {};
    return list(
      page,
      this.db.productVariant.findMany({
        where,
        include: {
          product: { select: { name: true } },
          color: true,
          size: true,
          inventory: true,
        },
        orderBy: { sku: "asc" },
        ...range(page),
      }),
      this.db.productVariant.count({ where }),
    );
  }
  movements(actor: Account, page: Page, sku?: string) {
    authorize(actor, "ADMIN");
    const where = sku
      ? { inventory: { variant: { sku: code.parse(sku) } } }
      : {};
    return list(
      page,
      this.db.inventoryMovement.findMany({
        where,
        include: {
          actor: { select: { fullName: true } },
          inventory: { select: { variant: { select: { sku: true } } } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...range(page),
      }),
      this.db.inventoryMovement.count({ where }),
    );
  }
  adjust(actor: Account, body: unknown) {
    authorize(actor, "ADMIN");
    const data = adjustment.parse(body);
    const { variantId, delta, kind } = data;
    if (kind === "RECEIPT" && delta < 0)
      invalid("Số lượng nhập hàng phải dương.");
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.inventory.updateMany({
        where: {
          variantId,
          availableQty:
            delta < 0 ? { gte: -delta } : { lte: 2147483647 - delta },
        },
        data: { availableQty: { increment: delta } },
      });
      if (!count) {
        if (!(await tx.inventory.findUnique({ where: { variantId } })))
          missing();
        fail(409, "INVALID_STOCK", "Số lượng vượt quá giới hạn tồn kho.");
      }
      const movement = await tx.inventoryMovement.create({
        data: { ...data, actorId: actor.id },
      });
      const { availableQty } = await tx.inventory.findUniqueOrThrow({
        where: { variantId },
      });
      return { movement, availableQty };
    });
  }
  orders(actor: Account, page: Page) {
    authorize(actor, "ADMIN", "STAFF");
    return list(
      page,
      this.db.order.findMany({
        select: {
          code: true,
          recipientName: true,
          totalVnd: true,
          status: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...range(page),
      }),
      this.db.order.count(),
    );
  }
}
