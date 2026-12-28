import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Field, Select } from "@/components/forms/Fields";
import { Form } from "@/components/forms/Form";
import { when } from "@/lib/format";
import AdminLayout from "@/components/layout/AdminLayout";
import Pagination from "../Pagination";
import { pageNo, requireWorkspace } from "../workspace";
import { heading, panel, panelHeading, rowForm, adminLink } from "../styles";

const kinds = {
  RECEIPT: "Nhập hàng",
  ADJUSTMENT: "Điều chỉnh",
  SALE: "Đặt hàng",
  CANCEL: "Hủy đơn",
  RETURN: "Hoàn kho",
};

export default async function Inventory({
  searchParams,
}: PageProps<"/admin/inventory">) {
  const { admin, user, tab } = await requireWorkspace("inventory");
  const query = await searchParams;
  const page = { page: pageNo(query.page), pageSize: 12 };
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
    <AdminLayout user={user} tab={tab}>
      <h1 className={`${heading} mb-7`}>Kho hàng</h1>
      <section className={panel}>
        <form
          className={`${rowForm} min-w-0 gap-3.5`}
          action="/admin/inventory"
        >
          <Field
            title="Tìm mã SKU"
            name="sku"
            defaultValue={sku}
            maxLength={64}
          />
          <Button size="form" type="submit">
            Tìm kiếm
          </Button>
          {sku && (
            <Link className={adminLink} href="/admin/inventory">
              Xem tất cả
            </Link>
          )}
        </form>
        {!data.total && (
          <p className="text-[14px] text-[#606060]">Không tìm thấy biến thể.</p>
        )}
        {data.items.map((v) => (
          <details
            className="group border-t border-line py-4.5"
            key={v.id}
            open={selected?.id === v.id}
          >
            <summary className="cursor-pointer font-medium group-open:mb-3.5">
              <b>{v.sku}</b> · {v.product.name} · {v.color.name} / {v.size.name}{" "}
              · Tồn {v.inventory?.availableQty ?? 0}{" "}
              {v.isActive ? "" : "· Ngừng bán"}
            </summary>
            <Form
              path="admin/inventory/adjustments"
              className={rowForm}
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
            <Link
              className={adminLink}
              href={"?sku=" + encodeURIComponent(v.sku) + "#history"}
            >
              Xem sổ kho của mã này →
            </Link>
          </details>
        ))}
        <Pagination data={data} sku={sku} />
      </section>
      <section className={panel} id="history">
        <h2 className={panelHeading}>
          Sổ kho · {selected?.sku ?? "Tất cả mã"}
        </h2>
        {!history.total ? (
          <p className="text-[14px] text-[#606060]">
            Chưa có biến động tồn kho.
          </p>
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead>
                <tr>
                  <th className="min-w-24 border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]">
                    Thời điểm
                  </th>
                  <th className="min-w-24 border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]">
                    Mã SKU
                  </th>
                  <th className="min-w-24 border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]">
                    Giao dịch
                  </th>
                  <th className="min-w-24 border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]">
                    Thay đổi
                  </th>
                  <th className="min-w-24 border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]">
                    Lý do
                  </th>
                  <th className="min-w-24 border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]">
                    Người thực hiện
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.items.map((m) => (
                  <tr key={m.id}>
                    <td className="min-w-24 border-b border-[#eee] px-2.5 py-3">
                      {when(m.createdAt)}
                    </td>
                    <td className="min-w-24 border-b border-[#eee] px-2.5 py-3">
                      {m.inventory.variant.sku}
                    </td>
                    <td className="min-w-24 border-b border-[#eee] px-2.5 py-3">
                      {kinds[m.kind]}
                    </td>
                    <td className="min-w-24 border-b border-[#eee] px-2.5 py-3">
                      <b>
                        {m.delta > 0 ? "+" : ""}
                        {m.delta}
                      </b>
                    </td>
                    <td className="min-w-24 border-b border-[#eee] px-2.5 py-3">
                      {m.reason || "—"}
                    </td>
                    <td className="min-w-24 border-b border-[#eee] px-2.5 py-3">
                      {m.actor.fullName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination data={history} sku={sku} history />
      </section>
    </AdminLayout>
  );
}
