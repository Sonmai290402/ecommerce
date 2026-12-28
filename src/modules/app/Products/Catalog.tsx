"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Product } from "@/server/catalog";
import { ProductGrid } from "./ProductGrid";
import { ProductView } from "./ProductView";
import { Filters, href } from "./Filters";
import { useCatalog, type Listing, type Options } from "./useCatalog";
import {
  storefront,
  shopHeading,
  sectionTitle,
  shopAction,
  emptyState,
} from "../storefront";

const breadcrumb =
  "mb-4 flex flex-wrap items-center gap-1.5 text-[12px] text-[#666] tablet:mb-7 tablet:gap-2.5 tablet:text-[13px] [&_a:hover]:text-primary";

function ListingGrid({ options }: { options: Options }) {
  const router = useRouter();
  const query = new URLSearchParams(useSearchParams().toString());
  const params = new URLSearchParams(query);
  params.set("pageSize", "12");
  const { data, error, retry, preview } = useCatalog<Listing>(
    "products?" + params,
  );
  const category = options.categories.find(
    (c) => c.slug === query.get("category"),
  );
  const sort = query.get("sort") ?? "newest";
  return (
    <>
      <div className={breadcrumb}>
        <Link href="/">Trang chủ</Link> / Sản phẩm
      </div>
      <div className={sectionTitle}>
        <h1 className={shopHeading}>
          {category?.name ?? "Tất cả sản phẩm"}{" "}
          {data && (
            <small className="text-[14px] tracking-normal text-[#666]">
              ({data.total})
            </small>
          )}
        </h1>
        <select
          className="block min-h-11 min-w-0 rounded-[7px] border border-[#cfcfcf] bg-white px-3 py-2.5 text-[14px] leading-[1.4] font-normal"
          aria-label="Sắp xếp sản phẩm"
          value={sort}
          onChange={(e) => router.push(href(query, { sort: e.target.value }))}
        >
          <option value="newest">Mới nhất</option>
          <option value="price_asc">Giá thấp đến cao</option>
          <option value="price_desc">Giá cao đến thấp</option>
        </select>
      </div>
      <Filters options={options} query={query} />
      {preview && (
        <small className="text-[14px] tracking-normal text-[#666]">
          Đang xem dữ liệu mẫu trên máy.
        </small>
      )}
      {error ? (
        <div className={emptyState} role="alert">
          {error}
          <button
            className="cursor-pointer rounded-lg border border-[#ccc] px-4 py-2.5 hover:border-primary"
            onClick={retry}
          >
            Thử lại
          </button>
          <Link className="hover:text-primary" href="/products">
            Bỏ lọc
          </Link>
        </div>
      ) : !data ? (
        <p role="status">Đang tải sản phẩm…</p>
      ) : data.items.length === 0 ? (
        <div className={emptyState}>
          <Search size={32} />
          <h2 className={shopHeading}>Không tìm thấy sản phẩm</h2>
          <Link className={shopAction} href="/products">
            Bỏ bộ lọc
          </Link>
        </div>
      ) : (
        <ProductGrid
          items={data.items}
          fee={options.shippingFeeVnd}
          requestedColor={(item) =>
            query.get("color")?.toUpperCase() ||
            item.variants.find(
              (v) =>
                (!query.get("size") ||
                  v.size.code === query.get("size")?.toUpperCase()) &&
                (query.get("inStock") !== "true" || v.availableQty > 0),
            )?.color.code
          }
        />
      )}
      {data && data.total > data.pageSize && (
        <div className="flex items-center justify-center gap-6 pt-12">
          {data.page > 1 && (
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary"
              href={href(query, { page: String(data.page - 1) })}
            >
              <ChevronLeft />
              Trang trước
            </Link>
          )}
          <span>
            Trang {data.page} / {Math.ceil(data.total / data.pageSize)}
          </span>
          {data.page * data.pageSize < data.total && (
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary"
              href={href(query, { page: String(data.page + 1) })}
            >
              Trang sau
              <ChevronRight />
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function Detail({ slug, fee }: { slug: string; fee: string }) {
  const query = useSearchParams();
  const { data, error, retry } = useCatalog<Product>(
    "products/" + encodeURIComponent(slug),
  );
  return (
    <>
      <div className={breadcrumb}>
        <Link href="/">Trang chủ</Link> / <Link href="/products">Sản phẩm</Link>
        {data && <> / {data.name}</>}
      </div>
      {error ? (
        <div role="alert">
          {error}{" "}
          <button
            className="cursor-pointer rounded-lg border border-[#ccc] px-4 py-2.5 hover:border-primary"
            onClick={retry}
          >
            Thử lại
          </button>
        </div>
      ) : data ? (
        <ProductView
          key={query.toString()}
          item={data}
          requested={query.get("color")?.toUpperCase()}
          variantId={query.get("variant") ?? undefined}
          fee={fee}
        />
      ) : (
        <p role="status">Đang tải sản phẩm…</p>
      )}
    </>
  );
}

export function Catalog({ slug }: { slug?: string }) {
  const { data, error, retry } = useCatalog<Options>("catalog-options");
  if (error)
    return (
      <div role="alert">
        {error}{" "}
        <button
          className="cursor-pointer rounded-lg border border-[#ccc] px-4 py-2.5 hover:border-primary"
          onClick={retry}
        >
          Thử lại
        </button>
      </div>
    );
  if (!data) return <p role="status">Đang tải danh mục…</p>;
  return (
    <div className={storefront}>
      {slug ? (
        <Detail slug={slug} fee={data.shippingFeeVnd} />
      ) : (
        <ListingGrid options={data} />
      )}
    </div>
  );
}
