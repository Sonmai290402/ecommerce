import type { Product } from "@/server/catalog";
import type { CSSProperties } from "react";

function colors(p: Product) {
  return Array.from(
    new Map(p.variants.map((v) => [v.color.code, v.color])).values(),
  );
}

export function Swatches({
  item,
  color,
  choose,
  compact = false,
}: {
  item: Product;
  color: string;
  compact?: boolean;
  choose: (value: string) => void;
}) {
  return (
    <div
      className={`flex flex-wrap items-center ${compact ? "gap-0.5" : "gap-1.5"}`}
    >
      {colors(item).map((c) => (
        <button
          className={`grid place-items-center rounded-full border border-transparent aria-pressed:border-primary ${compact ? "size-6.5 p-[3px]" : "size-10 p-1"}`}
          key={c.id}
          type="button"
          title={c.name}
          aria-label={c.name}
          aria-pressed={color === c.code}
          onClick={() => choose(c.code)}
        >
          <span
            className="grid size-full place-items-center rounded-full border border-[#0002] bg-(--swatch) text-[11px]"
            style={{ "--swatch": c.hex ?? "#eee" } as CSSProperties}
          >
            {!c.hex && c.name.slice(0, 1)}
          </span>
        </button>
      ))}
    </div>
  );
}
