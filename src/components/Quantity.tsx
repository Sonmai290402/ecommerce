"use client";
import { Button } from "@/components/ui/button";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

export function Quantity({
  value,
  max,
  update,
  disabled = false,
  label = "",
  compact = false,
}: {
  value: number;
  max: number;
  update: (n: number) => void;
  disabled?: boolean;
  label?: string;
  compact?: boolean;
}) {
  const [text, setText] = useState(String(value));
  const control = compact
    ? "min-h-[38px] min-w-8"
    : "min-h-11 min-w-[34px] tablet:min-w-[38px]";
  function commit() {
    const n = Number(text);
    setText(String(value));
    if (Number.isInteger(n) && n > 0 && n !== value && (n <= max || n < value))
      update(n);
  }
  return (
    <div
      className={`inline-flex items-center rounded-lg border border-input bg-background ${compact ? "min-h-10" : "min-h-12"}`}
    >
      <Button
        variant="plain"
        size="auto"
        className={`grid place-items-center ${control}`}
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => update(value - 1)}
        aria-label={"Giảm số lượng " + label}
      >
        <Minus size={16} />
      </Button>
      <input
        className={`max-w-16 text-center text-[15px] font-semibold leading-[1.4] ${control} ${compact ? "w-8 tablet:w-[42px]" : "w-[42px]"}`}
        aria-label={"Số lượng " + label}
        inputMode="numeric"
        disabled={disabled}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
      <Button
        variant="plain"
        size="auto"
        className={`grid place-items-center ${control}`}
        type="button"
        disabled={disabled || value >= max}
        onClick={() => update(value + 1)}
        aria-label={"Tăng số lượng " + label}
      >
        <Plus size={16} />
      </Button>
    </div>
  );
}
