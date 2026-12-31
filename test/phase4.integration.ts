import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { startStore } from "./store-server";

test("Mốc 4 · Đặt đơn COD và theo dõi đơn", async (t) => {
  const { call, request, origin, api, db, getCookie } = await startStore(t);
  async function customer() {
    const credentials = {
      email: randomUUID() + "@yolo.invalid",
      password: randomUUID(),
    };
    await call(201, "auth/register", "", {
      ...credentials,
      fullName: "Khách thử đơn",
    });
    return getCookie(await request("auth/login", "", credentials));
  }
  const a = await customer(),
    b = await customer();
  const source = await db.product.findUniqueOrThrow({
    where: { slug: "ao-thun-cotton" },
    include: { variants: { include: { color: true } } },
  });
  const fixture = await db.product.create({
    data: {
      name: "Áo thử đặt hàng",
      priceVnd: 350000,
      categoryId: source.categoryId,
      slug: randomUUID(),
      status: "ACTIVE",
      images: {
        create: source.variants.map(({ colorId }) => ({
          colorId,
          assetKey: randomUUID(),
          url: "https://yolo.invalid/demo/WHT.svg",
          altText: "Áo thử",
        })),
      },
      variants: {
        create: source.variants.map(({ colorId, color, sizeId }) => ({
          colorId,
          sizeId,
          sku: randomUUID().toUpperCase(),
          inventory: { create: { availableQty: color.code === "WHT" ? 3 : 1 } },
        })),
      },
    },
    include: { variants: { include: { color: true } } },
  });
  const white = fixture.variants.find((v) => v.color.code === "WHT")!.id;
  const black = fixture.variants.find((v) => v.color.code === "BLK")!.id;
  const stock = async (variantId: string) =>
    (await db.inventory.findUniqueOrThrow({ where: { variantId } }))
      .availableQty;
  const put = (cookie: string, id: string, quantity: number) =>
    call(
      200,
      "cart/items/" + id,
      cookie,
      { quantity, seenPriceVnd: "350000" },
      "PUT",
    );
  const quote = (cookie: string) => call(200, "checkout/quote", cookie, {});
  const input = (quoteId: string) => ({
    quoteId,
    paymentMethod: "COD",
    recipientName: "Khách thử",
    phone: "0900 000 000",
    shippingAddress: "Địa chỉ thử nghiệm",
    note: "Gọi trước khi giao",
  });
  const place = (cookie: string, data: unknown, key: string = randomUUID()) =>
    fetch(api + "orders", {
      method: "POST",
      headers: {
        cookie,
        origin,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(data),
    });
  const screen = async (path: string, cookie: string, expected: string) => {
    const html = await (
      await fetch(origin + path, { headers: { cookie } })
    ).text();
    assert.ok(html.includes(expected) && !html.includes('data-dgst="'), path);
  };
  await t.test(
    "T05, T08, T09, T14, T20, T23 · Báo giá, gửi lại, lịch sử và quyền đọc",
    async () => {
      await call(401, "checkout/quote", "", {});
      await call(409, "checkout/quote", a, {});
      await put(a, white, 2);
      const q = await quote(a);
      assert.equal(q.totalVnd, "730000");
      assert.equal(q.shippingFeeVnd, "30000");
      assert.ok(!("sku" in q.items[0]));
      await screen("/checkout", a, "Đặt hàng COD");
      const body = input(q.quoteId);
      const newFee = await startStore(t, "40000");
      const revised = await newFee.call(200, "checkout/quote", a, {});
      assert.equal(revised.totalVnd, "740000");
      const stale = await fetch(newFee.api + "orders", {
        method: "POST",
        headers: {
          cookie: a,
          origin: newFee.origin,
          "Content-Type": "application/json",
          "Idempotency-Key": randomUUID(),
        },
        body: JSON.stringify(body),
      });
      assert.equal(stale.status, 409);
      assert.equal((await stale.json()).code, "QUOTE_CHANGED");
      assert.equal((await call(200, "orders", a)).total, 0);
      assert.equal((await place(a, { ...body, totalVnd: "1" })).status, 400);
      assert.equal((await place(a, { ...body, phone: "sai" })).status, 400);
      await db.product.update({
        where: { id: fixture.id },
        data: { priceVnd: 420000 },
      });
      assert.equal((await place(a, body)).status, 409);
      assert.equal(await stock(white), 3);
      await db.product.update({
        where: { id: fixture.id },
        data: { priceVnd: 350000 },
      });
      const key = randomUUID();
      const results = await Promise.all([
        place(a, body, key),
        place(a, body, key),
      ]);
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
      const [order, replay] = await Promise.all(results.map((r) => r.json()));
      assert.deepEqual(order, replay);
      assert.equal(order.status, "PENDING");
      assert.equal(order.paymentStatus, "UNPAID");
      assert.equal(order.totalVnd, "730000");
      assert.equal(
        (await place(a, { ...body, note: "Đổi ghi chú" }, key)).status,
        409,
      );
      assert.equal(await stock(white), 1);
      assert.equal((await call(200, "cart", a)).items.length, 0);
      const path = "orders/" + order.code;
      await call(404, path, b);
      await call(404, path + "/cancel", b, {});
      assert.equal((await call(200, "orders", b)).total, 0);
      await screen("/account/" + path + "?success=1", a, "Đặt hàng thành công");
      await screen("/account/" + path, a, "Tiến trình đơn hàng");
      await screen("/account/orders", a, order.code);
      await screen("/account/" + path, b, "Không tìm thấy đơn hàng");
      await db.product.update({
        where: { id: fixture.id },
        data: { name: "Tên mới", priceVnd: 390000 },
      });
      const detail = await call(200, path, a);
      assert.equal((await newFee.call(200, path, a)).totalVnd, "730000");
      assert.equal(detail.items[0].unitPriceVnd, "350000");
      assert.equal(detail.items[0].name, fixture.name);
      assert.equal(detail.history.length, 1);
      assert.ok(!("requestHash" in detail));
      await db.product.update({
        where: { id: fixture.id },
        data: { priceVnd: 350000 },
      });
    },
  );
  await t.test("T10 · Hủy đồng thời chỉ hoàn kho một lần", async () => {
    const list = await call(200, "orders?status=PENDING", a);
    assert.equal(list.counts.PENDING, 1);
    const code = list.items[0].code;
    const cancel = () => request("orders/" + code + "/cancel", a, {});
    const results = await Promise.all([cancel(), cancel()]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    assert.equal(await stock(white), 3);
    const row = await db.order.findUniqueOrThrow({
      where: { code },
      include: { items: { include: { movements: true } }, history: true },
    });
    assert.equal(row.history.length, 2);
    assert.equal(row.status, "CANCELLED");
    assert.equal(row.items[0].restockedQty, 2);
    assert.deepEqual(
      row.items[0].movements.map((m) => m.delta).sort(),
      [-2, 2],
    );
    assert.equal((await call(200, "orders?status=PENDING", a)).items.length, 0);
  });
  await t.test(
    "T06, T07, T11 · Tranh chiếc cuối, giữ nguyên giỏ thiếu hàng và chặn hủy sau xác nhận",
    async () => {
      for (const cookie of [a, b]) {
        await put(cookie, white, 1);
        await put(cookie, black, 1);
      }
      const qa = await quote(a),
        qb = await quote(b);
      const [ra, rb] = await Promise.all([
        place(a, input(qa.quoteId)),
        place(b, input(qb.quoteId)),
      ]);
      assert.deepEqual([ra.status, rb.status].sort(), [201, 409]);
      const [winner, loser, ok, failed] = ra.ok
        ? ([a, b, ra, rb] as const)
        : ([b, a, rb, ra] as const);
      assert.equal((await failed.json()).code, "OUT_OF_STOCK");
      assert.equal(await stock(white), 2);
      assert.equal(await stock(black), 0);
      assert.equal((await call(200, "cart", loser)).items.length, 2);
      assert.equal((await call(200, "cart", winner)).items.length, 0);
      assert.equal(
        await db.inventoryMovement.count({
          where: { variantId: black, kind: "SALE" },
        }),
        1,
      );
      const { code } = await ok.json();
      await db.order.update({ where: { code }, data: { status: "CONFIRMED" } });
      await call(409, "orders/" + code + "/cancel", winner, {});
      assert.equal(await stock(black), 0);
    },
  );
  await db.product.update({
    where: { id: fixture.id },
    data: { status: "HIDDEN" },
  });
});
