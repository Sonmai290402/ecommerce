import { toast } from "sonner";
import { useEffect, useState } from "react";
import type { CatalogService } from "@/server/catalog";

export type Options = Awaited<ReturnType<CatalogService["options"]>> & {
  shippingFeeVnd: string;
};
export type Listing = Awaited<ReturnType<CatalogService["list"]>>;

export function useCatalog<T>(url: string | null) {
  const [state, set] = useState<{
    url: string;
    data?: T;
    preview?: boolean;
    error?: string;
  }>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (url === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function request(url: string) {
      try {
        const response = await fetch("/api/v1/" + url, {
          signal,
          cache: "no-store",
        });
        const data = await response.json();
        if (signal.aborted) return;
        if (!response.ok) {
          {
            const error = data.message ?? "Không thể tải sản phẩm.";
            toast.error(error, { id: "catalog-error" });
            set({ url, error });
          }
          return;
        }
        set({
          url,
          data,
          preview: response.headers.get("X-Catalog-Source") === "preview",
        });
      } catch {
        if (!signal.aborted) {
          const error = "Chưa thể tải dữ liệu. Hãy kiểm tra kết nối.";
          toast.error(error, { id: "catalog-error" });
          set({ url, error });
        }
      }
    }
    void request(url);
    return () => controller.abort();
  }, [url, retry]);
  return {
    ...(state?.url === url ? state : {}),
    retry: () => setRetry((v) => v + 1),
  };
}
