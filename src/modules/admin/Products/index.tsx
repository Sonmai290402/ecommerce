import CategoryFilters from "./CategoryFilters";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, ImageIcon } from "lucide-react";
import { z } from "zod";
import { redirect } from "next/navigation";
import { imageUrl } from "@/server/catalog";
import { price } from "@/lib/format";
import { statusLabel } from "./status";
import Visibility from "./Visibility";
import Pagination from "../Pagination";
import { pageNo, requireWorkspace } from "../workspace";
import { heading, toolbar, panel, field, table } from "../styles";

export default async function Products({
  searchParams,
}: PageProps<"/admin/products">) {
  const { admin, user } = await requireWorkspace("products");
  const query = await searchParams;
  const filters = {
    q: typeof query.q === "string" ? query.q.trim().slice(0, 160) : "",
    collection: z.uuid().safeParse(query.collection).data ?? "",
    parent: z.enum(["NAM", "NỮ"]).safeParse(query.parent).data ?? "",
    category: z.uuid().safeParse(query.category).data ?? "",
    status: z.enum(statusLabelKeys).safeParse(query.status).data ?? "",
  };
  const page = { page: pageNo(query.page), pageSize: 5 };
  const [data, { categories, collections }] = await Promise.all([
    admin.products(user, page, filters),
    admin.options(user),
  ]);
  if (page.page > Math.max(1, Math.ceil(data.total / page.pageSize)))
    redirect("/admin/products?" + new URLSearchParams(filters));
  const filtered = Object.values(filters).some(Boolean);
  return (
    <div className="space-y-6">
      <div className={toolbar}>
        <div>
          <h1 className={heading}>Quản lý sản phẩm</h1>
          <p className="mt-1 text-neutral-600">
            Quản lý danh sách sản phẩm, giá bán, tồn kho và trạng thái hiển thị.
          </p>
        </div>
        <Button asChild size="form">
          <Link href="/admin/products/new">
            <Plus />
            Thêm sản phẩm
          </Link>
        </Button>
      </div>
      <form
        key={JSON.stringify(filters)}
        action="/admin/products"
        className={
          panel +
          " grid items-center gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_auto]"
        }
      >
        <div className="relative">
          <Search className="absolute top-3 left-3 size-5 text-neutral-500" />
          <input
            type="search"
            aria-label="Tìm sản phẩm"
            placeholder="Tìm theo tên sản phẩm hoặc SKU..."
            name="q"
            defaultValue={filters.q}
            maxLength={160}
            className={field + " pl-10"}
          />
        </div>
        <CategoryFilters
          categories={categories}
          initialParent={filters.parent}
          initialCategory={filters.category}
        />
        <select
          className={field}
          name="collection"
          aria-label="Bộ sưu tập"
          defaultValue={filters.collection}
        >
          <option value="">Tất cả bộ sưu tập</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className={field}
          name="status"
          aria-label="Trạng thái"
          defaultValue={filters.status}
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabel).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <div className="flex items-center">
          <Button variant="outline" size="form">
            Tìm kiếm
          </Button>
          {filtered && (
            <Button asChild variant="link">
              <Link href="/admin/products">Đặt lại</Link>
            </Button>
          )}
        </div>
      </form>
      <section className={panel + " overflow-hidden"}>
        <div className="overflow-x-auto">
          <table
            className={
              table +
              " max-desktop:block max-desktop:[&_td]:py-1.5 max-desktop:[&_td]:whitespace-normal"
            }
          >
            <thead className="max-desktop:sr-only">
              <tr>
                {[
                  "Sản phẩm",
                  "Danh mục",
                  "Giá bán",
                  "Tồn kho",
                  "Trạng thái",
                  "Thao tác",
                ].map((t) => (
                  <th key={t} className="last:text-right">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="max-desktop:block">
              {data.items.map((p) => {
                const img = p.images[0],
                  url = "/admin/products/" + p.id;
                const active = p.status === "ACTIVE";
                return (
                  <tr
                    key={p.id}
                    className="max-desktop:grid max-desktop:grid-cols-[1fr_auto] max-desktop:items-center max-desktop:py-3"
                  >
                    <td className="col-span-2">
                      <Link
                        href={url}
                        className="flex items-center gap-3 font-semibold hover:text-primary"
                      >
                        {img ? (
                          <Image
                            unoptimized
                            width={48}
                            height={60}
                            className="h-15 w-12 shrink-0 rounded-md object-cover"
                            src={imageUrl(img.url)}
                            alt={img.altText}
                          />
                        ) : (
                          <span className="grid h-15 w-12 place-items-center rounded-md bg-neutral-100 text-neutral-400">
                            <ImageIcon />
                          </span>
                        )}
                        <span className="min-w-36 whitespace-normal wrap-anywhere">
                          {p.name}
                        </span>
                      </Link>
                    </td>
                    <td className="wrap-anywhere">
                      {p.category.parent} / {p.category.name}
                      {!p.category.isActive && " (ẩn)"}
                    </td>
                    <td className="font-medium max-desktop:text-right">
                      {price(p.priceVnd)}
                    </td>
                    <td>
                      <span className="desktop:hidden">Tồn kho · </span>
                      {p.variants.reduce(
                        (sum, v) => sum + (v.inventory?.availableQty ?? 0),
                        0,
                      )}
                    </td>
                    <td className="max-desktop:text-right">
                      <span
                        className={
                          "rounded-full px-2.5 py-1 text-xs font-medium " +
                          (active
                            ? "bg-emerald-50 text-emerald-800"
                            : p.status === "DRAFT"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-neutral-100 text-neutral-600")
                        }
                      >
                        {statusLabel[p.status]}
                      </span>
                    </td>
                    <td className="col-span-2">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={url}>Chỉnh sửa</Link>
                        </Button>
                        <Visibility id={p.id} active={active} name={p.name} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!data.total && (
          <p className="p-12 text-center text-neutral-600">
            {filtered
              ? "Không tìm thấy sản phẩm phù hợp."
              : "Chưa có sản phẩm."}
          </p>
        )}
        <Pagination data={data} filters={filters} />
      </section>
    </div>
  );
}
const statusLabelKeys = ["DRAFT", "HIDDEN", "ACTIVE"] as const;
