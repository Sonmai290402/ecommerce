import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";
import { Suspense } from "react";
import { Catalog } from "@/modules/app/Products/Catalog";
export default function Products() {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <Catalog />
    </Suspense>
  );
}
