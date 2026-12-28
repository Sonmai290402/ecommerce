"use client";
import { Button } from "@/components/ui/button";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Product } from "@/server/catalog";
import { ProductGrid } from "./ProductGrid";
import {
  ProductDetailSkeleton,
  ProductGridSkeleton,
} from "@/components/product/ProductSkeleton";
import { ProductView } from "./ProductView";
import { Filters, href } from "./Filters";
import { useCatalog, type Listing, type Options } from "./useCatalog";
import {
  storefront,
  shopHeading,
  sectionTitle,
  emptyState,
} from "../storefront";

import { ProductBreadcrumb } from "./ProductBreadcrumb";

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
      <ProductBreadcrumb category={category?.name} />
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
          <Button
            variant="outline"
            size="form"
            type="button"

            onClick={retry}
          >
            Thử lại
          </Button>
          <Link className="hover:text-primary" href="/products">
            Bỏ lọc
          </Link>
        </div>
      ) : !data ? (
        <ProductGridSkeleton />
      ) : data.items.length === 0 ? (
        <div className={emptyState}>
          <Search size={32} />
          <h2 className={shopHeading}>Không tìm thấy sản phẩm</h2>
          <Button asChild size="shop">
            <Link href="/products">Bỏ bộ lọc</Link>
          </Button>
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
            <Button
              asChild
              variant="plain"
              size="auto"
              className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary"
            >
              <Link href={href(query, { page: String(data.page - 1) })}>
                <ChevronLeft />
                Trang trước
              </Link>
            </Button>
          )}
          <span>
            Trang {data.page} / {Math.ceil(data.total / data.pageSize)}
          </span>
          {data.page * data.pageSize < data.total && (
            <Button
              asChild
              variant="plain"
              size="auto"
              className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary"
            >
              <Link href={href(query, { page: String(data.page + 1) })}>
                Trang sau
                <ChevronRight />
              </Link>
            </Button>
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
      <ProductBreadcrumb
        category={data?.category.name}
        categorySlug={data?.category.slug}
        product={data?.name}
      />
      {error ? (
        <div role="alert">
          {error}{" "}
          <Button
            variant="outline"
            size="form"
            type="button"

            onClick={retry}
          >
            Thử lại
          </Button>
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
        <ProductDetailSkeleton />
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
        <Button
          variant="outline"
          size="form"
          type="button"

          onClick={retry}
        >
          Thử lại
        </Button>
      </div>
    );
  if (!data) return slug ? <ProductDetailSkeleton /> : <ProductGridSkeleton />;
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
