import { NextRequest, NextResponse } from "next/server";
import { previousCookie } from "@/legacy-brand";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { getServices } from "@/server/app.module";
import { cookieName, lifetime, authorize } from "@/server/auth";
import { pagination } from "@/server/admin";
import { ApiError, fail, invalid, missing, forbidden } from "@/server/errors";
import { databaseErrorInfo } from "@/server/database";
import { localMode } from "@/server/integrations";
import { sampleCart } from "@/server/cart";

function json(data: unknown, status = 200, session?: string) {
  const response = new NextResponse(
    JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
    {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    },
  );
  if (session !== undefined) {
    response.cookies.set(cookieName, session, {
      httpOnly: true,
      secure: !localMode() || process.env.APP_URL?.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: session ? lifetime : 0,
    });
    response.cookies.delete(previousCookie);
  }
  return response;
}
async function body(req: NextRequest, upload: boolean | "editor" = false) {
  const max = upload === "editor" ? 26_500_000 : upload ? 5500000 : 65536;
  const tooLarge = () =>
    fail(
      413,
      "TOO_LARGE",
      upload === "editor"
        ? "Tổng dung lượng ảnh mỗi lần lưu tối đa 25 MB."
        : upload
          ? "Ảnh không được vượt quá 5 MB."
          : "Dữ liệu quá lớn.",
    );
  if (Number(req.headers.get("content-length")) > max) tooLarge();
  const type = req.headers.get("content-type") || "";
  if (
    type.split(";")[0] !== (upload ? "multipart/form-data" : "application/json")
  )
    invalid("Định dạng dữ liệu không đúng.");
  const reader = req.body?.getReader();
  if (!reader) return invalid("Thiếu dữ liệu.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > max) {
      await reader.cancel();
      tooLarge();
    }
    chunks.push(value);
  }
  const copy = new Response(Buffer.concat(chunks), {
    headers: { "Content-Type": type },
  });
  try {
    return upload ? await copy.formData() : ((await copy.json()) as unknown);
  } catch {
    return invalid("Không đọc được dữ liệu.");
  }
}
async function categoryBody(req: NextRequest) {
  if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const form = (await body(req, true)) as FormData;
    if (form.getAll("file").length > 1) invalid("Chỉ chọn một ảnh danh mục.");
    return Object.fromEntries(form);
  }
  return body(req);
}
async function dispatch(req: NextRequest, path: string[]) {
  const method = req.method;
  const route = method + " " + path.join("/");
  const [group, resource, key, sub] = path;
  const params = req.nextUrl.searchParams;
  if (method !== "GET") {
    const origin = req.headers.get("origin");
    const expected = process.env.APP_URL
      ? new URL(process.env.APP_URL).origin
      : req.nextUrl.protocol + "//" + req.headers.get("host");
    if (
      origin ? origin !== expected : req.headers.get("x-yolo-request") !== "1"
    )
      forbidden();
  }
  if (
    method === "GET" &&
    group === "uploads" &&
    path.length === 2 &&
    localMode() &&
    /^[0-9a-f-]{36}\.webp$/.test(resource)
  ) {
    const data = await readFile(".local/uploads/" + resource).catch(() =>
      missing(),
    );
    return new NextResponse(data, {
      headers: {
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const raw =
    req.cookies.get(cookieName)?.value ??
    req.cookies.get(previousCookie)?.value ??
    "";
  if (route === "GET cart/state" && !raw) return json({ owner: null });
  if (
    route === "POST cart/preview" &&
    process.env.NODE_ENV === "development" &&
    process.env.APP_ENV !== "production" &&
    !process.env.DATABASE_URL
  ) {
    const { previewCatalog } = await import("@/server/preview");
    return json(
      sampleCart(await body(req), (await previewCatalog.list(1, 100)).items),
    );
  }
  const { admin, auth, cart, orders } = await getServices();
  switch (route) {
    case "POST cart/preview":
      return json(await cart.preview(await body(req)));
    case "GET cart/state": {
      const user = await auth.current(raw);
      if (!user) return json({ owner: null });
      if (user.role !== "CUSTOMER") return json({ internal: true });
      return json({ owner: user.id, cart: await cart.read(user) });
    }
    case "GET main-categories":
      return json(await admin.parents());
    case "GET subcategories":
    case "GET categories":
      return json(await admin.categories(pagination(params)));
    case "POST auth/register":
      return json(await auth.register(await body(req)), 201);
    case "POST auth/login": {
      const { raw, account } = await auth.login(await body(req));
      return json(account, 200, raw);
    }
    case "POST auth/forgot-password":
      return json(await auth.forgot(await body(req)));
    case "POST auth/reset-password":
      return json(await auth.reset(await body(req)));
    case "POST auth/logout":
      await auth.logout(raw);
      return json({ ok: true }, 200, "");
    case "POST auth/refresh":
      return json({ ok: true }, 200, await auth.refresh(raw));
  }
  const actor = authorize(await auth.current(raw));
  if (route === "POST checkout/quote") return json(await orders.quote(actor));
  if (group === "orders") {
    authorize(actor, "CUSTOMER");
    if (route === "POST orders") {
      const result = await orders.place(
        actor,
        req.headers.get("Idempotency-Key"),
        await body(req),
      );
      return json(result.order, result.created ? 201 : 200);
    }
    if (route === "GET orders")
      return json(
        await orders.list(actor, pagination(params), params.get("status")),
      );
    if (method === "GET" && path.length === 2)
      return json(await orders.detail(actor, resource));
    if (method === "POST" && path.length === 3 && key === "cancel")
      return json(await orders.cancel(actor, resource));
    return missing();
  }
  if (group === "cart") {
    authorize(actor, "CUSTOMER");
    const owner = req.headers.get("X-Cart-Owner");
    if (owner && owner !== actor.id)
      fail(409, "CART_CHANGED", "Tài khoản đã thay đổi. Hãy tải lại giỏ.");
    if (route === "GET cart") return json(await cart.read(actor));
    if (route === "POST cart/merge")
      return json(await cart.merge(actor, await body(req)));
    if (
      path.length === 3 &&
      resource === "items" &&
      (method === "PUT" || method === "DELETE")
    )
      return json(
        await cart.change(
          actor,
          key,
          method === "PUT" ? await body(req) : null,
          method === "DELETE",
          req.headers.get("X-Cart-Version"),
        ),
      );
    return missing();
  }
  if (route === "GET me") return json(actor);
  if (route === "PATCH me")
    return json(await auth.update(actor, await body(req)));
  if (group !== "admin") return missing();
  if (route === "GET admin/orders")
    return json(await admin.orders(actor, pagination(params)));
  authorize(actor, "ADMIN");
  const sku = params.get("sku") || undefined;
  switch (route) {
    case "GET admin/main-categories":
      return json(await admin.parents());
    case "GET admin/collections":
      return json(await admin.groups(actor, "collections"));
    case "POST admin/collections":
      return json(await admin.saveCollection(actor, await body(req)), 201);
    case "GET admin/subcategories":
    case "GET admin/categories":
      return json(await admin.categories(pagination(params), actor));
    case "POST admin/subcategories":
    case "POST admin/categories":
      return json(
        await admin.saveCategory(actor, await categoryBody(req)),
        201,
      );
    case "GET admin/options":
      return json(await admin.options(actor));
    case "POST admin/colors":
      return json(await admin.addColor(actor, await body(req)), 201);
    case "GET admin/products":
      return json(
        await admin.products(
          actor,
          pagination(params),
          Object.fromEntries(params),
        ),
      );
    case "POST admin/products/save":
      return json(
        await admin.saveProduct(actor, (await body(req, "editor")) as FormData),
      );
    case "POST admin/products":
      return json(await admin.create(actor, await body(req)), 201);
    case "GET admin/inventory":
      return json(await admin.inventory(actor, pagination(params), sku));
    case "GET admin/inventory/movements":
      return json(await admin.movements(actor, pagination(params), sku));
    case "POST admin/inventory/adjustments":
      return json(await admin.adjust(actor, await body(req)), 201);
  }
  if (path.length === 3) {
    if (
      method === "DELETE" &&
      (resource === "subcategories" || resource === "categories")
    )
      return json(await admin.deleteCategory(actor, key));
    if (method === "GET" && resource === "products")
      return json(await admin.detail(actor, key));
    if (method === "PATCH") {
      const data =
        resource === "categories" || resource === "subcategories"
          ? await categoryBody(req)
          : await body(req);
      switch (resource) {
        case "collections":
          return json(await admin.saveCollection(actor, data, key));
        case "subcategories":
        case "categories":
          return json(await admin.saveCategory(actor, data, key));
        case "products":
          return json(await admin.edit(actor, key, data));
        case "variants":
          return json(await admin.toggle(actor, key, data));
        case "images":
          return json(await admin.editImage(actor, key, data));
      }
    }
  }
  if (path.length === 4 && method === "POST" && resource === "products") {
    if (sub === "variants")
      return json(await admin.addVariant(actor, key, await body(req)), 201);
    if (sub === "images")
      return json(
        await admin.addImage(actor, key, (await body(req, true)) as FormData),
        201,
      );
  }
  return missing();
}
export async function handle(
  req: NextRequest,
  ctx: RouteContext<"/api/v1/[...path]">,
) {
  try {
    return await dispatch(req, (await ctx.params).path);
  } catch (error) {
    if (error instanceof ApiError)
      return json({ code: error.code, message: error.message }, error.status);
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      const field = issue.path.includes("stock")
        ? "stock"
        : String(issue.path[0]);
      const hints: Record<string, string> = {
        name: "Vui lòng nhập tên từ 1 đến 160 ký tự.",
        parent: "Vui lòng chọn danh mục chính NAM hoặc NỮ.",
        categoryId: "Vui lòng chọn danh mục.",
        file: "Vui lòng chọn ảnh hợp lệ.",
        password: "Mật khẩu cần từ 10 đến 128 ký tự.",
        email: "Kiểm tra lại địa chỉ email.",
        phone: "Số điện thoại cần từ 9 đến 15 chữ số.",

        recipientName: "Hãy nhập tên người nhận, tối đa 100 ký tự.",
        shippingAddress: "Hãy nhập địa chỉ nhận hàng, tối đa 500 ký tự.",
        note: "Ghi chú tối đa 500 ký tự.",
        priceVnd: "Nhập giá nguyên dương bằng đồng.",
        sizeGuide:
          "Kiểm tra số đo dương, mã cỡ không trùng và đủ chiều dài cùng ít nhất một số đo vòng.",
        stock:
          "Số lượng tồn kho phải là số nguyên không âm và trong giới hạn cho phép.",
        stockReason: "Nhập lý do điều chỉnh tồn kho từ 1 đến 500 ký tự.",
        reason: "Nhập lý do thay đổi tồn kho.",
        delta: "Nhập số nguyên khác 0.",
      };
      return json(
        {
          code: "INVALID_INPUT",
          message:
            issue.code === "unrecognized_keys" && issue.keys.includes("slug")
              ? "Biểu mẫu đã cũ. Hãy tải lại trang rồi thử lại."
              : (hints[field] ??
                "Dữ liệu không hợp lệ. Kiểm tra lại các trường đã nhập."),
        },
        400,
      );
    }
    const code = (error as { code?: string })?.code;
    if (code === "P2002")
      return json(
        {
          code: "DUPLICATE",
          message: "Email, mã hoặc tổ hợp màu và kích cỡ đã tồn tại.",
        },
        409,
      );
    if (code === "P2025" || code === "P2003")
      return json(
        { code: "NOT_FOUND", message: "Không tìm thấy dữ liệu liên quan." },
        404,
      );
    console.error("Lỗi xử lý yêu cầu", databaseErrorInfo(error));
    return json(
      {
        code: "UNAVAILABLE",
        message: "Máy chủ tạm thời không khả dụng. Hãy thử lại sau.",
      },
      503,
    );
  }
}
