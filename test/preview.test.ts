import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { previewCatalog } from "../src/server/preview";

test("Danh mục mẫu hỗ trợ phân trang và liên kết ảnh theo màu", async () => {
  const page = await previewCatalog.list(1, 1);
  assert.equal(page.total, 2);
  assert.equal(page.items.length, 1);
  const product = await previewCatalog.find(page.items[0].slug);
  assert.ok(product);
  assert.equal(product.priceVnd, "350000");
  assert.deepEqual(product.variants.map((v) => v.availableQty), [3, 1]);
  for (const variant of product.variants) {
    const image = product.images.find((img) => img.colorId === variant.color.id);
    assert.ok(image && existsSync("public" + image.url));
  }
  assert.equal((await previewCatalog.list(2, 1)).items[0].variants[0].availableQty, 0);
  assert.equal(await previewCatalog.find("khong-co"), null);
});
