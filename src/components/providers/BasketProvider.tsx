"use client";
import { toast } from "sonner";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import type { CartInput, CartView } from "@/server/cart";
import { previousGuestCart } from "@/legacy-brand";

const key = "yolo:guest:v1";
const changed = "yolo:session";
type LocalCart = {
  mergeKey: string;
  items: CartInput[];
  labels?: Record<string, string>;
};
type Session = { owner: string | null; internal?: boolean; cart?: CartView };
type Store = Session & {
  busy: boolean;
  error: string;
  refresh: () => void;
  change: (input: CartInput, remove?: boolean) => Promise<boolean>;
};
const Basket = createContext<Store | null>(null);
export function useBasket() {
  const value = useContext(Basket);
  if (!value) throw Error("Thiếu giỏ hàng.");
  return value;
}
export function sessionChange() {
  try {
    localStorage.setItem(changed, crypto.randomUUID());
    return !!(
      localStorage.getItem(key) || localStorage.getItem(previousGuestCart)
    );
  } catch {
    return false;
  }
}
function local(): LocalCart | null {
  let raw = localStorage.getItem(key);
  if (!raw) {
    raw = localStorage.getItem(previousGuestCart);
    if (raw) {
      localStorage.setItem(key, raw);
      localStorage.removeItem(previousGuestCart);
    }
  }
  return raw ? JSON.parse(raw) : null;
}
class CartError extends Error {}
async function api<T>(
  path: string,
  method = "GET",
  input?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  const response = await fetch("/api/v1/cart/" + path, {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-YOLO-Request": "1",
      ...headers,
    },
    body: input ? JSON.stringify(input) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new CartError(data.message);
  return data;
}
const preview = (items: CartInput[]) =>
  api<CartView>("preview", "POST", { items });
async function sync(): Promise<Session> {
  const state = await api<Session>("state");
  if (state.internal) return state;
  const device = local();
  if (!device?.items.length) return state;
  if (!state.owner) {
    const cart = await preview(device.items);
    for (const row of cart.items) {
      if (!row.active) row.name = device.labels?.[row.variantId] ?? row.name;
    }
    return { ...state, cart };
  }
  const cart = await api<CartView>(
    "merge",
    "POST",
    { items: device.items, mergeKey: device.mergeKey },
    {
      "X-Cart-Owner": state.owner,
    },
  );
  if (local()?.mergeKey === device.mergeKey) localStorage.removeItem(key);
  return { ...state, cart };
}
function guestRows(view?: CartView) {
  return (view?.items ?? []).map(({ variantId, quantity, seenPriceVnd }) => ({
    variantId,
    quantity,
    seenPriceVnd,
  }));
}
async function mutate(state: Session, input: CartInput, remove: boolean) {
  if (state.internal)
    throw new CartError("Vui lòng dùng tài khoản khách hàng.");
  if (state.owner) {
    const { variantId, ...body } = input;
    const cart = await api<CartView>(
      "items/" + variantId,
      remove ? "DELETE" : "PUT",
      remove ? undefined : body,
      { "X-Cart-Owner": state.owner, "X-Cart-Version": state.cart!.version },
    );
    sessionChange();
    return { ...state, cart };
  }
  const saved = local();
  const items = guestRows(state.cart);
  if (JSON.stringify(items) !== JSON.stringify(saved?.items ?? []))
    throw new CartError("Giỏ đã thay đổi ở thẻ khác. Hãy tải lại giỏ.");
  const index = items.findIndex((row) => row.variantId === input.variantId);
  if (remove) {
    if (index >= 0) items.splice(index, 1);
  } else if (index < 0) items.push(input);
  else items[index] = input;
  if (items.length > 100)
    throw new CartError("Giỏ trên thiết bị đã đủ 100 mã sản phẩm.");
  const cart = await preview(items);
  const labels: Record<string, string> = {};
  for (const row of cart.items) {
    if (!row.active) row.name = saved?.labels?.[row.variantId] ?? row.name;
    labels[row.variantId] = row.active
      ? [row.name, row.color, row.size].join(" · ")
      : row.name;
  }
  if (items.length)
    localStorage.setItem(
      key,
      JSON.stringify({ mergeKey: crypto.randomUUID(), items, labels }),
    );
  else localStorage.removeItem(key);
  return { ...state, cart };
}
export function BasketProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Session>({ owner: null });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const queue = useRef(Promise.resolve());
  const current = useRef<Session>({ owner: null });
  const execute = useCallback((input?: CartInput, remove = false) => {
    const run = async () => {
      setBusy(true);
      try {
        const task = () =>
          input ? mutate(current.current, input, remove) : sync();
        const next = navigator.locks
          ? await navigator.locks.request(key, task)
          : await task();
        current.current = next;
        setState(next);
        setError("");
        if (remove) toast.success("Đã xóa sản phẩm khỏi giỏ hàng.");
        return true;
      } catch (e) {
        if (!input) {
          current.current = { owner: null };
          setState(current.current);
        }
        const reason =
          e instanceof CartError
            ? e.message
            : "Chưa thể đồng bộ giỏ. Kiểm tra kết nối và quyền lưu trữ của trình duyệt.";
        setError(reason);
        toast.error(reason, { id: "cart-error" });
        return false;
      } finally {
        setBusy(false);
      }
    };
    const result = queue.current.then(run);
    queue.current = result.then(() => {});
    return result;
  }, []);
  const refresh = useCallback(() => {
    void execute();
  }, [execute]);
  useEffect(() => {
    const reload = (e: StorageEvent) => {
      if (e.key === changed || e.key === key || e.key === null) refresh();
    };
    const resume = (e: PageTransitionEvent) => {
      if (e.persisted) refresh();
    };
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    if (window.location.pathname !== "/cart") refresh();
    window.addEventListener("storage", reload);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("storage", reload);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [refresh]);
  return (
    <Basket.Provider
      value={{ ...state, error, busy, change: execute, refresh }}
    >
      {children}
    </Basket.Provider>
  );
}
