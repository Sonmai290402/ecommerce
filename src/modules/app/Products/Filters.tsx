import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Options } from "./useCatalog";
import { applyChanges, href, updated, type Changes } from "./catalogQuery";
import { PriceFilter, invalidRange } from "./PriceFilter";

type Props = { options: Options; query: URLSearchParams };

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details
      open
      className="group border-b border-border py-4 first:pt-0 last:border-0"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-base font-semibold [&::-webkit-details-marker]:hidden">
        {title}{" "}
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0"
          aria-hidden="true"
        />
      </summary>
      <div className="pt-1">{children}</div>
    </details>
  );
}

export function Filters({
  options,
  query,
  onDraft,
}: Props & { onDraft?: (next: URLSearchParams) => void }) {
  function change(changes: Changes) {
    if (onDraft) onDraft(updated(query, changes));
    else applyChanges(changes);
  }
  const min = query.get("minPrice") ?? "";
  const max = query.get("maxPrice") ?? "";
  const color = query.get("color")?.toUpperCase();
  const size = query.get("size")?.toUpperCase();
  return (
    <div className="text-sm text-foreground">
      <Group title="Danh mục">
        {["NAM", "NỮ"].map((parent) => (
          <div key={parent} className="mb-3">
            <label className="flex cursor-pointer items-center gap-2 py-2 font-semibold">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={query.get("parent") === parent}
                onChange={(e) =>
                  change({
                    parent: e.target.checked ? parent : "",
                    category: "",
                  })
                }
              />
              {parent}
            </label>
            {options.categories
              .filter((c) => c.parent === parent)
              .map((c) => (
                <label
                  key={c.slug}
                  className="flex min-h-8 cursor-pointer items-center gap-2 pl-5 hover:text-primary"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={
                      query.get("category") === c.slug &&
                      (!query.get("parent") || query.get("parent") === parent)
                    }
                    onChange={(e) =>
                      change({
                        parent,
                        category: e.target.checked ? c.slug : "",
                      })
                    }
                  />
                  {c.name}
                </label>
              ))}
          </div>
        ))}
      </Group>
      {!!options.collections.length && (
        <Group title="Bộ sưu tập">
          {options.collections.map((c) => (
            <label
              key={c.slug}
              className="flex min-h-9 cursor-pointer items-center gap-2 hover:text-primary"
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={query.get("collection") === c.slug}
                onChange={(e) =>
                  change({ collection: e.target.checked ? c.slug : "" })
                }
              />
              {c.name}
            </label>
          ))}
        </Group>
      )}
      <Group title="Khoảng giá">
        <PriceFilter
          min={/^\d{1,15}$/.test(min) ? min : ""}
          max={/^\d{1,15}$/.test(max) ? max : ""}
          change={change}
          draft={!!onDraft}
        />
      </Group>
      <Group title="Kích cỡ">
        <div className="grid grid-cols-3 gap-2 pt-1">
          {options.sizes.map(({ code, name }) => (
            <Button
              key={code}
              type="button"
              variant="outline"
              size="auto"
              aria-pressed={size === code}
              onClick={() => change({ size: size === code ? "" : code })}
              className="min-h-11 border-border px-1 font-normal whitespace-normal wrap-anywhere aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              {name}
            </Button>
          ))}
        </div>
      </Group>
      <Group title="Màu sắc">
        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
          {options.colors.map(({ code, name, hex }) => (
            <Button
              key={code}
              type="button"
              variant="plain"
              size="auto"
              aria-pressed={color === code}
              onClick={() => change({ color: color === code ? "" : code })}
              className="group/color min-h-10 justify-start gap-2.5 px-1 text-left font-normal whitespace-normal hover:text-primary aria-pressed:text-primary"
            >
              <span
                className="size-5 shrink-0 rounded-full border border-foreground/15 ring-primary ring-offset-2 group-aria-pressed/color:ring-1"
                style={{ backgroundColor: hex ?? "var(--muted)" }}
              />
              {name}
            </Button>
          ))}
        </div>
      </Group>
      <Group title="Tình trạng còn hàng">
        <label className="flex min-h-9 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="inStock"
            className="size-4 cursor-pointer accent-primary"
            checked={query.get("inStock") === "true"}
            onChange={(e) =>
              change({ inStock: e.target.checked ? "true" : "" })
            }
          />
          Chỉ hiện sản phẩm còn hàng
        </label>
      </Group>
    </div>
  );
}

export function MobileFilters({
  options,
  query,
  count,
}: Props & { count: number }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(query);
  const invalid = invalidRange(
    draft.get("minPrice") ?? "",
    draft.get("maxPrice") ?? "",
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(query);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="auto"
          type="button"
          className="h-11 border-border font-medium"
        >
          <SlidersHorizontal /> Bộ lọc{" "}
          {count > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-auto bottom-0 left-0 flex max-h-[90dvh] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-t-2xl rounded-b-none border-0 bg-background p-0 font-store text-foreground data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom sm:max-w-none"
      >
        <div className="flex items-center justify-between border-b border-border py-2 pr-2 pl-5">
          <DialogTitle>Bộ lọc</DialogTitle>
          <DialogClose asChild>
            <Button
              type="button"
              variant="plain"
              size="icon-lg"
              aria-label="Đóng bộ lọc"
            >
              <X className="size-5" />
            </Button>
          </DialogClose>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-3">
          <Filters options={options} query={draft} onDraft={setDraft} />
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="outline"
            size="form"
            className="w-full"
            onClick={() =>
              setDraft(
                updated(new URLSearchParams(), {
                  sort: query.get("sort") ?? "",
                }),
              )
            }
          >
            Xóa tất cả
          </Button>
          <Button
            type="button"
            size="form"
            className="w-full"
            disabled={invalid}
            onClick={() => {
              window.history.pushState(null, "", href(draft));
              setOpen(false);
            }}
          >
            Áp dụng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
