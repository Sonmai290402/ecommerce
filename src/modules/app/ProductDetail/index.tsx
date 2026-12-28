import { Suspense } from "react";
import { Catalog } from "@/modules/app/Products/Catalog";

async function Detail({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  return <Catalog key={slug} slug={slug} />;
}

export default function ProductDetail(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<p>Đang tải sản phẩm…</p>}>
      <Detail {...props} />
    </Suspense>
  );
}
