import assert from "node:assert/strict";
import { test } from "node:test";
import { movePhoto } from "../src/modules/admin/ProductEditor/model";

test("T33 · Đổi ảnh chính giữ thứ tự ảnh phụ và ảnh màu khác", () => {
  const photos = ["A", "B", "A", "B", "A"].map((colorId, i) => ({
    colorId,
    url: String(i),
    altText: "Ảnh " + i,
  }));
  const visible = [0, 2, 4];
  const result = movePhoto(photos, visible, 2, 0);
  assert.deepEqual(
    result.map((p) => p.url),
    ["4", "1", "0", "3", "2"],
  );
  assert.deepEqual(
    photos.map((p) => p.url),
    ["0", "1", "2", "3", "4"],
  );
  assert.equal(result[0], photos[4]);
  assert.deepEqual(
    movePhoto(result, visible, 0, 1).map((p) => p.url),
    ["0", "1", "4", "3", "2"],
  );
});
