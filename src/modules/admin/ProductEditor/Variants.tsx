import { Button } from "@/components/ui/button";
import { field, table } from "../styles";
import { codePrefix, codePattern, type Options, type Variant } from "./model";

export default function Variants({
  options,
  rows,
  change,
  productName,
}: {
  options: Options;
  rows: Variant[];
  change: (v: Variant[]) => void;
  productName: string;
}) {
  function patch(i: number, update: Partial<Variant>) {
    change(rows.map((r, j) => (i === j ? { ...r, ...update } : r)));
  }
  return (
    <div className="space-y-4">
      {!options.colors.length && (
        <p className="text-neutral-600">
          Chọn màu sản phẩm ở trên để tạo biến thể.
        </p>
      )}
      {options.colors.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-32 items-center gap-2 font-medium">
            <span
              className="size-5 rounded-full border border-black/15"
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
                className="min-w-14 aria-pressed:border-primary aria-pressed:bg-red-50 aria-pressed:text-primary disabled:opacity-100"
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
                        sku: [
                          codePrefix(productName).slice(0, 26),
                          c.code.slice(0, 32),
                          s.code,
                        ]
                          .filter(Boolean)
                          .join("-")
                          .toUpperCase(),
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
                {[
                  "Màu sắc",
                  "Kích cỡ",
                  "Mã SKU",
                  "Tồn kho",
                  "Đang bán",
                  "",
                ].map((h) => (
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
                    <td>
                      <input
                        className={field + " min-w-52 read-only:bg-neutral-50"}
                        aria-label={"Mã SKU " + color + " " + size}
                        required
                        pattern={codePattern}
                        readOnly={v.stock !== undefined}
                        value={v.sku}
                        onChange={(e) =>
                          patch(i, { sku: e.target.value.toUpperCase() })
                        }
                      />
                    </td>
                    <td>{v.stock ?? 0}</td>
                    <td>
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        aria-label={"Đang bán " + v.sku}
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
