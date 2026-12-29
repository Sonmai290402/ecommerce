import { config } from "dotenv";
import { createDatabase } from "../src/server/database";
import { samples, sampleCategory } from "../src/server/sample-products";

config({ path: [".env.local", ".env"], quiet: true });

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url || !["development", "test"].includes(process.env.APP_ENV ?? "") ||
      process.env.NODE_ENV === "production" || !/_(dev|test)$/.test(new URL(url).pathname)) {
    throw new Error("Chỉ nạp mẫu vào cơ sở dữ liệu riêng có đuôi _dev hoặc _test.");
  }
  const db = createDatabase(url);
  try {
    await db.$transaction(async (tx) => {
      const admin = await tx.user.upsert({
        where: { email: "admin@yolo.invalid" }, update: {},
        create: {
          email: "admin@yolo.invalid", fullName: "Quản trị mẫu", role: "ADMIN",
          passwordHash: "disabled", status: "DISABLED",
        },
      });
      const category = await tx.category.upsert({
        where: { slug: sampleCategory.slug }, update: {},
        create: { ...sampleCategory, imageAssetKey: "demo/product-preview" },
      });
      for (const { variants, ...data } of samples) {
        // Giữ nguyên giá và sổ kho nếu chạy lại sau khi đã thử đặt hàng.
        if (await tx.product.findUnique({ where: { slug: data.slug } })) continue;
        const product = await tx.product.create({
          data: { ...data, categoryId: category.id, status: "ACTIVE" },
        });
        for (const [index, v] of variants.entries()) {
          const color = await tx.color.upsert({
            where: { code: v.color }, update: {},
            create: { code: v.color, name: v.name, hex: v.hex },
          });
          const size = await tx.size.upsert({
            where: { code: v.size }, update: {},
            create: { code: v.size, name: v.size, sortOrder: v.size === "M" ? 1 : 2 },
          });
          const variant = await tx.productVariant.create({
            data: { productId: product.id, colorId: color.id, sizeId: size.id, sku: v.sku },
          });
          await tx.productImage.create({
            data: {
              productId: product.id, colorId: color.id, sortOrder: index,
              assetKey: "demo/" + v.sku, url: "https://yolo.invalid/demo/" + v.color + ".svg",
              altText: data.name + " màu " + v.name.toLowerCase(),
            },
          });
          await tx.inventory.create({ data: { variantId: variant.id, availableQty: v.qty } });
          if (v.qty > 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId: variant.id, delta: v.qty, kind: "RECEIPT",
                actorId: admin.id, reason: "Nhập kho ban đầu cho dữ liệu mẫu",
              },
            });
          }
        }
      }
    }, { timeout: 30000 });
  } finally {
    await db.$disconnect();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
