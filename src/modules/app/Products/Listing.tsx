import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";
import { Button } from "@/components/ui/button";
import { emptyState, shopHeading } from "../storefront";
import { previewOptions } from "../preview";
import { pageSize, previewListing } from "./catalogQuery";
import { useCatalog, type Listing, type Options } from "./useCatalog";
import { Filters } from "./Filters";
import { ListingHeader, ListingToolbar } from "./ListingToolbar";
import { ListingPagination } from "./ListingPagination";
import { listingLayout } from "./ListingSkeleton";
import { ProductGrid } from "./ProductGrid";

export function ProductListing({ options }: { options: Options }) {
  const query = new URLSearchParams(useSearchParams().toString());
  const params = new URLSearchParams(query);
  params.set("pageSize", String(pageSize));
  // Mọi sản phẩm đang bán đều có biến thể. Dựa vào tùy chọn toàn kho, không dựa vào kết quả sau lọc.
  const preview =
    !options.categories.length &&
    options.colors.length === 0 &&
    options.sizes.length === 0;
  const facets = preview ? { ...options, ...previewOptions } : options;
  const listing = useCatalog<Listing>(preview ? null : "products?" + params);
  const { data, error } = preview ? previewListing(query) : listing;
  return (
    <div className="mx-auto max-w-[1232px]">
      <ListingHeader
        options={facets}
        query={query}
        total={error ? 0 : data?.total}
      />
      <div className={listingLayout}>
        <aside aria-label="Bộ lọc sản phẩm" className="hidden laptop:block">
          <Filters options={facets} query={query} />
        </aside>
        <div className="min-w-0">
          <ListingToolbar options={facets} query={query} />
          {listing.preview && (
            <p className="mb-3 text-sm text-muted-foreground">
              Đang xem dữ liệu mẫu trên máy.
            </p>
          )}
          {error ? (
            <div className={emptyState} role="alert">
              {error}
              {!preview && (
                <Button
                  variant="outline"
                  size="form"
                  type="button"
                  onClick={listing.retry}
                >
                  Thử lại
                </Button>
              )}
              <Link className="hover:text-primary" href="/products">
                Bỏ lọc
              </Link>
            </div>
          ) : !data ? (
            <ProductGridSkeleton count={pageSize} />
          ) : !data.items.length ? (
            <div className={emptyState}>
              <Search size={32} />
              <h2 className={shopHeading}>Không tìm thấy sản phẩm</h2>
              <p className="text-muted-foreground">
                Hãy thử từ khóa khác hoặc bỏ bớt điều kiện lọc.
              </p>
              <Button asChild size="shop">
                <Link href="/products">Bỏ bộ lọc</Link>
              </Button>
            </div>
          ) : (
            <ProductGrid
              items={data.items}
              fee={options.shippingFeeVnd}
              preview={preview}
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
          {data && (
            <ListingPagination
              query={query}
              page={data.page}
              pages={Math.ceil(data.total / data.pageSize)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
