import { Suspense } from "react";
import { Catalog } from "@/modules/app/Products/Catalog";
export default function Products() {
  return (
    <Suspense fallback={<p>Đang tải sản phẩm…</p>}>
      <Catalog />
    </Suspense>
  );
}
