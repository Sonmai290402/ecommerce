import Link from "next/link";
import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { activeFilters, applyChanges, href, updated } from "./catalogQuery";
import { MobileFilters } from "./Filters";
import { ProductBreadcrumb } from "./ProductBreadcrumb";
import type { Options } from "./useCatalog";

type Props = { options: Options; query: URLSearchParams };

export function ListingHeader({
  options,
  query,
  total,
}: Props & { total?: number }) {
  const selected = query.get("category");
  const parent = query.get("parent");
  const categories = options.categories.filter(
    (c) => !parent || c.parent === parent,
  );
  const category = categories.find((c) => c.slug === selected);
  const title =
    category?.name ??
    options.collections.find((c) => c.slug === query.get("collection"))?.name ??
    parent;
  return (
    <>
      <ProductBreadcrumb category={title ?? undefined} />
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 laptop:mb-5">
        <h1 className="text-2xl leading-tight font-bold tracking-tight laptop:text-[32px]">
          {title ?? "Tất cả sản phẩm"}
        </h1>
        <div
          aria-live="polite"
          className="text-xs text-neutral-600 laptop:text-sm"
        >
          {total === undefined ? (
            <Skeleton className="h-4 w-20" />
          ) : (
            total + " sản phẩm"
          )}
        </div>
      </div>
      <nav
        aria-label="Chọn nhanh danh mục"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-4 max-laptop:[scrollbar-width:none] laptop:mx-0 laptop:flex-wrap laptop:border-b laptop:border-line laptop:px-0 laptop:pb-6"
      >
        {[{ name: "Tất cả", slug: "", parent: "" }, ...categories].map(
          ({ slug, name, parent: group }) => (
            <Button
              asChild
              key={group + slug}
              size="auto"
              variant="plain"
              className="min-h-10 rounded-lg bg-surface px-3 text-[13px] hover:text-primary aria-[current=page]:bg-primary aria-[current=page]:text-white laptop:min-h-11 laptop:px-4 laptop:text-sm"
            >
              <Link
                scroll={false}
                href={href(
                  updated(query, {
                    category: slug,
                    parent: group || parent || "",
                  }),
                )}
                aria-current={(selected ?? "") === slug ? "page" : undefined}
              >
                {!parent && group ? group + " / " + name : name}
              </Link>
            </Button>
          ),
        )}
      </nav>
    </>
  );
}

export function ListingToolbar({ options, query }: Props) {
  const chips = activeFilters(query, options);
  const clear = updated(new URLSearchParams(), {
    sort: query.get("sort") ?? "",
  });
  return (
    <div className="mb-4 grid grid-cols-2 items-center gap-x-3 gap-y-4 laptop:mb-6 laptop:flex laptop:min-h-11">
      <div className="contents laptop:hidden">
        <MobileFilters options={options} query={query} count={chips.length} />
      </div>
      {chips.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 max-laptop:order-last max-laptop:col-span-full">
          {chips.map(({ key, label }) => (
            <Button
              asChild
              key={key}
              variant="plain"
              size="auto"
              className="max-w-full gap-2 rounded bg-surface px-3 py-1.5 text-[13px] font-normal hover:text-primary"
            >
              <Link
                aria-label={"Bỏ lọc " + label}
                scroll={false}
                href={href(updated(query, { [key]: "" }))}
              >
                <span className="truncate">{label}</span>
                <X className="size-3.5 text-neutral-500" />
              </Link>
            </Button>
          ))}
          <Button
            asChild
            variant="plain"
            size="auto"
            className="px-2 py-1.5 text-[13px] font-normal text-primary hover:underline"
          >
            <Link scroll={false} href={href(clear)}>
              Xóa tất cả bộ lọc
            </Link>
          </Button>
        </div>
      )}
      <label className="flex min-w-0 shrink-0 items-center gap-2 text-sm laptop:ml-auto">
        <span className="hidden text-neutral-600 laptop:block">Sắp xếp:</span>
        <span className="relative w-full laptop:w-36">
          <select
            className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-line bg-white pr-8 pl-3 font-medium"
            aria-label="Sắp xếp sản phẩm"
            value={query.get("sort") || "newest"}
            onChange={(e) => applyChanges({ sort: e.target.value })}
          >
            <option value="newest">Mới nhất</option>
            <option value="price_asc">Giá tăng dần</option>
            <option value="price_desc">Giá giảm dần</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-3.5 right-3 size-4 text-neutral-600"
            aria-hidden="true"
          />
        </span>
      </label>
    </div>
  );
}
