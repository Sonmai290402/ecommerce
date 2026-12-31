import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_STOCK } from "@/lib/inventory";
import { table } from "../styles";
import {
  changesStock,
  validQuantity,
  type Options,
  type Variant,
} from "./model";

export default function Variants({
  options,
  rows,
  change,
}: {
  options: Options;
  rows: Variant[];
  change: (v: Variant[]) => void;
}) {
  const total = rows.reduce((sum, v) => sum + Number(v.quantity), 0);
  const valid = rows.every(validQuantity);
  function patch(i: number, update: Partial<Variant>) {
    change(rows.map((r, j) => (i === j ? { ...r, ...update } : r)));
  }
  return (
    <div className="space-y-4">
      {!options.colors.length && (
        <p className="text-muted-foreground">
          Chọn màu sản phẩm ở trên để tạo biến thể.
        </p>
      )}
      {options.colors.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-32 items-center gap-2 font-medium">
            <span
              className="size-5 rounded-full border border-foreground/15"
              style={{ backgroundColor: c.hex ?? "transparent" }}
            />
            {c.name}
          </div>
          {options.sizes.map((s) => {
            const row = rows.find(
              (r) => r.colorId === c.id && r.sizeId === s.id,
            );
            return (
              <Button
                type="button"
                key={s.id}
                variant="outline"
                className="min-w-14 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary disabled:opacity-100"
                aria-label={c.name + " " + s.code}
                aria-pressed={!!row}
                disabled={row?.initialStock !== undefined}
                onClick={() => {
                  if (row) change(rows.filter((r) => r !== row));
                  else
                    change([
                      ...rows,
                      {
                        colorId: c.id,
                        sizeId: s.id,
                        isActive: true,
                        quantity: "0",
                      },
                    ]);
                }}
              >
                {s.code}
              </Button>
            );
          })}
        </div>
      ))}
      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Nhập số lượng hiện có cho từng màu và kích cỡ.
            </p>
            <p className="font-semibold tabular-nums" aria-live="polite">
              Tổng tồn kho · {valid ? total.toLocaleString("vi-VN") : "—"}
            </p>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table
              className={
                table + " max-tablet:[&_td]:px-2 max-tablet:[&_th]:px-2"
              }
            >
              <thead>
                <tr>
                  {["Màu sắc", "Kích cỡ", "Tồn kho", "Đang bán", ""].map(
                    (h) => (
                      <th key={h}>{h}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((v, i) => {
                  const color = options.colors.find(
                      (c) => c.id === v.colorId,
                    )?.name,
                    size =
                      options.sizes.find((s) => s.id === v.sizeId)?.name ??
                      "Cỡ cũ";
                  return (
                    <tr key={v.colorId + v.sizeId}>
                      <td>{color}</td>
                      <td>{size}</td>
                      <td>
                        <Input
                          aria-label={"Tồn kho " + color + " " + size}
                          className="h-10 w-24 bg-background tabular-nums tablet:w-32"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={MAX_STOCK}
                          step={1}
                          required
                          value={v.quantity}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            patch(i, { quantity: e.target.value })
                          }
                        />
                        {changesStock(v) && (
                          <span className="mt-1 block text-xs text-muted-foreground">
                            Trước khi sửa · {v.initialStock?.quantity}
                          </span>
                        )}
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          aria-label={"Đang bán " + color + " " + size}
                          checked={v.isActive}
                          onChange={(e) =>
                            patch(i, { isActive: e.target.checked })
                          }
                        />
                      </td>
                      <td>
                        {v.initialStock === undefined && (
                          <Button
                            type="button"
                            variant="link"
                            onClick={() => change(rows.filter((r) => r !== v))}
                          >
                            Xóa
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.some(changesStock) && (
            <label className="grid gap-2 font-medium">
              Lý do điều chỉnh tồn kho *
              <Input
                name="stockReason"
                className="h-11 font-normal"
                required
                maxLength={500}
                placeholder="Ví dụ: Kiểm đếm thực tế tại kho"
              />
            </label>
          )}
        </>
      )}
    </div>
  );
}
