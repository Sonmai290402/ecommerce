import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { Options } from "./useCatalog";

export function href(query: URLSearchParams, changes: Record<string, string>) {
  const next = new URLSearchParams(query);
  next.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return "/products" + (next.size ? "?" + next : "");
}

const filterControl =
  "block min-h-11 w-full min-w-0 rounded-[7px] border border-[#dedede] bg-white p-[9px] text-[16px] leading-[1.4] font-normal tablet:text-[13px]";

export function Filters({
  query,
  options,
}: {
  query: URLSearchParams;
  options: Options;
}) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const v = (k: string) => query.get(k) ?? "";
  const labels: Record<string, string> = {
    q: "Từ khóa",
    category: "Danh mục",
    color: "Màu",
    size: "Cỡ",
    minPrice: "Từ",
    maxPrice: "Đến",
    inStock: "Còn hàng",
  };
  function name(k: string) {
    const raw = v(k);
    if (k === "category")
      return options.categories.find((c) => c.slug === raw)?.name ?? raw;
    if (k === "color")
      return (
        options.colors.find((c) => c.code === raw.toUpperCase())?.name ?? raw
      );
    if (k === "size")
      return (
        "Cỡ " +
        (options.sizes.find((s) => s.code === raw.toUpperCase())?.name ?? raw)
      );
    if (k === "inStock") return raw === "true" ? "Còn hàng" : "Mọi tình trạng";
    if (k === "q") return "“" + raw + "”";
    return labels[k] + " " + raw + " đ";
  }
  const active = Object.keys(labels).filter((k) => v(k));
  return (
    <>
      <button
        type="button"
        className="mb-4 flex min-h-11 items-center gap-2 rounded-lg border border-[#ccc] px-4 py-2.5 text-[14px] tablet:hidden"
        aria-expanded={visible}
        onClick={() => setVisible(!visible)}
      >
        <SlidersHorizontal size={18} />
        Bộ lọc {active.length || ""}
      </button>
      <form
        action="/products"
        className={`mb-6 grid-cols-2 items-end gap-3 rounded-[10px] bg-surface p-3 tablet:grid tablet:grid-cols-4 tablet:p-5 desktop:grid-cols-[1.3fr_1.2fr_1fr_1fr_1fr_1fr_auto_auto] ${visible ? "grid" : "hidden"}`}
        key={query.toString()}
        onSubmit={(e) => {
          e.preventDefault();
          const params = new URLSearchParams();
          for (const [key, value] of new FormData(e.currentTarget))
            if (String(value).trim()) params.set(key, String(value).trim());
          router.push(href(params, {}));
          setVisible(false);
        }}
      >
        {v("sort") && <input type="hidden" name="sort" value={v("sort")} />}
        <label className="grid min-w-0 gap-1.5 text-[13px] font-semibold">
          Tìm theo tên
          <input
            className={filterControl}
            name="q"
            placeholder="Tên sản phẩm"
            maxLength={120}
            defaultValue={v("q")}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-[13px] font-semibold">
          Danh mục
          <select
            className={filterControl}
            name="category"
            defaultValue={v("category")}
          >
            <option value="">Tất cả danh mục</option>
            {options.categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-[13px] font-semibold">
          Màu sắc
          <select
            className={filterControl}
            name="color"
            defaultValue={v("color").toUpperCase()}
          >
            <option value="">Tất cả màu</option>
            {options.colors.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-[13px] font-semibold">
          Kích cỡ
          <select
            className={filterControl}
            name="size"
            defaultValue={v("size").toUpperCase()}
          >
            <option value="">Tất cả cỡ</option>
            {options.sizes.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-[13px] font-semibold">
          Giá từ (đ)
          <input
            className={filterControl}
            inputMode="numeric"
            name="minPrice"
            placeholder="0"
            defaultValue={v("minPrice")}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-[13px] font-semibold">
          Giá đến (đ)
          <input
            className={filterControl}
            inputMode="numeric"
            name="maxPrice"
            placeholder="Tối đa"
            defaultValue={v("maxPrice")}
          />
        </label>
        <label className="flex min-h-11 min-w-0 items-center gap-1.5 text-[13px] font-semibold">
          <input
            className="size-4.5 text-[16px] leading-[1.4] font-normal accent-primary tablet:text-[13px]"
            type="checkbox"
            value="true"
            name="inStock"
            defaultChecked={v("inStock") === "true"}
          />
          Còn hàng
        </label>
        <button className="inline-flex min-h-11 items-center justify-center justify-self-start rounded-lg border border-primary bg-primary px-3.5 py-2.5 text-[14px] font-semibold text-white hover:bg-primary-dark tablet:px-4 tablet:text-[15px]">
          Áp dụng
        </button>
      </form>
      {active.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {active.map((k) => (
            <Link
              className="flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5 text-[13px] font-medium hover:bg-[#faeeef] hover:text-primary"
              key={k}
              href={href(query, { [k]: "" })}
            >
              {name(k)} <X size={14} aria-label="Bỏ lọc" />
            </Link>
          ))}
          <Link
            className="flex items-center rounded-lg bg-white px-3 py-1.5 text-[13px] font-medium text-primary"
            href="/products"
          >
            Bỏ tất cả
          </Link>
        </div>
      )}
    </>
  );
}
