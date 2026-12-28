import { price, when } from "@/lib/format";
import AdminLayout from "@/components/layout/AdminLayout";
import Pagination from "../Pagination";
import { pageNo, requireWorkspace } from "../workspace";
import { heading, panel, dataRow, badge } from "../styles";

const orderStatus = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  RETURNING: "Đang hoàn",
  RETURNED: "Đã hoàn",
};

export default async function Orders({
  searchParams,
}: PageProps<"/admin/orders">) {
  const { admin, user, tab } = await requireWorkspace("orders");
  const query = await searchParams;
  const page = { page: pageNo(query.page), pageSize: 12 };
  const data = await admin.orders(user, page);
  return (
    <AdminLayout user={user} tab={tab}>
      <h1 className={`${heading} mb-7`}>Đơn hàng</h1>
      <section className={panel}>
        {!data.total && (
          <p className="text-[14px] text-[#606060]">Chưa có đơn hàng.</p>
        )}
        {data.items.map((o) => (
          <div key={o.code} className={dataRow}>
            <div>
              <b>{o.code}</b>
              <p className="text-[14px] font-normal text-[#333]">
                {when(o.createdAt)}
              </p>
            </div>
            <span>{o.recipientName}</span>
            <b>{price(o.totalVnd)}</b>
            <span className={badge}>{orderStatus[o.status]}</span>
          </div>
        ))}
        <Pagination data={data} />
      </section>
    </AdminLayout>
  );
}
