import type { Options, Product } from "./model";
import { field, table } from "../styles";
const measures = {
  length: "Chiều dài",
  chest: "Vòng ngực",
  waist: "Vòng eo",
  hips: "Vòng mông",
};
export function readGuide(data: FormData, sizes: Options["sizes"]) {
  const rows = sizes.flatMap((s) => {
    const values = Object.fromEntries(
      Object.keys(measures).flatMap((k) => {
        const v = data.get(s.id + k);
        return v ? [[k, Number(v)]] : [];
      }),
    );
    if (!Object.keys(values).length) return [];
    if (!values.length || !(values.chest || values.waist || values.hips))
      throw new Error(
        "Cỡ " + s.code + " cần chiều dài và ít nhất một số đo vòng.",
      );
    return [{ size: s.code, ...values }];
  });
  return rows.length ? { unit: "cm", basis: "garment", rows } : null;
}
export default function Guide({
  sizes,
  guide,
}: {
  sizes: Options["sizes"];
  guide: Product["sizeGuide"];
}) {
  const rows = (guide as { rows?: Record<string, string | number>[] } | null)
    ?.rows;
  return (
    <>
      <p className="mb-4 text-neutral-600">
        Số đo trên sản phẩm (cm). Mỗi cỡ đang bán cần chiều dài và ít nhất một
        số đo vòng.
      </p>
      {!sizes.length ? (
        <p>
          Chưa có dữ liệu kích cỡ. Vui lòng kiểm tra cấu hình cơ sở dữ liệu.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className={table}>
            <thead>
              <tr>
                <th>Kích cỡ</th>
                {Object.values(measures).map((m) => (
                  <th key={m}>{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sizes.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  {Object.entries(measures).map(([k, m]) => (
                    <td key={k}>
                      <input
                        className={field + " min-w-24"}
                        name={s.id + k}
                        aria-label={m + " " + s.code}
                        type="number"
                        step="any"
                        min="0.01"
                        max="999"
                        defaultValue={rows?.find((r) => r.size === s.code)?.[k]}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
