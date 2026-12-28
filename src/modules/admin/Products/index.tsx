import { Button } from "@/components/ui/button";
import Link from "next/link";
import { price } from "@/lib/format";
import { statusLabel } from "./status";
import AdminLayout from "@/components/layout/AdminLayout";
import Pagination from "../Pagination";
import { pageNo, requireWorkspace } from "../workspace";
import { heading, toolbar, panel, badge } from "../styles";

export default async function Products({
  searchParams,
}: PageProps<"/admin/products">) {
  const { admin, user, tab } = await requireWorkspace("products");
  const query = await searchParams;
  const page = { page: pageNo(query.page), pageSize: 12 };
  const data = await admin.products(user, page);
  return (
    <AdminLayout user={user} tab={tab}>
      <div className={toolbar}>
        <h1 className={heading}>Sản phẩm</h1>
        <Button asChild size="form">
          <Link href="/admin/products/new">+ Tạo sản phẩm</Link>
        </Button>
      </div>
      <section className={panel}>
        {!data.total && (
          <p className="text-[14px] text-[#606060]">Chưa có sản phẩm.</p>
        )}
        {data.items.map((p) => (
          <Link
            key={p.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-line py-4.5 font-semibold first:border-t-0 first:pt-0 last:pb-0 xs:gap-4.5 sidebar:grid-cols-[2fr_1fr_1fr_auto]"
            href={"/admin/products/" + p.id}
          >
            <div>
              <b className="font-semibold text-[#333]">{p.name}</b>
              <p className="text-[14px] font-normal text-[#333]">
                {p.category.name} · {p._count.variants} biến thể
              </p>
            </div>
            <b className="font-normal text-[#333]">{price(p.priceVnd)}</b>
            <span className={badge}>
              {!p.category.isActive ? "Danh mục ẩn" : statusLabel[p.status]}
            </span>
            <span>Sửa →</span>
          </Link>
        ))}
        <Pagination data={data} />
      </section>
    </AdminLayout>
  );
}
