import { Button } from "@/components/ui/button";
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
      className={`flex flex-wrap items-center ${compact ? "gap-0" : "gap-1.5"}`}
    >
      {colors(item).map((c) => (
        <Button
          variant="plain"
          size="auto"
          className={`rounded-full border border-transparent ${compact ? "size-5 p-px aria-pressed:border-foreground tablet:mr-1 tablet:size-5.5 tablet:p-0.5" : "size-10 p-1 aria-pressed:border-primary"}`}
          key={c.id}
          type="button"
          title={c.name}
          aria-label={"Màu " + c.name}
          aria-pressed={color === c.code}
          onClick={() => choose(c.code)}
        >
          <span
            className="grid size-full place-items-center rounded-full border border-foreground/15 bg-(--swatch) text-[11px]"
            style={{ "--swatch": c.hex ?? "var(--muted)" } as CSSProperties}
          >
            {!c.hex && c.name.slice(0, 1)}
          </span>
        </Button>
      ))}
    </div>
  );
}
