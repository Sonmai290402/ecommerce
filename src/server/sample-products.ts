// Nguồn chung cho chế độ xem thử và lệnh nạp dữ liệu vào PostgreSQL.
export const sampleCategory = { parent: "NAM", name: "Áo thun", slug: "ao-thun" };

export const samples = [
  {
    slug: "ao-thun-cotton", name: "Áo thun Cotton", priceVnd: 350000,
    description: "Phom suông, cổ tròn và tay ngắn.", material: "Cotton",
    variants: [
      { sku: "AT001-WHT-M", color: "WHT", name: "Trắng", hex: "#FFFFFF", size: "M", qty: 3 },
      { sku: "AT001-BLK-L", color: "BLK", name: "Đen", hex: "#242429", size: "L", qty: 1 },
    ],
  },
  {
    slug: "ao-thun-gan", name: "Áo thun gân", priceVnd: 290000,
    description: "Phom vừa, bề mặt dệt gân nhỏ.", material: "Cotton co giãn",
    variants: [
      { sku: "AT002-WIN-M", color: "WIN", name: "Đỏ rượu", hex: "#922D42", size: "M", qty: 0 },
    ],
  },
].map((product) => ({
  ...product,
  sizeGuide: {
    unit: "cm", basis: "garment",
    rows: product.variants.map(({ size }, i) => ({ size, chest: 100 + i * 4, length: 68 + i * 2 })),
  },
}));
