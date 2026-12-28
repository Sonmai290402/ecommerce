import { useRef, useState } from "react";
import { X } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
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
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 tablet:grid-cols-3 tablet:gap-x-6 tablet:gap-y-8 desktop:grid-cols-4">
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
        className="fixed m-auto max-h-[90dvh] w-[min(520px,100%_-_24px)] overflow-auto overscroll-contain rounded-[14px] bg-white p-6 text-neutral-900 backdrop:bg-[#14141480] laptop:w-[min(820px,100%_-_32px)] laptop:p-9"
        aria-label={
          selected ? "Chọn biến thể " + selected.item.name : "Chọn biến thể"
        }
        ref={dialog}
        onClose={() => setSelected(null)}
      >
        <button
          type="button"
          className="absolute top-1.5 right-2.5 inline-flex min-h-11 min-w-9 items-center justify-center bg-white hover:text-primary"
          aria-label="Đóng"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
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
