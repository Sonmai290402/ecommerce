import { useState } from "react";
import { field } from "../styles";
import { parseHex } from "@/lib/color";
export default function ColorInput() {
  const [raw, setRaw] = useState("#A6192E");
  const hex = parseHex(raw);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <label className="grid gap-1">
          Bảng màu
          <input
            aria-label="Chọn trên bảng màu"
            type="color"
            value={hex ?? "#000000"}
            className="h-11 w-full cursor-pointer rounded-lg border border-border bg-background p-1"
            onChange={(e) => setRaw(e.target.value.toUpperCase())}
          />
        </label>
        <label className="grid gap-1">
          Mã HEX
          <input
            name="hex"
            className={field + " font-mono"}
            value={raw}
            placeholder="#FFFFFF"
            autoComplete="off"
            aria-invalid={!hex}
            onChange={(e) => setRaw(e.target.value.trim())}
            onBlur={() => {
              if (hex) setRaw(hex);
            }}
          />
        </label>
      </div>
      {hex ? (
        <div className="flex items-center gap-3 rounded-lg border border-border p-2">
          <span
            className="h-14 w-24 rounded-md border border-foreground/10"
            style={{ backgroundColor: hex }}
          />
          <div>
            Xem trước<p className="font-mono text-muted-foreground">{hex}</p>
          </div>
        </div>
      ) : (
        <p className="text-primary">
          Nhập 3 hoặc 6 ký tự HEX, ví dụ #FFF hoặc #FFFFFF.
        </p>
      )}
    </div>
  );
}
