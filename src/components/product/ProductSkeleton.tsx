import { Skeleton } from "@/components/ui/skeleton";

export const productGrid =
  "grid grid-cols-2 gap-x-3 gap-y-6 tablet:grid-cols-3 tablet:gap-x-6 tablet:gap-y-8 desktop:grid-cols-4";

export function ProductGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={productGrid} aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-4/5" />
          <Skeleton className="mt-3 h-4 w-16" />
          <Skeleton className="mt-4 h-5 w-5/6" />
          <Skeleton className="mt-2 h-5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="grid gap-6 laptop:grid-cols-2" aria-busy="true">
      <Skeleton className="aspect-4/5" />
      <div className="space-y-5">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-12" />
      </div>
    </div>
  );
}
