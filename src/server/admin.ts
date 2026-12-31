import { randomBytes } from "node:crypto";
import { newSlug } from "./slug";
import {
  countImagesByColor,
  MAX_IMAGES_PER_COLOR,
  imageLimitMessage,
} from "../lib/productImages";
import { MAX_STOCK } from "../lib/inventory";
import { SIZES } from "../lib/sizes";
import { z } from "zod";
import { Prisma, type PrismaClient } from "../generated/prisma/client";
import { authorize, type Account } from "./auth";
import { fail, invalid, missing } from "./errors";
import { uploadImage, discardUpload } from "./integrations";
import { categoryWithImage, imageUrl } from "./catalog";

const id = z.uuid();
const name = z.string().trim().min(1).max(160);
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9._-]{0,63}$/);
const sortOrder = z.int().min(0).max(999999);
const priceVnd = z
  .string()
  .regex(/^[1-9]\d{0,14}$/)
  .transform(BigInt);
const collection = z.strictObject({
  name,
  isActive: z.boolean().optional(),
});
const category = collection.extend({ parent: z.enum(["NAM", "NỮ"]) });
const option = z.strictObject({ name, code, sortOrder: sortOrder.optional() });
const measure = z.number().positive().max(999);
const row = z
  .strictObject({
    size: z.enum(SIZES),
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
  priceVnd,
  description: z.string().trim().min(1).max(5000).nullish(),
  material: name.nullish(),
  sizeGuide: guide.optional(),
});
const image = z.strictObject({
  altText: name,
  colorId: id,
  sortOrder,
});
const variant = z.strictObject({
  colorId: id,
  sizeId: id,
  isActive: z.boolean().optional(),
});
function createVariant(
  tx: Prisma.TransactionClient,
  productId: string,
  data: z.infer<typeof variant>,
) {
  const sku = "YOLO-" + randomBytes(10).toString("hex").toUpperCase();
  return tx.productVariant.create({
    data: { ...data, productId, sku, inventory: { create: {} } },
  });
}
const status = z.enum(["ACTIVE", "HIDDEN", "DRAFT"]);
const stockInput = z.strictObject({
  quantity: z.int().min(0).max(MAX_STOCK),
  revision: z.iso.datetime().optional(),
});
const stockReason = z.string().trim().min(1).max(500);
const editor = product.extend({
  parent: category.shape.parent,
  collectionIds: z
    .array(id)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
  id: id.optional(),
  revision: z.iso.datetime().optional(),
  status,
  sizeGuide: guide.nullish(),
  stockReason: stockReason.optional(),
  variants: z.array(
    variant.extend({ isActive: z.boolean(), stock: stockInput.optional() }),
  ),
  images: z.array(
    image.omit({ sortOrder: true }).extend({ id: id.optional() }),
  ),
});
const adjustment = z.strictObject({
  variantId: id,
  delta: z
    .int()
    .min(-MAX_STOCK)
    .max(MAX_STOCK)
    .refine((n) => n !== 0),
  kind: z.enum(["RECEIPT", "ADJUSTMENT"]),
  reason: stockReason,
});
function staleStock(): never {
  return fail(
    409,
    "STALE_STOCK",
    "Tồn kho đã thay đổi. Hãy tải lại trang và kiểm tra số lượng trước khi lưu.",
  );
}

async function recordStock(
  tx: Prisma.TransactionClient,
  actorId: string,
  data: z.infer<typeof adjustment>,
  expected?: { availableQty: number; updatedAt: Date },
) {
  const { variantId, delta } = data;
  // So khớp ngay lúc ghi vì đơn hàng có thể thay đổi tồn sau khi đọc.
  const { count } = await tx.inventory.updateMany({
    where: {
      variantId,
      updatedAt: expected?.updatedAt,
      availableQty:
        expected?.availableQty ??
        (delta < 0 ? { gte: -delta } : { lte: MAX_STOCK - delta }),
    },
    data: { availableQty: { increment: delta } },
  });
  if (!count) {
    if (expected) staleStock();
    if (!(await tx.inventory.findUnique({ where: { variantId } }))) missing();
    fail(409, "INVALID_STOCK", "Số lượng vượt quá giới hạn tồn kho.");
  }
  return tx.inventoryMovement.create({ data: { ...data, actorId } });
}
const byOrder = [{ sortOrder: "asc" }, { id: "asc" }] as const;
const include = {
  collections: { select: { collectionId: true } },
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
  async categories(page: Page, actor?: Account) {
    if (actor) authorize(actor, "ADMIN");
    const where = actor ? {} : { isActive: true };
    const result = await list(
      page,
      this.db.category.findMany({
        omit: { imageAssetKey: true },
        where,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        ...range(page),
      }),
      this.db.category.count({ where }),
    );
    return { ...result, items: result.items.map(categoryWithImage) };
  }
  groups(actor: Account, kind: "categories" | "collections") {
    authorize(actor, "ADMIN");
    const args = {
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    } as const;
    return kind === "categories"
      ? this.db.category
          .findMany(args)
          .then((rows) => rows.map(categoryWithImage))
      : this.db.collection.findMany(args);
  }
  parents() {
    return this.db.mainCategory.findMany({ orderBy: { name: "asc" } });
  }
  saveCollection(actor: Account, body: unknown, key?: string) {
    authorize(actor, "ADMIN");
    return key
      ? this.db.collection.update({
          where: { id: id.parse(key) },
          data: collection.partial().parse(body),
        })
      : this.db.$transaction(async (tx) => {
          const data = collection.parse(body);
          return tx.collection.create({
            data: { ...data, slug: await newSlug(tx, "collection", data.name) },
          });
        });
  }
  async deleteCategory(actor: Account, key: string) {
    authorize(actor, "ADMIN");
    try {
      return await this.db.category.delete({
        where: { id: id.parse(key) },
        select: { id: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      )
        fail(
          409,
          "CATEGORY_IN_USE",
          "Danh mục đang có sản phẩm. Hãy chuyển sản phẩm sang danh mục khác hoặc ẩn danh mục này.",
        );
      throw error;
    }
  }
  async saveCategory(actor: Account, body: unknown, key?: string) {
    authorize(actor, "ADMIN");
    const input = category
      .partial()
      .extend({ file: z.instanceof(File).optional() });
    const { file, ...fields } = input.parse(body);
    const create = key ? null : category.parse(fields);
    if (key) id.parse(key);
    const upload = file ? await uploadImage(file) : null;
    const cover = upload && {
      imageAssetKey: upload.assetKey,
      imageUrl: upload.url,
    };
    try {
      if (!create) {
        const updated = await this.db.category.update({
          where: { id: key },
          data: { ...fields, ...cover },
        });
        return categoryWithImage(updated);
      }
      if (!cover) return invalid("Hãy chọn ảnh danh mục.");
      const created = await this.db.$transaction(async (tx) => {
        return tx.category.create({
          data: {
            ...create,
            ...cover,
            slug: await newSlug(tx, "category", create.name),
          },
        });
      });
      return categoryWithImage(created);
    } catch (error) {
      if (upload) await discardUpload(upload.assetKey).catch(() => {});
      throw error;
    }
  }
  async options(actor: Account) {
    authorize(actor, "ADMIN");
    const [categories, colors, sizes, collections] = await Promise.all([
      this.db.category.findMany({ orderBy: { name: "asc" } }),
      this.db.color.findMany({ orderBy: [...byOrder] }),
      this.db.size.findMany({
        where: { code: { in: [...SIZES] } },
        orderBy: [...byOrder],
      }),
      this.db.collection.findMany({ orderBy: { name: "asc" } }),
    ]);
    return { categories, colors, sizes, collections };
  }
  addColor(actor: Account, body: unknown) {
    authorize(actor, "ADMIN");
    const data = option
      .extend({
        hex: z
          .string()
          .trim()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .toUpperCase(),
      })
      .parse(body);
    return this.db.color.create({ data });
  }
  private async checkSizes(tx: Prisma.TransactionClient, ids: string[]) {
    const unique = [...new Set(ids)];
    if (
      unique.length !==
      (await tx.size.count({
        where: { id: { in: unique }, code: { in: [...SIZES] } },
      }))
    )
      invalid("Chỉ sử dụng các cỡ S, M, L, XL và XXL.");
  }
  products(
    actor: Account,
    page: Page,
    filters: {
      q?: string;
      parent?: string;
      category?: string;
      collection?: string;
      status?: string;
    } = {},
  ) {
    authorize(actor, "ADMIN");
    const q = filters.q?.trim();
    const where: Prisma.ProductWhereInput = {
      collections: filters.collection
        ? { some: { collectionId: id.parse(filters.collection) } }
        : undefined,
      category: filters.parent
        ? { parent: category.shape.parent.parse(filters.parent) }
        : undefined,
      categoryId: filters.category ? id.parse(filters.category) : undefined,
      status: filters.status ? status.parse(filters.status) : undefined,
      OR: q
        ? [
            { name: { contains: q, mode: "insensitive" } },
            { variants: { some: { sku: { contains: q.toUpperCase() } } } },
          ]
        : undefined,
    };
    return list(
      page,
      this.db.product.findMany({
        ...range(page),
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        where,
        include: {
          category: true,
          _count: { select: { variants: true } },
          images: {
            orderBy: [...byOrder],
            take: 1,
            select: { url: true, altText: true },
          },
          variants: {
            select: { inventory: { select: { availableQty: true } } },
          },
        },
      }),
      this.db.product.count({ where }),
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
    return this.db.$transaction(async (tx) => {
      const data = product.parse(body);
      return tx.product.create({
        data: { ...data, slug: await newSlug(tx, "product", data.name) },
      });
    });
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
      await this.validatePublication(tx, productId);
      return result;
    });
  }
  private async validatePublication(
    tx: Prisma.TransactionClient,
    productId: string,
  ) {
    const current = await tx.product.findUniqueOrThrow({
      where: { id: productId },
      select: { status: true, categoryId: true },
    });
    if (current.status === "ACTIVE") {
      const active = await tx.productVariant.findMany({
        where: { productId, isActive: true },
        select: { colorId: true },
      });
      if (
        !(await tx.category.count({
          where: { id: current.categoryId, isActive: true },
        }))
      )
        invalid("Hãy bật danh mục trước khi mở bán.");
      if (!active.length)
        invalid(
          "Cần ít nhất một biến thể đang bán. Hãy tạm ngừng bán sản phẩm trước khi ngừng bán biến thể cuối.",
        );
      const photos = await tx.productImage.findMany({
        where: { productId },
        select: { colorId: true },
      });
      if (active.some((v) => !photos.some((p) => p.colorId === v.colorId)))
        invalid("Mỗi màu đang bán cần ít nhất một ảnh riêng.");
    }
  }

  async saveProduct(actor: Account, form: FormData) {
    authorize(actor, "ADMIN");
    let payload: unknown;
    try {
      payload = JSON.parse(String(form.get("product")));
    } catch {
      return invalid("Không đọc được thông tin sản phẩm.");
    }
    const {
      id: productId,
      revision,
      collectionIds,
      images,
      variants,
      stockReason: reason,
      sizeGuide,
      parent,
      ...data
    } = editor.parse(payload);
    const colors = new Set(variants.map((v) => v.colorId));
    if (!colors.size) invalid("Hãy chọn màu và kích cỡ sản phẩm.");
    if (images.some((p) => !colors.has(p.colorId)))
      invalid("Ảnh phải thuộc màu của biến thể sản phẩm.");
    if (
      variants.some(
        (v) => v.isActive && !images.some((p) => p.colorId === v.colorId),
      )
    )
      invalid("Mỗi màu đang bán cần ít nhất một ảnh riêng.");
    const counts = countImagesByColor(images);
    if ([...counts.values()].some((count) => count > MAX_IMAGES_PER_COLOR))
      invalid(imageLimitMessage);
    const files = new Map<number, Awaited<ReturnType<typeof uploadImage>>>();
    try {
      for (const [i, img] of images.entries()) {
        if (img.id) continue;
        const file = form.get("file-" + i);
        if (!(file instanceof File)) return invalid("Thiếu tệp ảnh.");
        files.set(i, await uploadImage(file));
      }
      return await this.db.$transaction(
        async (tx) => {
          const match = await tx.category.findFirst({
            where: { id: data.categoryId, parent },
            select: { id: true },
          });
          if (!match)
            invalid(
              "Danh mục không thuộc danh mục chính đã chọn. Hãy chọn lại danh mục.",
            );
          const fields = { ...data, sizeGuide: sizeGuide ?? undefined };
          if (productId && !revision)
            invalid("Thiếu phiên bản sản phẩm. Hãy tải lại trang.");
          const saved = productId
            ? await tx.product
                .update({
                  where: { id: productId, updatedAt: new Date(revision!) },
                  data: fields,
                })
                .catch((e) => {
                  if (e.code === "P2025")
                    fail(
                      409,
                      "STALE_PRODUCT",
                      "Sản phẩm đã thay đổi. Hãy tải lại trang trước khi sửa.",
                    );
                  throw e;
                })
            : await tx.product.create({
                data: {
                  ...fields,
                  slug: await newSlug(tx, "product", fields.name),
                },
              });
          const where = { productId: saved.id };
          if (collectionIds) {
            const allowed = await tx.collection.count({
              where: {
                id: { in: collectionIds },
                OR: [{ isActive: true }, { products: { some: where } }],
              },
            });
            if (allowed !== collectionIds.length)
              invalid("Bộ sưu tập không tồn tại hoặc đã ẩn.");
            await tx.productCollection.deleteMany({ where });
            if (collectionIds.length)
              await tx.productCollection.createMany({
                data: collectionIds.map((collectionId) => ({
                  ...where,
                  collectionId,
                })),
              });
          }
          const existing = await tx.productVariant.findMany({
            where,
            select: {
              id: true,
              colorId: true,
              sizeId: true,
              isActive: true,
              inventory: { select: { availableQty: true, updatedAt: true } },
            },
          });
          await this.checkSizes(
            tx,
            variants
              .filter(
                (v) =>
                  v.isActive ||
                  !existing.some(
                    (r) => r.sizeId === v.sizeId && r.colorId === v.colorId,
                  ),
              )
              .map((v) => v.sizeId),
          );
          const seen = new Set<string>();
          for (const { stock, ...v } of variants) {
            const key = v.colorId + ":" + v.sizeId;
            if (seen.has(key)) invalid("Tổ hợp màu và kích cỡ bị trùng.");
            seen.add(key);
            const row = existing.find(
              (r) => r.colorId === v.colorId && r.sizeId === v.sizeId,
            );
            if (row) {
              if (row.isActive !== v.isActive)
                await tx.productVariant.update({
                  where: { id: row.id },
                  data: { isActive: v.isActive },
                });
              if (!stock) continue;
              if (
                !row.inventory ||
                row.inventory.updatedAt.toISOString() !== stock.revision
              )
                staleStock();
              const delta = stock.quantity - row.inventory.availableQty;
              if (!delta) continue;
              if (!reason) invalid("Hãy nhập lý do điều chỉnh tồn kho.");
              await recordStock(
                tx,
                actor.id,
                {
                  variantId: row.id,
                  delta,
                  kind: "ADJUSTMENT",
                  reason,
                },
                row.inventory,
              );
            } else {
              if (stock?.revision) staleStock();
              const created = await createVariant(tx, where.productId, v);
              if (stock?.quantity)
                await recordStock(tx, actor.id, {
                  variantId: created.id,
                  delta: stock.quantity,
                  kind: "RECEIPT",
                  reason: "Nhập tồn đầu kỳ khi tạo biến thể",
                });
            }
          }
          if (existing.some((v) => !seen.has(v.colorId + ":" + v.sizeId)))
            invalid("Hãy ngừng bán thay vì xóa biến thể đã lưu.");
          const retained = images.flatMap((img) => (img.id ? [img.id] : []));
          if (new Set(retained).size !== retained.length)
            invalid("Ảnh bị lặp.");
          await tx.productImage.deleteMany({
            where: { ...where, id: { notIn: retained } },
          });
          for (const [sortOrder, { id, ...meta }] of images.entries()) {
            if (id)
              await tx.productImage.update({
                where: { id, ...where },
                data: { ...meta, sortOrder },
              });
            else
              await tx.productImage.create({
                data: {
                  ...where,
                  ...meta,
                  sortOrder,
                  ...files.get(sortOrder)!,
                },
              });
          }
          await this.validatePublication(tx, saved.id);
          return { id: saved.id };
        },
        { timeout: 20000 },
      );
    } catch (error) {
      await Promise.allSettled(
        [...files.values()].map((file) => discardUpload(file.assetKey)),
      );
      throw error;
    }
  }

  edit(actor: Account, key: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = product
      .partial()
      .extend({ status: status.optional() })
      .parse(body);
    return this.change(key, async (tx) => {
      return tx.product.update({ where: { id: key }, data });
    });
  }
  addVariant(actor: Account, productId: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = variant.parse(body);
    return this.change(productId, async (tx) => {
      await this.checkSizes(tx, [data.sizeId]);
      return createVariant(tx, productId, data);
    });
  }
  async toggle(actor: Account, key: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = z.strictObject({ isActive: z.boolean() }).parse(body);
    const item = await this.db.productVariant.findUniqueOrThrow({
      where: { id: id.parse(key) },
    });
    return this.change(item.productId, async (tx) => {
      if (data.isActive) await this.checkSizes(tx, [item.sizeId]);
      return tx.productVariant.update({ where: { id: key }, data });
    });
  }
  private async checkImageSlot(
    db: Prisma.TransactionClient,
    productId: string,
    colorId: string,
    exceptId?: string,
  ) {
    const count = await db.productImage.count({
      where: {
        productId,
        colorId,
        id: exceptId ? { not: exceptId } : undefined,
      },
    });
    if (count >= MAX_IMAGES_PER_COLOR) invalid(imageLimitMessage);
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
    if (
      !(await this.db.productVariant.count({
        where: { productId, colorId: data.colorId },
      }))
    )
      invalid("Màu ảnh phải thuộc sản phẩm.");
    await this.checkImageSlot(this.db, productId, data.colorId);
    const uploaded = await uploadImage(file);
    try {
      return await this.change(productId, async (tx) => {
        // Kiểm tra lại sau khi khóa sản phẩm để tránh hai lượt tải cùng lấy chỗ cuối.
        await this.checkImageSlot(tx, productId, data.colorId);
        return tx.productImage.create({
          data: { productId, ...data, ...uploaded },
        });
      });
    } catch (error) {
      await discardUpload(uploaded.assetKey).catch(() => {});
      throw error;
    }
  }
  async editImage(actor: Account, key: string, body: unknown) {
    authorize(actor, "ADMIN");
    const data = image.partial().parse(body);
    const item = await this.db.productImage.findUniqueOrThrow({
      where: { id: id.parse(key) },
    });
    return this.change(item.productId, async (tx) => {
      const colorId = data.colorId ?? item.colorId;
      if (
        !colorId ||
        !(await tx.productVariant.count({
          where: { productId: item.productId, colorId },
        }))
      )
        invalid("Màu ảnh phải thuộc sản phẩm.");
      if (data.colorId)
        await this.checkImageSlot(tx, item.productId, data.colorId, key);
      return tx.productImage.update({ where: { id: key }, data });
    });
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
      const movement = await recordStock(tx, actor.id, data);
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
