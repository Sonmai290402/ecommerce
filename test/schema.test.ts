import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const schema = readFileSync("prisma/schema.prisma", "utf8");
const migration = readFileSync("prisma/migrations/20261225000000_initial/migration.sql", "utf8");

test("Đủ 17 bảng, 21 khóa ngoại và 6 kiểu liệt kê", () => {
  const tables = [...migration.matchAll(/CREATE TABLE "([^"]+)"/g)];
  assert.equal(tables.length, 17);
  assert.equal(schema.match(/^model /gm)?.length, 17);
  for (const [, table] of tables) assert.ok(schema.includes(`@@map("${table}")`));
  assert.equal(migration.match(/FOREIGN KEY/g)?.length, 21);
  assert.equal(migration.match(/CREATE TYPE/g)?.length, 6);
});

test("Giá ở sản phẩm, số dư theo SKU và chống hoàn trùng", () => {
  assert.match(migration, /CREATE TABLE "products" [^;]*"price_vnd" BIGINT NOT NULL/);
  assert.doesNotMatch(migration, /CREATE TABLE "product_variants" [^;]*"price_vnd"/);
  assert.match(migration, /inventories_pkey" PRIMARY KEY \("variant_id"\)/);
  assert.match(migration, /FOREIGN KEY \("order_item_id", "variant_id"\) REFERENCES "order_items"/);
  assert.match(migration, /UNIQUE INDEX inventory_movements_restock_once/);
});
