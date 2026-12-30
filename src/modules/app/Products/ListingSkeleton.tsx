import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";
import { pageSize } from "./catalogQuery";

export const listingLayout =
  "mt-0 laptop:mt-8 laptop:grid laptop:grid-cols-[240px_minmax(0,1fr)] laptop:gap-8";

export function ListingSkeleton() {
  return (
    <div className="mx-auto max-w-[1232px]" aria-busy="true">
      <Skeleton className="mb-4 h-5 w-40" />
      <Skeleton className="mb-5 h-10 w-64" />
      <div className="flex gap-2 overflow-hidden pb-4 laptop:border-b laptop:border-border laptop:pb-6">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-28 shrink-0" />
        ))}
      </div>
      <div className={listingLayout}>
        <div className="hidden space-y-6 laptop:block">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-36" />
          ))}
        </div>
        <div>
          <Skeleton className="mb-4 ml-auto h-11 w-full laptop:mb-6 laptop:w-52" />
          <ProductGridSkeleton count={pageSize} />
        </div>
      </div>
    </div>
  );
}
