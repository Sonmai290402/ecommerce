import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import sharp from "sharp";
import { disableAccount, passwordHash } from "../src/server/auth";

import { startStore } from "./store-server";
import { previousCookie } from "../src/legacy-brand";
test("Mốc 2 · API và trang quản trị trên bản dựng Next.js", async (t) => {
  const { origin, api, db, call, request, getCookie } = await startStore(t);
  const tag = randomUUID().slice(0, 8);
  const pass = randomUUID();
  const email = tag + "@yolo.invalid";
  const credentials = { email, password: pass };
  async function screen(
    path: string,
    cookie: string,
    expected: string | RegExp,
  ) {
    const res = await fetch(origin + path, { headers: { cookie } });
    const html = await res.text();
    assert.doesNotMatch(
      html,
      /Trạng thái hiển thị|Mã SKU|Bảng hướng dẫn kích cỡ|Hướng dẫn chọn kích cỡ|Bảng số đo thành phẩm/,
    );
    if (path.startsWith("/admin/")) {
      assert.doesNotMatch(html, /Thanh toán khi nhận hàng trên toàn quốc/);
      if (
        ["/admin/orders", "/admin/overview", "/admin/inventory"].includes(
          path.split("?")[0],
        )
      )
        assert.doesNotMatch(html, /<main[^>]*>[\s\S]*?<(?:table|h1)\b/);
    }
    assert.ok(
      res.ok &&
        (typeof expected === "string"
          ? html.includes(expected)
          : expected.test(html)) &&
        !html.includes('data-dgst="'),
      path + " hiển thị nội dung",
    );
  }
  async function redirected(path: string, cookie: string, target: string) {
    const res = await fetch(origin + path, {
      headers: { cookie },
      redirect: "manual",
    });
    // Sau khi bắt đầu gửi HTML, Next.js chuyển trang bằng thẻ meta.
    const html = await res.text();
    const destination =
      res.headers.get("location") ??
      html.match(/<meta[^>]+content="\d+;\s*url=([^"]+)"/i)?.[1];
    assert.equal(destination, target, path + " chuyển đến " + target);
  }
  const login = async (password = pass, address = email) =>
    getCookie(await request("auth/login", "", { email: address, password }));
  const encoded = await passwordHash(pass);
  async function internal(role: "STAFF" | "ADMIN") {
    const address = role.toLowerCase() + email;
    const account = await db.user.create({
      data: {
        email: address,
        passwordHash: encoded,
        role,
        fullName: "Người thử " + tag,
      },
    });
    return { ...account, cookie: await login(pass, address) };
  }
  await call(200, "products");
  const staff = await internal("STAFF");
  const admin = await internal("ADMIN");
  const a = admin.cookie;
  assert.ok(a.startsWith("yolo_session="));
  await call(200, "me", a.replace("yolo_session=", previousCookie + "="));
  await screen("/", "", "YOLO");
  await screen("/login?done=register", "", "Đã tạo tài khoản");
  await screen("/register", "", "Tạo tài khoản");
  await screen("/forgot-password", "", "Gửi hướng dẫn");
  await screen("/reset-password", "", "Đặt lại mật khẩu");
  await screen("/cart", "", /<h1\b[^>]*>Giỏ hàng của bạn<\/h1>/);
  let customer = "";
  await t.test(
    "F03, T21 · Đăng ký, hồ sơ, phiên, chống tự cấp quyền",
    async () => {
      await call(401, "admin/products");
      assert.equal(
        (
          await fetch(api + "auth/register", {
            method: "POST",
            headers: { origin: "https://other.invalid" },
          })
        ).status,
        403,
      );
      const input = { ...credentials, fullName: "Khách thử" };
      for (const role of ["STAFF", "ADMIN"])
        await call(400, "auth/register", "", { ...input, role });
      const user = await call(201, "auth/register", "", input);
      assert.equal(user.role, "CUSTOMER");
      assert.ok(!("passwordHash" in user));
      await call(409, "auth/register", "", {
        ...input,
        email: email.toUpperCase(),
      });
      const old = await login();
      await call(400, "me", old, { role: "ADMIN" }, "PATCH");
      assert.equal(
        (await call(200, "me", old, { phone: "0900000000" }, "PATCH")).phone,
        "0900000000",
      );
      customer = getCookie(await request("auth/refresh", old, {}));
      await call(401, "me", old);
      await screen("/account", customer, "Khách thử");
      await call(200, "auth/logout", customer, {});
      await call(401, "me", customer);
      customer = await login();
    },
  );
  await t.test(
    "T14, T19 · Chặn quyền quản trị và kiểm tra quyền nhân viên",
    async () => {
      await call(403, "admin/orders", customer);
      await call(200, "admin/orders", staff.cookie);
      await call(403, "admin/collections", staff.cookie);
      await call(
        403,
        "admin/subcategories/" + randomUUID(),
        staff.cookie,
        {},
        "DELETE",
      );
      await redirected("/admin", "", "/login");
      await redirected("/admin", a, "/admin/products");
      await redirected("/admin", staff.cookie, "/admin/orders");
      await redirected("/admin/orders", customer, "/account");
      for (const path of [
        "products",
        "products/new",
        "products/" + randomUUID(),
        "categories",
        "colors",
        "collections",
        "inventory",
      ]) {
        await redirected("/admin/" + path, staff.cookie, "/admin/orders");
      }
      await screen("/admin/products", a, "Thêm sản phẩm");
      await screen("/admin/overview", a, "Tổng quan");
      for (const internal of [a, staff.cookie]) {
        await call(403, "cart", internal);
        await call(403, "orders", internal);
        await call(403, "checkout/quote", internal, {});
        await call(403, "orders", internal, {});
        await call(403, "cart/merge", internal, {});
      }
      await screen("/admin/orders", staff.cookie, "Đơn hàng");
      for (const cookie of [staff.cookie, customer]) {
        await call(403, "admin/products", cookie);
        for (const path of [
          "products/" + tag,
          "categories",
          "products/" + tag + "/images",
          "variants/" + tag,
          "inventory/adjustments",
          "reports/overview",
        ])
          await call(403, "admin/" + path, cookie, {}, "PATCH");
      }
      await call(403, "admin/inventory/adjustments", staff.cookie, {});
      await disableAccount(db, staff.email);
      assert.equal(
        await db.session.count({
          where: { userId: staff.id, revokedAt: null },
        }),
        0,
      );
      await call(401, "admin/orders", staff.cookie);
      await call(401, "auth/login", "", { email: staff.email, password: pass });
    },
  );
  await t.test(
    "T15 · Mã dùng một lần, vô hiệu mật khẩu và phiên cũ",
    async () => {
      const before = await readdir(".local/mail").catch(() => [] as string[]);
      const result = await call(200, "auth/forgot-password", "", { email });
      assert.deepEqual(
        result,
        await call(200, "auth/forgot-password", "", {
          email: "unknown" + email,
        }),
      );
      const file = (await readdir(".local/mail")).find(
        (f) => !before.includes(f),
      );
      assert.ok(file);
      const mail = await readFile(".local/mail/" + file, "utf8");
      assert.match(mail, /mật khẩu YOLO/);
      const token = mail.split("#token=")[1];
      assert.ok(token);
      assert.ok(
        await db.passwordReset.findUnique({
          where: {
            tokenHash: createHash("sha256").update(token).digest("hex"),
          },
        }),
      );
      const password = randomUUID();
      const reset = () =>
        request("auth/reset-password", "", { token, password });
      assert.deepEqual(
        (await Promise.all([reset(), reset()])).map((r) => r.status).sort(),
        [200, 400],
      );
      await call(401, "me", customer);
      await call(401, "auth/login", "", credentials);
      await login(password);
    },
  );
  await screen("/admin/collections", a, "Quản lý bộ sưu tập");
  const coverBytes = await sharp({
    create: { width: 15, height: 20, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  function categoryForm(parent: string, name: string) {
    const form = new FormData();
    form.set("name", name);
    form.set("parent", parent);
    form.set(
      "file",
      new Blob([new Uint8Array(coverBytes)], { type: "image/png" }),
      "cover.png",
    );
    return form;
  }
  await call(400, "admin/categories", a, { parent: "NAM", name: "Thiếu ảnh" });
  await call(400, "admin/categories", a, categoryForm("KHÁC", "Sai"));
  await call(400, "admin/subcategories", a, {
    name: "Sai",
    parent: "KHÁC",
  });
  const category = await call(
    201,
    "admin/subcategories",
    a,
    categoryForm("NAM", "Áo thử " + tag),
  );
  await t.test("T29 · Thêm, sửa và xóa danh mục trống", async () => {
    const shirt = await call(
      201,
      "admin/subcategories",
      a,
      categoryForm("NAM", "Áo thun"),
    );
    assert.equal(shirt.parent, "NAM");
    assert.equal(shirt.name, "Áo thun");
    assert.match(shirt.slug, /^ao-thun(-\d+)?$/);
    await call(200, "admin/subcategories/" + shirt.id, a, {}, "DELETE");
    await screen("/admin/categories", a, "Thêm danh mục");
    await screen("/admin/products/new", a, "Chọn NAM hoặc NỮ");
    const row = await call(
      201,
      "admin/subcategories",
      a,
      categoryForm("NỮ", "Mẫu"),
    );
    const path = "admin/subcategories/" + row.id;
    assert.match(row.imageUrl, /^\/api\/v1\/uploads\//);
    const renamed = await call(
      200,
      path,
      a,
      { name: "Mẫu sửa", parent: "NAM" },
      "PATCH",
    );
    assert.equal(renamed.parent, "NAM");
    assert.equal(renamed.imageUrl, row.imageUrl);
    const duplicate = categoryForm("NAM", "Hai ảnh");
    duplicate.append(
      "file",
      new Blob([new Uint8Array(coverBytes)]),
      "second.png",
    );
    await call(400, path, a, duplicate, "PATCH");
    const bad = categoryForm("NAM", "Không lưu");
    bad.set("file", new Blob(["bad"]), "bad.png");
    await call(400, path, a, bad, "PATCH");
    await call(400, path, a, { imageUrl: "" }, "PATCH");
    const existing = await db.category.findUniqueOrThrow({
      where: { id: row.id },
    });
    assert.equal(existing.name, renamed.name);
    assert.equal(existing.imageAssetKey, row.imageAssetKey);
    const updated = await call(
      200,
      "admin/categories/" + row.id,
      a,
      categoryForm("NAM", "Mẫu sửa"),
      "PATCH",
    );
    assert.notEqual(updated.imageUrl, row.imageUrl);
    assert.equal(updated.slug, row.slug);
    const options = await call(200, "catalog-options");
    assert.equal(
      options.categories.find((c: { slug: string }) => c.slug === row.slug)
        ?.imageUrl,
      updated.imageUrl,
    );
    assert.equal((await fetch(origin + updated.imageUrl)).status, 200);
    await call(200, path, a, {}, "DELETE");
    await call(404, path, a, {}, "DELETE");
  });
  const color = await call(201, "admin/colors", a, {
    code: "C" + tag,
    name: "Xanh",
    hex: "#00AACC",
  });
  const { sizes } = await call(200, "admin/options", a);
  const [size, otherSize] = sizes;
  await t.test("T27 · Màu sắc và năm cỡ cố định", async () => {
    await screen("/admin/colors", a, "Quản lý màu sắc");
    assert.deepEqual(
      sizes.map((s: { code: string }) => s.code),
      ["S", "M", "L", "XL", "XXL"],
    );
    await call(404, "admin/sizes", a, { code: "XS", name: "XS" });
    await call(400, "admin/colors", a, {
      code: "BAD",
      name: "Mã sai",
      hex: "#ZZZZZZ",
    });
    await call(400, "products?size=XS");
  });

  const product = await call(201, "admin/products", a, {
    categoryId: category.id,
    name: "Áo mới " + tag,
    priceVnd: "350000",
  });
  const slug = product.slug;
  assert.equal(slug, "ao-moi-" + tag);
  await t.test(
    "T30 · Tự tạo đường dẫn tiếng Việt và xử lý trùng tên",
    async () => {
      const data = {
        name: "Áo thun đen trơn " + tag,
        priceVnd: "150000",
        categoryId: category.id,
      };
      const base = "ao-thun-den-tron-" + tag;
      const created = await Promise.all(
        [0, 1].map(() => call(201, "admin/products", a, data)),
      );
      assert.deepEqual(created.map((p) => p.slug).sort(), [base, base + "-2"]);
      const path = "admin/products/" + created[0].id;
      await call(400, path, a, { slug: "khong-cho-sua" }, "PATCH");
      await call(200, path, a, { name: "Đổi tên" }, "PATCH");
      assert.equal((await call(200, path, a)).slug, created[0].slug);
    },
  );
  await call(409, "admin/subcategories/" + category.id, a, {}, "DELETE");
  const path = "admin/products/" + product.id;
  const variant = { colorId: color.id, sizeId: size.id };
  await call(400, path + "/variants", a, { ...variant, sku: tag });
  const sku = await call(201, path + "/variants", a, variant);
  const edit = (data: unknown, status = 200) =>
    call(status, path, a, data, "PATCH");
  await t.test(
    "T01, T20 · Tạo mẫu, ràng buộc mở bán, ảnh, giá chung và ẩn",
    async (t) => {
      await call(404, "products/" + slug);
      await edit({ status: "ACTIVE" }, 400);
      await call(409, path + "/variants", a, variant);
      await call(400, path + "/variants", a, { ...variant, priceVnd: "1" });

      const second = await call(201, path + "/variants", a, {
        ...variant,
        sizeId: otherSize.id,
      });
      assert.notEqual(second.sku, sku.sku);
      await edit({ priceVnd: "420000" });
      await edit({ status: "ACTIVE" }, 400);
      const form = new FormData();
      form.set("colorId", color.id);
      form.set("altText", "Áo xanh");
      form.set("sortOrder", "0");
      form.set("file", new Blob(["bad"]), "bad.png");
      await call(400, path + "/images", a, form);
      const bytes = await sharp({
        create: { width: 10, height: 10, channels: 3, background: "blue" },
      })
        .png()
        .toBuffer();
      form.set("file", new Blob([new Uint8Array(bytes)]), "ao.png");
      const img = await call(201, path + "/images", a, form);
      await call(200, "admin/images/" + img.id, a, { sortOrder: 2 }, "PATCH");
      await edit({ status: "ACTIVE" });
      const published = await call(200, "products/" + slug);
      assert.equal(published.priceVnd, "420000");
      assert.equal(published.variants.length, 2);
      assert.equal(published.variants[0].availableQty, 0);
      assert.equal(published.images[0].colorId, color.id);
      assert.equal(
        (await fetch(origin + published.images[0].url)).headers.get(
          "content-type",
        ),
        "image/webp",
      );
      await call(
        200,
        "admin/variants/" + second.id,
        a,
        { isActive: false },
        "PATCH",
      );
      await call(
        400,
        "admin/variants/" + sku.id,
        a,
        { isActive: false },
        "PATCH",
      );
      await edit({ status: "HIDDEN" });
      await call(404, "products/" + slug);
      await edit({ status: "ACTIVE" });
      for (const isActive of [false, true]) {
        await call(
          200,
          "admin/categories/" + category.id,
          a,
          { isActive },
          "PATCH",
        );
        await call(isActive ? 200 : 404, "products/" + slug);
      }
      await t.test(
        "T34 · Mỗi màu tối đa sáu ảnh kể cả khi tải đồng thời",
        async () => {
          const url = path + "/images";
          for (let i = 1; i < 5; i++) await call(201, url, a, form);
          const attempts = await Promise.all([
            request(url, a, form),
            request(url, a, form),
          ]);
          assert.deepEqual(attempts.map((r) => r.status).sort(), [201, 400]);
          await call(400, url, a, form);
          const another = await call(201, "admin/colors", a, {
            code: "D" + tag,
            name: "Đỏ " + tag,
            hex: "#DD0000",
          });
          await call(201, path + "/variants", a, {
            ...variant,
            colorId: another.id,
            isActive: false,
          });
          form.set("colorId", another.id);
          const extra = await call(201, url, a, form);
          await call(
            400,
            "admin/images/" + extra.id,
            a,
            { colorId: color.id },
            "PATCH",
          );
          assert.equal(
            await db.productImage.count({
              where: { productId: product.id, colorId: color.id },
            }),
            6,
          );
        },
      );
      await screen("/admin/products/" + product.id, a, "Lưu sản phẩm");
      await screen(
        "/admin/products/new",
        a,
        /Trạng thái sản phẩm[\s\S]*Bản nháp[\s\S]*Đang bán[\s\S]*Tạm ngừng bán/,
      );
      await screen("/admin/categories", a, "Quản lý danh mục");
    },
  );
  await t.test("T26 · Lưu sản phẩm, lọc theo SKU và ngăn ghi đè", async (t) => {
    const payload = {
      parent: "NAM",
      categoryId: category.id,
      name: "Áo sơ mi " + tag,
      priceVnd: "190000",
      status: "ACTIVE",
      variants: [{ ...variant, isActive: true }],
      images: [{ altText: "Áo", colorId: color.id }],
    };
    const form = new FormData();
    form.set("product", JSON.stringify(payload));
    const bytes = await sharp({
      create: { width: 20, height: 20, channels: 3, background: "blue" },
    })
      .png()
      .toBuffer();
    form.set("file-0", new Blob([new Uint8Array(bytes)]), "ao.png");
    const endpoint = "admin/products/save";
    const other = await call(201, "admin/colors", a, {
      name: "Trắng",
      code: "W" + tag,
      hex: "#ffffff",
    });
    assert.equal(other.hex, "#FFFFFF");
    for (const invalid of [
      ...[-1, 0.5, 2147483648].map((quantity) => ({
        variants: [{ ...payload.variants[0], stock: { quantity } }],
      })),
      { parent: "NỮ" },
      { parent: undefined },
      { variants: [{ ...payload.variants[0], sku: tag }] },
      { images: [{ altText: "Ảnh chung", colorId: null }] },
      { images: [{ altText: "Sai màu", colorId: other.id }] },
      {
        variants: [
          ...payload.variants,
          { ...payload.variants[0], colorId: other.id },
        ],
      },
    ]) {
      form.set("product", JSON.stringify({ ...payload, ...invalid }));
      await call(400, endpoint, a, form);
    }
    form.set(
      "product",
      JSON.stringify({ ...payload, images: Array(7).fill(payload.images[0]) }),
    );
    assert.match((await call(400, endpoint, a, form)).message, /6 ảnh/);
    const first = payload.variants[0];
    form.set(
      "product",
      JSON.stringify({
        ...payload,
        variants: [{ ...first, stock: { quantity: 7 } }],
      }),
    );
    const { id } = await call(200, endpoint, a, form);
    const item = await call(200, "admin/products/" + id, a);
    assert.equal(item.variants[0].inventory.availableQty, 7);
    const generated = item.variants[0].sku;
    assert.match(generated, /^YOLO-[A-F0-9]{20}$/);
    const filtered = await call(
      200,
      "admin/products?category=" +
        category.id +
        "&status=ACTIVE&q=" +
        generated,
      a,
    );
    assert.deepEqual(
      filtered.items.map((i: { id: string }) => i.id),
      [id],
    );
    const summer = await call(201, "admin/collections", a, {
      name: "BST Hè",
    });
    const home = await call(201, "admin/collections", a, {
      name: "BST Mặc ở nhà",
    });
    assert.match(summer.slug, /^bst-he(-\d+)?$/);
    assert.equal(item.slug, "ao-so-mi-" + tag);
    const update = {
      ...payload,
      id,
      revision: item.updatedAt,
      images: [{ ...payload.images[0], id: item.images[0].id }],
      name: "Áo sửa",
      collectionIds: [summer.id, home.id],
    };
    form.delete("file-0");
    form.set("product", JSON.stringify({ ...update, variants: [] }));
    await call(400, endpoint, a, form);
    assert.equal(
      (await call(200, "admin/products/" + id, a)).name,
      payload.name,
    );
    form.set("product", JSON.stringify(update));
    await call(200, endpoint, a, form);
    await call(409, endpoint, a, form);
    await t.test(
      "T28 · Danh mục, nhiều bộ sưu tập độc lập và bỏ chọn",
      async () => {
        const query = "products?collection=" + summer.slug;
        assert.equal((await call(200, query + "&parent=NAM")).total, 1);
        const female = await call(
          201,
          "admin/subcategories",
          a,
          categoryForm("NỮ", "Áo thử"),
        );
        const second = {
          ...payload,
          parent: "NỮ",
          categoryId: female.id,
          collectionIds: [summer.id],
        };
        const extra = new FormData();
        extra.set("product", JSON.stringify(second));
        extra.set("file-0", new Blob([new Uint8Array(bytes)]), "nu.png");
        await call(200, endpoint, a, extra);
        assert.equal((await call(200, query)).total, 2);
        assert.equal((await call(200, query + "&parent=NỮ")).total, 1);
        await call(
          200,
          "admin/collections/" + summer.id,
          a,
          { isActive: false },
          "PATCH",
        );
        assert.equal((await call(200, query)).total, 0);
        assert.equal(
          (await call(200, "products?collection=" + home.slug)).total,
          1,
        );
        const saved = await call(200, "admin/products/" + id, a);
        assert.equal(saved.collections.length, 2);
        assert.equal(saved.variants[0].sku, generated);
        form.set(
          "product",
          JSON.stringify({
            ...update,
            revision: saved.updatedAt,
            collectionIds: [],
          }),
        );
        await call(200, endpoint, a, form);
        assert.equal(
          (await call(200, "admin/products/" + id, a)).collections.length,
          0,
        );
      },
    );
    await t.test(
      "T32 · Số dư theo cỡ, sổ kho và xung đột khi lưu sản phẩm",
      async () => {
        const variantId = item.variants[0].id;
        const detail = () => call(200, "admin/products/" + id, a);
        const history = () =>
          db.inventoryMovement.findMany({
            where: { variantId },
            orderBy: { createdAt: "asc" },
          });
        const saved = await detail();
        assert.equal(saved.variants[0].inventory.availableQty, 7);
        const initial = await history();
        assert.equal(initial.length, 1);
        assert.equal(initial[0].kind, "RECEIPT");
        assert.equal(initial[0].delta, 7);
        assert.equal(initial[0].actorId, admin.id);
        const editStock = (
          status: number,
          revision: string,
          variants: object[],
          stockReason?: string,
        ) => {
          form.set(
            "product",
            JSON.stringify({
              ...update,
              collectionIds: [],
              revision,
              variants,
              stockReason,
            }),
          );
          return call(status, endpoint, a, form);
        };
        const decrease = {
          ...first,
          stock: {
            quantity: 0,
            revision: saved.variants[0].inventory.updatedAt,
          },
        };
        const extra = {
          ...first,
          sizeId: otherSize.id,
          stock: { quantity: 4 },
        };
        await editStock(400, saved.updatedAt, [decrease, extra]);
        await editStock(
          200,
          saved.updatedAt,
          [decrease, extra],
          "Kiểm đếm lại",
        );
        const current = await detail();
        const next = current.variants.find(
          (v: { id: string }) => v.id !== variantId,
        );
        const original = current.variants.find(
          (v: { id: string }) => v.id === variantId,
        );
        assert.equal(original.inventory.availableQty, 0);
        assert.equal(next.inventory.availableQty, 4);
        const log = await history();
        assert.equal(log.length, 2);
        assert.equal(log[1].kind, "ADJUSTMENT");
        assert.equal(log[1].reason, "Kiểm đếm lại");
        assert.equal(log[1].delta, -7);
        const otherRow = {
          ...extra,
          stock: { quantity: 9, revision: next.inventory.updatedAt },
        };
        await call(201, "admin/inventory/adjustments", a, {
          variantId,
          delta: 2,
          kind: "RECEIPT",
          reason: "Nhập thêm",
        });
        const stale = {
          ...first,
          stock: { quantity: 11, revision: original.inventory.updatedAt },
        };
        await editStock(409, current.updatedAt, [otherRow, stale], "Phiên cũ");
        assert.equal(
          (
            await db.inventory.findUniqueOrThrow({
              where: { variantId: next.id },
            })
          ).availableQty,
          4,
        );
        assert.equal(
          await db.inventoryMovement.count({ where: { variantId: next.id } }),
          1,
        );
        await editStock(200, current.updatedAt, [otherRow, first], "Kiểm kê");
        const result = await call(200, "products/" + item.slug);
        assert.deepEqual(
          result.variants
            .map((v: { availableQty: number }) => v.availableQty)
            .sort(),
          [2, 9],
        );
        assert.equal((await history()).length, 3);
      },
    );
  });
  await t.test(
    "T17 · Kiểm tra lý do, cạnh tranh khi trừ kho và đối chiếu sổ",
    async () => {
      const data = {
        variantId: sku.id,
        kind: "RECEIPT",
        delta: 1,
        reason: "Nhập đầu kỳ",
      };
      const stock = "admin/inventory/adjustments";
      await call(400, stock, a, { ...data, delta: -1 });
      await call(400, stock, a, { ...data, reason: " " });
      await call(401, stock, staff.cookie, data);
      assert.equal((await call(201, stock, a, data)).availableQty, 1);
      const decrease = () =>
        request(stock, a, {
          ...data,
          delta: -1,
          kind: "ADJUSTMENT",
          reason: "Kiểm đếm",
        });
      assert.deepEqual(
        (await Promise.all([decrease(), decrease()]))
          .map((r) => r.status)
          .sort(),
        [201, 409],
      );
      const history = await call(
        200,
        "admin/inventory/movements?sku=" + sku.sku,
        a,
      );
      assert.equal(history.total, 2);
      assert.ok(
        history.items.every((m: { actorId: string }) => m.actorId === admin.id),
      );
      assert.equal(
        (await db.inventory.findUniqueOrThrow({ where: { variantId: sku.id } }))
          .availableQty,
        0,
      );
      await screen("/admin/inventory?sku=" + sku.sku, a, "Quản lý kho");
    },
  );
});
