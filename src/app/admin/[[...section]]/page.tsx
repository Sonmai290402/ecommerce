import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServices } from "@/server/app.module";
import { requireAccount } from "../../session";
import { Form } from "../../form";
import { Field, Select } from "../../fields";
import { ProductEditor, statusLabel } from "../product-editor";

const tabs = {
  products: "Sản phẩm",
  categories: "Danh mục",
  inventory: "Kho hàng",
  orders: "Đơn hàng",
};
const orderStatus = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  RETURNING: "Đang hoàn",
  RETURNED: "Đã hoàn",
};
const kinds = {
  RECEIPT: "Nhập hàng",
  ADJUSTMENT: "Điều chỉnh",
  SALE: "Đặt hàng",
  CANCEL: "Hủy đơn",
  RETURN: "Hoàn kho",
};
const money = (amount: bigint) => amount.toLocaleString("vi-VN") + " đ";
const when = (date: Date) =>
  date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const pageNo = (n?: string | string[]) =>
  typeof n === "string" && /^\d{1,6}$/.test(n) && Number(n) > 0 ? Number(n) : 1;
function Pages({
  data,
  sku = "",
  history = false,
}: {
  data: { page: number; pageSize: number; total: number };
  sku?: string;
  history?: boolean;
}) {
  const { page, pageSize, total } = data;
  const url = (n: number) =>
    "?" +
    new URLSearchParams({ sku, [history ? "history" : "page"]: String(n) }) +
    (history ? "#history" : "");
  return total > pageSize || page > 1 ? (
    <div className="toolbar">
      {page > 1 && <Link href={url(page - 1)}>← Trang trước</Link>}
      <small>
        Trang {page} · {total} kết quả
      </small>
      {page * pageSize < total && <Link href={url(page + 1)}>Trang sau →</Link>}
    </div>
  ) : null;
}
type Props = PageProps<"/admin/[[...section]]">;
async function Workspace({ params, searchParams }: Props) {
  const user = await requireAccount();
  const [tab, key, extra] = (await params).section ?? [];
  if (user.role === "CUSTOMER") redirect("/account");
  if (!tab)
    redirect(user.role === "STAFF" ? "/admin/orders" : "/admin/products");
  if (user.role === "STAFF" && tab !== "orders") redirect("/admin/orders");
  if (extra || (key && tab !== "products") || !Object.hasOwn(tabs, tab))
    notFound();
  const { admin } = await getServices();
  const query = await searchParams;
  const page = { page: pageNo(query.page), pageSize: 12 };
  async function content() {
    switch (tab) {
      case "categories": {
        const data = await admin.categories(page, user);
        return (
          <>
            <h1>Danh mục</h1>
            <section className="panel">
              <h2>Thêm danh mục</h2>
              <Form
                path="admin/categories"
                label="Thêm danh mục"
                className="row"
                clear
              >
                <Field title="Tên" name="name" />
                <Field title="Đường dẫn" name="slug" placeholder="ao-khoac" />
              </Form>
            </section>
            <section className="panel">
              <h2>Danh sách danh mục</h2>
              <p>Ẩn danh mục sẽ ẩn tất cả sản phẩm bên trong khỏi cửa hàng.</p>
              {data.items.map((c) => (
                <Form
                  path={"admin/categories/" + c.id}
                  key={c.id}
                  patch
                  label="Lưu"
                  quiet
                  className="row"
                >
                  <Field title="Tên" name="name" defaultValue={c.name} />
                  <Field title="Đường dẫn" name="slug" defaultValue={c.slug} />
                  <Select
                    title="Hiển thị"
                    name="isActive"
                    value={String(c.isActive)}
                  >
                    <option value="true">Công khai</option>
                    <option value="false">Ẩn</option>
                  </Select>
                </Form>
              ))}
              <Pages data={data} />
            </section>
          </>
        );
      }
      case "products": {
        if (key)
          return <ProductEditor admin={admin} user={user} productId={key} />;
        const data = await admin.products(user, page);
        return (
          <>
            <div className="toolbar">
              <h1>Sản phẩm</h1>
              <Link className="primary" href="/admin/products/new">
                + Tạo sản phẩm
              </Link>
            </div>
            <section className="panel">
              {!data.total && <p>Chưa có sản phẩm.</p>}
              {data.items.map((p) => (
                <Link
                  key={p.id}
                  className="line product-line"
                  href={"/admin/products/" + p.id}
                >
                  <div>
                    <b>{p.name}</b>
                    <p>
                      {p.category.name} · {p._count.variants} biến thể
                    </p>
                  </div>
                  <b>{money(p.priceVnd)}</b>
                  <span className="badge">
                    {!p.category.isActive
                      ? "Danh mục ẩn"
                      : statusLabel[p.status]}
                  </span>
                  <span>Sửa →</span>
                </Link>
              ))}
              <Pages data={data} />
            </section>
          </>
        );
      }
      case "inventory": {
        const sku =
          typeof query.sku === "string"
            ? query.sku.trim().toUpperCase().slice(0, 64)
            : "";
        const data = await admin.inventory(user, page, sku);
        const selected = data.items.find((v) => v.sku === sku);
        const history = await admin.movements(
          user,
          { page: pageNo(query.history), pageSize: 12 },
          selected?.sku,
        );
        return (
          <>
            <h1>Kho hàng</h1>
            <section className="panel">
              <form className="editor row" action="/admin/inventory">
                <Field
                  title="Tìm mã SKU"
                  name="sku"
                  defaultValue={sku}
                  maxLength={64}
                />
                <button className="primary">Tìm kiếm</button>
                {sku && <Link href="/admin/inventory">Xem tất cả</Link>}
              </form>
              {!data.total && <p>Không tìm thấy biến thể.</p>}
              {data.items.map((v) => (
                <details key={v.id} open={selected?.id === v.id}>
                  <summary>
                    <b>{v.sku}</b> · {v.product.name} · {v.color.name} /{" "}
                    {v.size.name} · Tồn {v.inventory?.availableQty ?? 0}{" "}
                    {v.isActive ? "" : "· Ngừng bán"}
                  </summary>
                  <Form
                    path="admin/inventory/adjustments"
                    className="row"
                    label="Ghi sổ"
                    stock={v.sku}
                    clear
                  >
                    <input type="hidden" name="variantId" value={v.id} />
                    <Select title="Loại giao dịch" name="kind">
                      <option value="RECEIPT">Nhập hàng</option>
                      <option value="ADJUSTMENT">Điều chỉnh</option>
                    </Select>
                    <Field
                      title="Thay đổi (± chiếc)"
                      type="number"
                      name="delta"
                      placeholder="10 hoặc -2"
                    />
                    <Field title="Lý do" name="reason" maxLength={500} />
                  </Form>
                  <Link href={"?sku=" + encodeURIComponent(v.sku) + "#history"}>
                    Xem sổ kho của mã này →
                  </Link>
                </details>
              ))}
              <Pages data={data} sku={sku} />
            </section>
            <section className="panel" id="history">
              <h2>Sổ kho · {selected?.sku ?? "Tất cả mã"}</h2>
              {!history.total ? (
                <p>Chưa có biến động tồn kho.</p>
              ) : (
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Thời điểm</th>
                        <th>Mã SKU</th>
                        <th>Giao dịch</th>
                        <th>Thay đổi</th>
                        <th>Lý do</th>
                        <th>Người thực hiện</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.items.map((m) => (
                        <tr key={m.id}>
                          <td>{when(m.createdAt)}</td>
                          <td>{m.inventory.variant.sku}</td>
                          <td>{kinds[m.kind]}</td>
                          <td>
                            <b>
                              {m.delta > 0 ? "+" : ""}
                              {m.delta}
                            </b>
                          </td>
                          <td>{m.reason || "—"}</td>
                          <td>{m.actor.fullName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pages data={history} sku={sku} history />
            </section>
          </>
        );
      }
      case "orders": {
        const data = await admin.orders(user, page);
        return (
          <>
            <h1>Đơn hàng</h1>
            <section className="panel">
              {!data.total && <p>Chưa có đơn hàng.</p>}
              {data.items.map((o) => (
                <div key={o.code} className="line">
                  <div>
                    <b>{o.code}</b>
                    <p>{when(o.createdAt)}</p>
                  </div>
                  <span>{o.recipientName}</span>
                  <b>{money(o.totalVnd)}</b>
                  <span className="badge">{orderStatus[o.status]}</span>
                </div>
              ))}
              <Pages data={data} />
            </section>
          </>
        );
      }
    }
  }
  return (
    <div className="workspace">
      <aside>
        <div className="identity">
          <b>{user.fullName}</b>
          <small>{user.role === "ADMIN" ? "Quản trị viên" : "Nhân viên"}</small>
        </div>
        {Object.entries(tabs)
          .filter(([k]) => user.role === "ADMIN" || k === "orders")
          .map(([k, title]) => (
            <Link
              key={k}
              aria-current={k === tab ? "page" : undefined}
              href={"/admin/" + k}
            >
              {title}
            </Link>
          ))}
        <Form path="auth/logout" label="Đăng xuất" quiet />
      </aside>
      <div>{await content()}</div>
    </div>
  );
}
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p>Đang tải dữ liệu…</p>}>
      <Workspace {...props} />
    </Suspense>
  );
}
