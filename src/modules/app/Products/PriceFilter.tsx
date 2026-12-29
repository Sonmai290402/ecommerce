import { toast } from "sonner";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { price } from "@/lib/format";
import type { Changes } from "./catalogQuery";

export function invalidRange(min: string, max: string) {
  return Boolean(min && max && Number(min) > Number(max));
}

export function PriceFilter({
  min,
  max,
  change,
  draft,
}: {
  min: string;
  max: string;
  change: (changes: Changes) => void;
  draft: boolean;
}) {
  const [pending, setPending] = useState<{
    minPrice: string;
    maxPrice: string;
  } | null>(null);
  const [editing, setEditing] = useState("");
  const values = pending ?? { minPrice: min, maxPrice: max };
  const { minPrice, maxPrice } = values;
  const invalid = invalidRange(minPrice, maxPrice);
  const limit = Math.max(
    1_000_000,
    Math.ceil(Math.max(Number(max), Number(min)) / 10000) * 10000,
  );
  const update = (changes: Partial<typeof values>) => {
    if (draft) change(changes);
    else setPending({ ...values, ...changes });
  };
  function commit() {
    if (invalid) {
      toast.error("Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.", {
        id: "price-range",
      });
      return;
    }
    if (!pending) return;
    change(pending);
    setPending(null);
  }

  return (
    <>
      <input
        type="range"
        aria-label="Giá tối đa"
        aria-valuetext={maxPrice ? price(maxPrice) : "Không giới hạn"}
        className="mb-2 block h-6 w-full cursor-pointer accent-primary"
        min={0}
        max={limit}
        step={10000}
        value={maxPrice || limit}
        onChange={(e) => {
          const n = Number(e.target.value);
          update({ maxPrice: n >= limit ? "" : String(n) });
        }}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <div className="grid grid-cols-2 gap-2">
        {(["minPrice", "maxPrice"] as const).map((key) => (
          <label
            key={key}
            className="grid min-w-0 gap-1 text-[13px] text-neutral-600"
          >
            {key === "minPrice" ? "Từ" : "Đến"}
            <Input
              aria-label={key === "minPrice" ? "Giá từ (đ)" : "Giá đến (đ)"}
              aria-invalid={invalid}
              inputMode="numeric"
              name={key}
              placeholder={key === "minPrice" ? "0 đ" : "Tối đa"}
              value={
                editing === key || !values[key]
                  ? values[key]
                  : price(values[key])
              }
              onFocus={() => setEditing(key)}
              onChange={(e) =>
                update({
                  [key]: e.target.value.replace(/\D/g, "").slice(0, 15),
                })
              }
              onBlur={() => {
                setEditing("");
                commit();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape" && !draft) setPending(null);
              }}
              className="h-10 rounded border-line bg-white px-2 text-sm text-neutral-900 shadow-none laptop:h-9 laptop:text-[13px] dark:bg-white"
            />
          </label>
        ))}
      </div>
    </>
  );
}
