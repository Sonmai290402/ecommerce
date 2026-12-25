"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Search,
  X,
} from "lucide-react";
import type { CatalogService, Product } from "@/server/catalog";
import { ProductCard, ProductView } from "./shop/product";

type Options = Awaited<ReturnType<CatalogService["options"]>> & {
  shippingFeeVnd: string;
};
type Listing = Awaited<ReturnType<CatalogService["list"]>>;
function useCatalog<T>(url: string) {
  const [state, set] = useState<{
    url: string;
    data?: T;
    preview?: boolean;
    error?: string;
  }>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function request() {
      try {
        const response = await fetch("/api/v1/" + url, {
          signal,
          cache: "no-store",
        });
        const data = await response.json();
        if (signal.aborted) return;
        if (!response.ok) {
          set({ url, error: data.message ?? "Không thể tải sản phẩm." });
          return;
        }
        set({
          url,
          data,
          preview: response.headers.get("X-Catalog-Source") === "preview",
        });
      } catch {
        if (!signal.aborted)
          set({ url, error: "Chưa thể tải dữ liệu. Hãy kiểm tra kết nối." });
      }
    }
    void request();
    return () => controller.abort();
  }, [url, retry]);
  return {
    ...(state?.url === url ? state : {}),
    retry: () => setRetry((v) => v + 1),
  };
}
function href(query: URLSearchParams, changes: Record<string, string>) {
  const next = new URLSearchParams(query);
  next.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return "/products" + (next.size ? "?" + next : "");
}
function Filters({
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
        className="filter-button"
        aria-expanded={visible}
        onClick={() => setVisible(!visible)}
      >
        <SlidersHorizontal size={18} />
        Bộ lọc {active.length || ""}
      </button>
      <form
        action="/products"
        className={"filters" + (visible ? " expanded" : "")}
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
        <label>
          Tìm theo tên
          <input
            name="q"
            placeholder="Tên sản phẩm"
            maxLength={120}
            defaultValue={v("q")}
          />
        </label>
        <label>
          Danh mục
          <select name="category" defaultValue={v("category")}>
            <option value="">Tất cả danh mục</option>
            {options.categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Màu sắc
          <select name="color" defaultValue={v("color").toUpperCase()}>
            <option value="">Tất cả màu</option>
            {options.colors.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Kích cỡ
          <select name="size" defaultValue={v("size").toUpperCase()}>
            <option value="">Tất cả cỡ</option>
            {options.sizes.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Giá từ (đ)
          <input
            inputMode="numeric"
            name="minPrice"
            placeholder="0"
            defaultValue={v("minPrice")}
          />
        </label>
        <label>
          Giá đến (đ)
          <input
            inputMode="numeric"
            name="maxPrice"
            placeholder="Tối đa"
            defaultValue={v("maxPrice")}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            value="true"
            name="inStock"
            defaultChecked={v("inStock") === "true"}
          />
          Còn hàng
        </label>
        <button className="primary">Áp dụng</button>
      </form>
      {active.length > 0 && (
        <div className="applied">
          {active.map((k) => (
            <Link key={k} href={href(query, { [k]: "" })}>
              {name(k)} <X size={14} aria-label="Bỏ lọc" />
            </Link>
          ))}
          <Link href="/products">Bỏ tất cả</Link>
        </div>
      )}
    </>
  );
}
function Grid({ home, options }: { home: boolean; options: Options }) {
  const router = useRouter();
  const query = new URLSearchParams(useSearchParams().toString());
  const params = home ? new URLSearchParams() : new URLSearchParams(query);
  params.set("pageSize", home ? "4" : "12");
  const { data, error, retry, preview } = useCatalog<Listing>(
    "products?" + params,
  );
  const category = options.categories.find(
    (c) => c.slug === query.get("category"),
  );
  const sort = query.get("sort") ?? "newest";
  return (
    <>
      {home ? (
        <>
          <div className="category-strip">
            <b>Khám phá danh mục</b>
            {options.categories.map((c) => (
              <Link key={c.slug} href={"/products?category=" + c.slug}>
                {c.name} <ArrowRight size={16} />
              </Link>
            ))}
            <Link href="/products?inStock=true">
              Còn hàng <ArrowRight size={16} />
            </Link>
          </div>
          <div className="section-title">
            <h2>Sản phẩm mới</h2>
            <Link href="/products">
              Xem tất cả <ArrowRight size={18} />
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="crumb">
            <Link href="/">Trang chủ</Link> / Sản phẩm
          </div>
          <div className="section-title results-title">
            <h1>
              {category?.name ?? "Tất cả sản phẩm"}{" "}
              {data && <small>({data.total})</small>}
            </h1>
            <select
              aria-label="Sắp xếp sản phẩm"
              value={sort}
              onChange={(e) =>
                router.push(href(query, { sort: e.target.value }))
              }
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="price_desc">Giá cao đến thấp</option>
            </select>
          </div>
          <Filters options={options} query={query} />
        </>
      )}
      {preview && <small>Đang xem dữ liệu mẫu trên máy.</small>}
      {error ? (
        <div className="empty" role="alert">
          {error}
          <button onClick={retry}>Thử lại</button>
          <Link href="/products">Bỏ lọc</Link>
        </div>
      ) : !data ? (
        <p role="status">Đang tải sản phẩm…</p>
      ) : data.items.length === 0 ? (
        <div className="empty">
          <Search size={32} />
          <h2>{home ? "Chưa có sản phẩm" : "Không tìm thấy sản phẩm"}</h2>
          {!home && (
            <Link className="primary" href="/products">
              Bỏ bộ lọc
            </Link>
          )}
        </div>
      ) : (
        <div
          className={
            "product-grid" + (home && data.items.length === 2 ? " pair" : "")
          }
        >
          {data.items.map((item) => (
            <ProductCard
              item={item}
              key={item.id}
              fee={options.shippingFeeVnd}
              requested={
                query.get("color")?.toUpperCase() ||
                item.variants.find(
                  (v) =>
                    (!query.get("size") ||
                      v.size.code === query.get("size")?.toUpperCase()) &&
                    (query.get("inStock") !== "true" || v.availableQty > 0),
                )?.color.code
              }
            />
          ))}
        </div>
      )}
      {!home && data && data.total > data.pageSize && (
        <div className="paging">
          {data.page > 1 && (
            <Link href={href(query, { page: String(data.page - 1) })}>
              <ChevronLeft />
              Trang trước
            </Link>
          )}
          <span>
            Trang {data.page} / {Math.ceil(data.total / data.pageSize)}
          </span>
          {data.page * data.pageSize < data.total && (
            <Link href={href(query, { page: String(data.page + 1) })}>
              Trang sau
              <ChevronRight />
            </Link>
          )}
        </div>
      )}
    </>
  );
}
function Detail({ slug, fee }: { slug: string; fee: string }) {
  const query = useSearchParams();
  const { data, error, retry } = useCatalog<Product>(
    "products/" + encodeURIComponent(slug),
  );
  return (
    <>
      <div className="crumb">
        <Link href="/">Trang chủ</Link> / <Link href="/products">Sản phẩm</Link>
        {data && <> / {data.name}</>}
      </div>
      {error ? (
        <div role="alert">
          {error} <button onClick={retry}>Thử lại</button>
        </div>
      ) : data ? (
        <ProductView
          key={query.toString()}
          item={data}
          requested={query.get("color")?.toUpperCase()}
          variantId={query.get("variant") ?? undefined}
          fee={fee}
        />
      ) : (
        <p role="status">Đang tải sản phẩm…</p>
      )}
    </>
  );
}
export function Catalog({
  slug,
  home = false,
}: {
  slug?: string;
  home?: boolean;
}) {
  const { data, error, retry } = useCatalog<Options>("catalog-options");
  if (error)
    return (
      <div role="alert">
        {error} <button onClick={retry}>Thử lại</button>
      </div>
    );
  if (!data) return <p role="status">Đang tải danh mục…</p>;
  if (home) return <Grid home options={data} />;
  return (
    <div className="shop">
      {slug ? (
        <Detail slug={slug} fee={data.shippingFeeVnd} />
      ) : (
        <Grid home={false} options={data} />
      )}
    </div>
  );
}
