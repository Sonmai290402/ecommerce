import { Button } from "@/components/ui/button";
import { useState } from "react";
import Link from "next/link";
import { ProductGrid } from "../Products/ProductGrid";
import type { HomeProduct } from "../preview";

export function Recommendations({
  products,
  fee,
  preview,
  total,
}: {
  products: HomeProduct[];
  fee: string;
  preview: boolean;
  total: number;
}) {
  const [count, setCount] = useState(4);
  const more =
    "mx-auto mt-6 flex min-h-11 w-full items-center justify-center rounded-lg border border-primary px-8 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground tablet:mt-8 tablet:w-fit tablet:text-[15px]";
  if (!products.length) return null;
  return (
    <section
      id="goi-y-hom-nay"
      aria-labelledby="tieu-de-goi-y"
      className="scroll-mt-5"
    >
      <h2
        id="tieu-de-goi-y"
        className="mb-4 text-2xl font-bold tracking-tight tablet:mb-8 tablet:text-[28px] tablet:leading-9"
      >
        Gợi ý hôm nay
      </h2>
      <ProductGrid
        items={products.slice(0, count)}
        preview={preview}
        fee={fee}
      />
      {count < products.length ? (
        <Button
          variant="outline"
          size="auto"
          type="button"
          className={more}
          onClick={() => setCount((n) => n + 4)}
        >
          Xem thêm sản phẩm
        </Button>
      ) : (
        total > products.length && (
          <Button asChild variant="outline" size="auto" className={more}>
            <Link href="/products">Xem tất cả sản phẩm</Link>
          </Button>
        )
      )}
    </section>
  );
}
