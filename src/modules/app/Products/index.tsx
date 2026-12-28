import { ListingSkeleton } from "./ListingSkeleton";
import { Suspense } from "react";
import { Catalog } from "@/modules/app/Products/Catalog";
export default function Products() {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <Catalog />
    </Suspense>
  );
}
