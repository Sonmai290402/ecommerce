import { Button } from "@/components/ui/button";
import { table } from "../styles";
import { type Options, type Variant } from "./model";

export default function Variants({
  options,
  rows,
  change,
}: {
  options: Options;
  rows: Variant[];
  change: (v: Variant[]) => void;
}) {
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
                disabled={row?.stock !== undefined}
                onClick={() => {
                  if (row) change(rows.filter((r) => r !== row));
                  else
                    change([
                      ...rows,
                      {
                        colorId: c.id,
                        sizeId: s.id,
                        isActive: true,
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
        <div className="overflow-x-auto">
          <table className={table}>
            <thead>
              <tr>
                {["Màu sắc", "Kích cỡ", "Tồn kho", "Đang bán", ""].map((h) => (
                  <th key={h}>{h}</th>
                ))}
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
                    <td>{v.stock ?? 0}</td>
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
                      {v.stock === undefined && (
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
      )}
    </div>
  );
}
