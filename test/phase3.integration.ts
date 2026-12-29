import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { startStore } from "./store-server";
import type { Product } from "../src/server/catalog";

test("Mốc 3 · Tìm kiếm, biến thể và giỏ hàng", async (t) => {
  const { call, request, getCookie, api, origin, db } = await startStore(t);
  const product: Product = await call(200, "products/ao-thun-cotton");
  const white = product.variants.find(
    (v) => v.color.code === "WHT" && v.size.code === "M",
  )!;
  const black = product.variants.find(
    (v) => v.color.code === "BLK" && v.size.code === "L",
  )!;
  assert.ok(product.variants.every((v) => !("sku" in v)));
  const variantId = white.id;
  const path = "cart/items/" + variantId;
  const line = { variantId, quantity: 1, seenPriceVnd: product.priceVnd };
  const login = async () => {
    const credentials = {
      email: randomUUID() + "@yolo.invalid",
      password: randomUUID(),
    };
    await call(201, "auth/register", "", {
      ...credentials,
      fullName: "Khách thử giỏ",
    });
    return getCookie(await request("auth/login", "", credentials));
  };
  const customer = await login();
  await t.test(
    "T02, T03, T20 · Tên không dấu, giá, màu và cỡ cùng SKU",
    async () => {
      const options = await call(200, "catalog-options");
      assert.ok(
        options.categories.some((c: { slug: string }) => c.slug === "ao-thun"),
      );
      const query =
        "products?category=ao-thun&q=AO+THUN+cotton&color=wht&inStock=true&maxPrice=400000&size=";
      assert.equal((await call(200, query + "L")).total, 0);
      assert.equal((await call(200, query + "M")).total, 1);
      assert.equal((await call(200, query + "M&minPrice=360000")).total, 0);
      assert.equal(
        (await call(200, "products?q=áo+thun+gân&inStock=true")).total,
        0,
      );
      assert.equal(
        (await call(200, "products?q=áo+thun&sort=price_asc&pageSize=1"))
          .items[0].priceVnd,
        "290000",
      );
      await call(400, "products?minPrice=2&maxPrice=1");
      await call(400, "products?sort=bad");
      assert.notEqual(white.color.id, black.color.id);
      assert.equal(black.size.code, "L");
    },
  );
  await t.test(
    "T21 · Giỏ khách chỉ đối chiếu giá, không ghi dữ liệu",
    async () => {
      const count = await db.cart.count();
      const temp = await call(200, "cart/preview", "", { items: [line] });
      assert.equal(
        temp.items[0].url,
        product.images.find((i) => i.colorId === white.color.id)?.url,
      );
      assert.equal(await db.cart.count(), count);
      await call(401, "cart");
      await call(401, path, "", line, "PUT");
      await call(401, "orders", "", {});
      await call(400, path, customer, { quantity: 0 }, "PUT");
      await call(400, path, customer, { quantity: 1.5 }, "PUT");
      await call(
        400,
        path,
        customer,
        { quantity: 1, seenPriceVnd: "abc" },
        "PUT",
      );
      await call(400, "cart/preview", "", { items: [line, line] });
      assert.equal((await call(200, "cart", customer)).items.length, 0);
    },
  );
  await t.test(
    "T04 · Cạnh tranh gộp cùng yêu cầu, tách tài khoản, giữ tồn",
    async () => {
      const added = await call(200, path, customer, { quantity: 1 }, "PUT");
      assert.equal(added.version, "1");
      const data = { mergeKey: randomUUID(), items: [line] };
      const merge = () => call(200, "cart/merge", customer, data);
      const results = await Promise.all([merge(), merge(), merge()]);
      for (const result of results) {
        assert.equal(result.version, "2");
        assert.equal(result.items[0].quantity, 2);
        assert.equal(result.subtotalVnd, "700000");
        assert.equal(result.totalVnd, "730000");
      }
      await call(409, "cart/merge", customer, {
        ...data,
        items: [{ ...line, quantity: 2 }],
      });
      assert.equal((await call(200, "cart", await login())).items.length, 0);
      assert.equal(
        (await db.inventory.findUniqueOrThrow({ where: { variantId } }))
          .availableQty,
        3,
      );
      const stale = await fetch(api + path, {
        method: "DELETE",
        headers: { origin, cookie: customer, "X-Cart-Version": "1" },
      });
      assert.equal(stale.status, 409);
    },
  );
  await t.test("BR03 · Vượt tồn, giá thay đổi, xác nhận và xóa", async () => {
    const merge = {
      mergeKey: randomUUID(),
      items: [{ ...line, quantity: 2, seenPriceVnd: "290000" }],
    };
    const data = await call(200, "cart/merge", customer, merge);
    assert.equal(data.items[0].quantity, 4);
    assert.ok(
      data.items[0].overStock && data.items[0].priceChanged && !data.ready,
    );
    assert.equal(data.subtotalVnd, "1400000");
    await call(409, path, customer, { quantity: 5 }, "PUT");
    const lower = await call(200, path, customer, { quantity: 1 }, "PUT");
    assert.ok(!lower.ready && !lower.items[0].overStock);
    assert.ok(
      (
        await call(
          200,
          path,
          customer,
          { quantity: 1, seenPriceVnd: "350000" },
          "PUT",
        )
      ).ready,
    );
    assert.equal(
      (await call(200, path, customer, undefined, "DELETE")).items.length,
      0,
    );
    assert.equal(
      (await call(200, "cart/merge", customer, merge)).items.length,
      0,
    );
  });
  await t.test(
    "BR03 · Giữ dòng đã ẩn sau gộp, không cho mua, không giữ tồn",
    async () => {
      const source = await db.productVariant.findUniqueOrThrow({
        where: { id: variantId },
        include: { product: true },
      });
      const tag = randomUUID();
      const hidden = await db.product.create({
        data: {
          categoryId: source.product.categoryId,
          name: "Hàng ngừng bán",
          priceVnd: 350000,
          slug: tag,
          status: "HIDDEN",
          variants: {
            create: {
              colorId: source.colorId,
              sizeId: source.sizeId,
              sku: tag.toUpperCase(),
              inventory: { create: {} },
            },
          },
        },
        include: { variants: true },
      });
      const item = { ...line, variantId: hidden.variants[0].id };
      const guest = await call(200, "cart/preview", "", { items: [item] });
      assert.equal(guest.items[0].slug, "");
      const result = await call(200, "cart/merge", customer, {
        items: [item],
        mergeKey: tag,
      });
      assert.ok(!result.ready && !result.items[0].active);
      assert.equal(result.totalVnd, "0");
      await call(
        409,
        "cart/items/" + item.variantId,
        customer,
        { quantity: 1 },
        "PUT",
      );
      await call(
        200,
        "cart/items/" + item.variantId,
        customer,
        undefined,
        "DELETE",
      );
      await call(200, "auth/logout", customer, {});
      await call(401, "cart", customer);
    },
  );
});
