import { Banner } from "@/components/layout/Banner";
import { Catalog } from "@/modules/app/Products/Catalog";
import { Suspense } from "react";
import { storefront } from "../storefront";

export default function Home() {
  return (
    <div className={`${storefront} -mt-5 tablet:-mt-8`}>
      <Banner />
      <Suspense fallback={<p>Đang tải sản phẩm…</p>}>
        <Catalog home />
      </Suspense>
    </div>
  );
}
