import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeFilters,
  href,
  pageSize,
  previewListing,
  updated,
} from "../src/modules/app/Products/catalogQuery";
import { previewOptions } from "../src/modules/app/preview";

test("T02 · Đổi điều kiện lọc giữ từ khóa và thứ tự, bỏ trang cũ", () => {
  const query = new URLSearchParams("q=ao&sort=price_asc&page=2");
  const next = updated(query, { category: "ao-thun", size: "M", color: "BLK" });
  assert.equal(next.has("page"), false);
  assert.equal(query.get("page"), "2");
  assert.equal(
    href(updated(next, { color: "" })),
    "/products?q=ao&sort=price_asc&category=ao-thun&size=M",
  );
  assert.deepEqual(
    activeFilters(next, { ...previewOptions, shippingFeeVnd: "30000" }).map(
      (chip) => chip.label,
    ),
    ["Từ khóa: ao", "Danh mục: Áo thun", "Kích cỡ: M", "Màu sắc: Đen"],
  );
});

test("T02 · Xem thử lọc đúng màu, cỡ, tồn và khoảng giá trên cùng một biến thể", () => {
  const query = new URLSearchParams(
    "category=ao-thun&size=XL&color=WHT&maxPrice=300000",
  );
  const result = previewListing(query).data;
  assert.ok(result && result.total > 0);
  assert.ok(
    result.items.every(
      (item) =>
        Number(item.priceVnd) <= 300000 && item.category.slug === "ao-thun",
    ),
  );
  assert.equal(
    previewListing(updated(query, { inStock: "true" })).data?.total,
    0,
  );
  assert.ok(previewListing(updated(query, { minPrice: "400000" })).error);
});

test("T02 · Sắp xếp toàn bộ kết quả mẫu trước khi phân trang", () => {
  const query = new URLSearchParams("sort=price_desc");
  const first = previewListing(query).data;
  const next = previewListing(updated(query, { page: "2" })).data;
  assert.ok(first && next);
  assert.equal(first.items.length, pageSize);
  const items = [...first.items, ...next.items];
  assert.equal(new Set(items.map((item) => item.id)).size, first.total);
  const prices = items.map((item) => Number(item.priceVnd));
  assert.deepEqual(
    prices,
    [...prices].sort((a, b) => b - a),
  );
});
