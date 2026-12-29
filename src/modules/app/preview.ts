import { SIZES as sizes } from "@/lib/sizes";
import type { Product } from "@/server/catalog";

export const previewImage = "/demo/product-preview.webp";

export const previewCategories = [
  { slug: "ao-thun", name: "Áo thun" },
  { slug: "ao-polo", name: "Áo polo" },
  { slug: "ao-so-mi", name: "Áo sơ mi" },
  { slug: "ao-khoac", name: "Áo khoác" },
  { slug: "quan-dai", name: "Quần dài" },
  { slug: "quan-ngan", name: "Quần ngắn" },
];

const colors = {
  BLK: ["Đen", "#171717"],
  WHT: ["Trắng", "#ffffff"],
  BEI: ["Be", "#d8c9b7"],
  WIN: ["Đỏ rượu", "#a6192e"],
  NVY: ["Xanh navy", "#202936"],
  GRY: ["Xám", "#737373"],
  OLV: ["Rêu", "#50563e"],
};

export const previewOptions = {
  collections: [],
  categories: previewCategories.flatMap((c) =>
    ["NAM", "NỮ"].map((parent) => ({ ...c, parent })),
  ),
  colors: Object.entries(colors).map(([code, [name, hex]]) => ({
    code,
    name,
    hex,
  })),
  sizes: sizes.map((code) => ({ code, name: code })),
};

export type Audience = "Nam" | "Nữ";
export type HomeProduct = Product & { audience?: Audience; isNew?: boolean };

function sample(
  category: string,
  name: string,
  priceVnd: number,
  audience: Audience,
  palette: (keyof typeof colors)[],
  isNew = false,
): HomeProduct {
  const id = "preview-" + name;
  return {
    id,
    name,
    slug: "",
    priceVnd: String(priceVnd),
    category: {
      ...previewCategories.find((c) => c.slug === category)!,
      parent: audience.toUpperCase(),
    },
    audience,
    isNew,
    material: null,
    description: null,
    sizeGuide: null,
    images: palette.map((colorId) => ({
      url: previewImage,
      colorId,
      altText: "Ảnh mẫu minh họa sản phẩm",
    })),
    variants: palette.flatMap((code) =>
      sizes.map((size) => ({
        id: [id, code, size].join("-"),
        sku: "",
        color: {
          id: code,
          code,
          name: colors[code][0],
          hex: colors[code][1],
        },
        size: { code: size, name: size },
        availableQty: size === "XL" && code === "WHT" ? 0 : 1,
      })),
    ),
  };
}

// Dữ liệu xem trước dùng chung cho trang chủ và danh sách, không ghi vào kho.
export const previewProducts = [
  sample(
    "ao-thun",
    "Áo thun cotton dáng suông",
    199000,
    "Nam",
    ["BLK", "WHT", "BEI"],
    true,
  ),
  sample(
    "ao-polo",
    "Áo polo co giãn thoáng khí",
    299000,
    "Nam",
    ["WIN", "BLK", "NVY"],
    true,
  ),
  sample("ao-so-mi", "Áo sơ mi dài tay dáng rộng", 349000, "Nam", [
    "WHT",
    "BEI",
    "GRY",
  ]),
  sample("quan-dai", "Quần dài kaki dáng đứng", 399000, "Nam", [
    "BEI",
    "BLK",
    "GRY",
  ]),
  sample(
    "ao-khoac",
    "Áo khoác nhẹ chống gió",
    459000,
    "Nam",
    ["OLV", "BLK", "GRY"],
    true,
  ),
  sample("quan-ngan", "Quần ngắn thể thao", 249000, "Nam", [
    "NVY",
    "BLK",
    "GRY",
  ]),
  sample(
    "ao-thun",
    "Áo thun nữ cổ tròn",
    179000,
    "Nữ",
    ["WHT", "BLK", "WIN"],
    true,
  ),
  sample("quan-dai", "Quần dài nữ ống rộng", 359000, "Nữ", [
    "BLK",
    "BEI",
    "GRY",
  ]),
  sample("ao-thun", "Áo nỉ cổ tròn dáng rộng", 389000, "Nam", ["GRY", "BLK"]),
  sample("ao-thun", "Áo ba lỗ gân co giãn nữ", 159000, "Nữ", [
    "BEI",
    "WHT",
    "BLK",
  ]),
  sample("quan-dai", "Quần jogger nỉ ống côn", 369000, "Nam", [
    "GRY",
    "BLK",
    "NVY",
  ]),
  sample("ao-khoac", "Áo khoác ngắn nữ phối khóa", 429000, "Nữ", [
    "BLK",
    "GRY",
  ]),
  sample("ao-so-mi", "Áo sơ mi nữ cổ mở", 329000, "Nữ", ["WHT", "BEI", "NVY"]),
  sample("quan-ngan", "Quần ngắn nữ dáng rộng", 239000, "Nữ", ["BEI", "BLK"]),
  sample("ao-polo", "Áo polo nữ dệt gân", 269000, "Nữ", ["WIN", "WHT"]),
  sample("ao-thun", "Áo thun nữ tay dài", 219000, "Nữ", ["GRY", "BLK", "BEI"]),
];

export function isSampleCatalog(items: Product[]) {
  return items.every((item) =>
    item.images.every((image) => image.url.startsWith("/demo/")),
  );
}
