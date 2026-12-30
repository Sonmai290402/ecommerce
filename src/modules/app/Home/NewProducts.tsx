import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { ProductGrid } from "../Products/ProductGrid";
import type { HomeCategory } from "./Categories";
import type { HomeProduct, Audience } from "../preview";

export type Selection = "Tất cả" | "Xem tất cả" | Audience | HomeCategory;

type Props = {
  products: HomeProduct[];
  fee: string;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  preview: boolean;
};

export function NewProducts({
  products,
  fee,
  preview,
  selection,
  onSelect,
}: Props) {
  const category = typeof selection === "object" ? selection : null;
  const expanded = selection === "Xem tất cả";
  const filtered = category
    ? products.filter((item) => item.category.slug === category.slug)
    : selection === "Tất cả" || expanded
      ? products
      : products.filter((item) => item.audience === selection);
  const allLink =
    "inline-flex min-h-11 items-center gap-1.5 text-sm font-medium hover:text-primary tablet:text-[15px]";
  const allText = (
    <>
      {expanded ? "Thu gọn" : "Xem tất cả"}{" "}
      <ArrowRight
        size={18}
        className={expanded ? "-rotate-90" : ""}
        aria-hidden="true"
      />
    </>
  );

  return (
    <section
      id="san-pham-moi"
      aria-labelledby="tieu-de-moi"
      className="scroll-mt-5"
    >
      <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border tablet:mb-8 laptop:gap-x-12 laptop:pb-3">
        <h2
          id="tieu-de-moi"
          className="text-2xl font-bold tracking-tight max-[360px]:text-xl tablet:text-[28px] tablet:leading-9"
        >
          Sản phẩm mới
        </h2>
        {!preview && (
          <div className="flex gap-4">
            {["NAM", "NỮ"].map((p) => (
              <Link
                key={p}
                className="font-medium hover:text-primary"
                href={"/products?parent=" + encodeURIComponent(p)}
              >
                {p}
              </Link>
            ))}
          </div>
        )}
        {preview && (
          <div
            role="group"
            aria-label="Lọc sản phẩm mới"
            className="order-last flex basis-full gap-1 laptop:order-none laptop:basis-auto"
          >
            {(["Tất cả", "Nam", "Nữ"] as const).map((tab) => (
              <Button
                variant="plain"
                size="auto"
                type="button"
                key={tab}
                aria-pressed={
                  selection === tab || (expanded && tab === "Tất cả")
                }
                onClick={() => onSelect(tab)}
                className="min-h-12 rounded-none border-b-2 border-transparent px-3 text-sm font-medium hover:text-primary aria-pressed:border-primary aria-pressed:text-primary tablet:px-4 tablet:text-[15px]"
              >
                {tab}
              </Button>
            ))}
          </div>
        )}
        <div className="ml-auto">
          {preview ? (
            <Button
              variant="plain"
              size="auto"
              type="button"
              className={allLink}
              aria-expanded={expanded}
              onClick={() => onSelect(expanded ? "Tất cả" : "Xem tất cả")}
            >
              {allText}
            </Button>
          ) : (
            <Button asChild variant="plain" size="auto" className={allLink}>
              <Link href="/products?sort=newest">{allText}</Link>
            </Button>
          )}
        </div>
      </div>
      {category && (
        <Button
          variant="plain"
          size="auto"
          type="button"
          className="mb-4 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm hover:text-primary"
          onClick={() => onSelect("Tất cả")}
          aria-label={"Bỏ lọc " + category.name}
        >
          {category.name} <X size={15} />
        </Button>
      )}
      <ProductGrid
        items={expanded ? filtered : filtered.slice(0, 8)}
        preview={preview}
        fee={fee}
      />
    </section>
  );
}
