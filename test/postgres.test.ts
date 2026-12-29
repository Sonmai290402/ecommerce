import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";
import { createDatabase } from "../src/server/database";
import { CatalogService } from "../src/server/catalog";

const url = process.env.TEST_DATABASE_URL;

test("Danh mục mẫu, sổ kho và các ràng buộc PostgreSQL", { skip: !url }, async () => {
  assert.ok(url && new URL(url).pathname.endsWith("_test"));
  const client = new Client({ connectionString: url });
  const db = createDatabase(url);
  try {
    await client.connect();
    const catalog = new CatalogService(db);
    const list = await catalog.list(1, 1);
    assert.equal(list.items.length, 1);
    assert.ok(list.total >= 2);
    const item = await catalog.find("ao-thun-cotton");
    assert.equal(item?.priceVnd, "350000");
    assert.equal(item.variants.length, 2);
    assert.equal((await catalog.find("ao-thun-gan"))?.variants[0].availableQty, 0);
    assert.equal(await catalog.find("khong-ton-tai"), null);
    assert.doesNotThrow(() => JSON.stringify(item));
    const white = item.variants.find((v) => v.color.code === "WHT" && v.size.code === "M")!;
    assert.equal(white.availableQty, 3);
    const movements = await db.inventoryMovement.findMany({ where: { variantId: white.id } });
    assert.deepEqual(movements.map((m) => m.delta), [3]);

    await client.query("BEGIN");
    async function reject(sql: string, params: string[], code: string | RegExp = "23514") {
      await client.query("SAVEPOINT invalid");
      await assert.rejects(client.query(sql, params), { code });
      await client.query("ROLLBACK TO SAVEPOINT invalid");
    }
    await reject("UPDATE inventories SET available_qty = -1 WHERE variant_id = $1", [white.id]);
    await reject("UPDATE products SET price_vnd = 0 WHERE id = $1", [item.id]);
    await reject("UPDATE product_variants SET sku = 'OTHER' WHERE id = $1", [white.id]);
    await reject(`INSERT INTO product_variants(id,product_id,color_id,size_id,sku)
      SELECT $1,product_id,color_id,size_id,'DUPLICATE' FROM product_variants WHERE id=$2`,
      [randomUUID(), white.id], "23505");
    await reject("UPDATE inventory_movements SET delta = 7 WHERE variant_id = $1", [white.id]);
    await reject("UPDATE products SET size_guide = '[]' WHERE id = $1", [item.id]);
    const user = randomUUID();
    await client.query(`INSERT INTO users(id,email,full_name,password_hash)
      VALUES ($1,'test@yolo.invalid','Khách mẫu','disabled')`, [user]);
    const order = randomUUID();
    await client.query(`INSERT INTO orders(id,code,user_id,request_key,request_hash,recipient_name,phone,
      shipping_address,subtotal_vnd,shipping_fee_vnd,total_vnd)
      VALUES ($1::uuid,$1::uuid::text,$2,'test','test','Khách mẫu','0900000000','Địa chỉ mẫu',350000,30000,380000)`,
      [order, user]);
    await reject("UPDATE orders SET status='DELIVERED' WHERE id=$1", [order]);
    await reject("UPDATE orders SET total_vnd=1 WHERE id=$1", [order]);
    const line = randomUUID();
    await client.query(`INSERT INTO order_items(id,order_id,variant_id,sku,name,color,size,unit_price_vnd,quantity)
      VALUES ($1,$2,$3,'AT001-WHT-M','Áo thun Cotton','Trắng','M',350000,1)`, [line, order, white.id]);
    const movement = `INSERT INTO inventory_movements(id,variant_id,order_item_id,actor_id,delta,kind)
      VALUES ($1,$2,$3,$4,1,$5)`;
    const black = item.variants.find((v) => v.color.code === "BLK" && v.size.code === "L")!;
    await reject("UPDATE order_items SET restocked_qty=2 WHERE id=$1", [line]);
    // PostgreSQL phân loại lỗi RESTRICT riêng ở một số phiên bản.
    await reject("DELETE FROM product_variants WHERE id=$1", [white.id], /^(23001|23503)$/);
    await reject(movement, [randomUUID(), white.id, line, user, "SALE"]);
    await reject(movement, [randomUUID(), black.id, line, user, "RETURN"], "23503");
    await client.query(movement, [randomUUID(), white.id, line, user, "CANCEL"]);
    await reject(movement, [randomUUID(), white.id, line, user, "RETURN"], "23505");
  } finally {
    await client.query("ROLLBACK").catch(() => {});
    await client.end();
    await db.$disconnect();
  }
});
