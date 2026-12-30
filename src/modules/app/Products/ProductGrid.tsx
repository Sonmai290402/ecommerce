import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import { X } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { productGrid } from "@/components/product/ProductSkeleton";
import type { Product } from "@/server/catalog";
import { ProductView } from "./ProductView";

export type GridProduct = Product & { isNew?: boolean };

type Props = {
  items: GridProduct[];
  fee: string;
  preview?: boolean;
  requestedColor?: (item: Product) => string | undefined;
};

export function ProductGrid({ items, fee, preview, requestedColor }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<{
    item: Product;
    color: string;
  } | null>(null);

  return (
    <>
      <div className={productGrid}>
        {items.map((item) => {
          const requested = requestedColor?.(item);
          return (
            <ProductCard
              key={item.id + ":" + (requested ?? "")}
              item={item}
              requested={requested}
              isNew={item.isNew}
              preview={preview}
              onQuickView={(color) => {
                setSelected({ item, color });
                dialog.current?.showModal();
              }}
            />
          );
        })}
      </div>
      <dialog
        className="fixed m-auto max-h-[90dvh] w-[min(520px,100%_-_24px)] overflow-auto overscroll-contain rounded-[14px] bg-background p-6 text-foreground backdrop:bg-overlay/50 laptop:w-[min(820px,100%_-_32px)] laptop:p-9"
        aria-label={
          selected ? "Chọn biến thể " + selected.item.name : "Chọn biến thể"
        }
        ref={dialog}
        onClose={() => setSelected(null)}
      >
        <Button
          variant="plain"
          size="icon"
          type="button"
          className="absolute top-1.5 right-2.5 inline-flex min-h-11 min-w-9 items-center justify-center bg-background hover:text-primary"
          aria-label="Đóng"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </Button>
        {selected && (
          <ProductView
            quick
            preview={preview}
            item={selected.item}
            requested={selected.color}
            fee={fee}
          />
        )}
      </dialog>
    </>
  );
}
