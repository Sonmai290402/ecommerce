import type { Prisma } from "../generated/prisma/client";
import { normalized } from "../lib/catalogFilters";
const fallback = {
  product: "san-pham",
  category: "danh-muc",
  collection: "bo-suu-tap",
};

// Chỉ gọi trong giao dịch tạo bản ghi. Giữ chỗ cho hậu tố trong giới hạn 160 ký tự.
export async function newSlug(
  tx: Prisma.TransactionClient,
  kind: keyof typeof fallback,
  name: string,
) {
  const base =
    normalized(name)
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 150)
      .replace(/^-|-$/g, "") || fallback[kind];
  // Tuần tự hóa các lần tạo trong cùng bảng, kể cả khi tên gốc đã kết thúc bằng -2.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"yolo-slug-" + kind}))`;
  const args = {
    where: { OR: [{ slug: base }, { slug: { startsWith: base + "-" } }] },
    select: { slug: true as const },
  };
  const rows =
    kind === "category"
      ? await tx.category.findMany(args)
      : kind === "collection"
        ? await tx.collection.findMany(args)
        : await tx.product.findMany(args);
  const used = new Set(rows.map((row) => row.slug));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(base + "-" + n)) n++;
  return base + "-" + n;
}
