import { toast } from "sonner";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Star, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  countImagesByColor,
  MAX_IMAGES_PER_COLOR,
  imageLimitMessage,
} from "@/lib/productImages";
import { field } from "../styles";
import { movePhoto, type Options, type Photo } from "./model";
export default function Photos({
  colors,
  photos,
  change,
}: {
  colors: Options["colors"];
  photos: Photo[];
  change: (p: Photo[]) => void;
}) {
  const [picked, setColor] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [urls] = useState(() => new Set<string>());
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls],
  );
  const tabs = photos.some((p) => !p.colorId)
    ? [...colors, { id: "", name: "Ảnh chưa gán màu" }]
    : colors;
  const color = tabs.find((c) => c.id === picked)?.id ?? tabs[0]?.id;
  if (!tabs.length)
    return (
      <p className="rounded-lg border border-dashed border-border p-6 text-center text-muted-foreground">
        Chọn màu để tải ảnh lên.
      </p>
    );
  const counts = countImagesByColor(photos);
  const isFull = (id: string) => (counts.get(id) ?? 0) >= MAX_IMAGES_PER_COLOR;
  function add(files: FileList) {
    if (!color) return;
    const remaining = MAX_IMAGES_PER_COLOR - (counts.get(color) ?? 0);
    if (files.length > remaining)
      return toast.error(
        remaining > 0
          ? `Chỉ có thể thêm ${remaining} ảnh nữa cho màu này. Hãy chọn lại.`
          : imageLimitMessage,
      );
    const batch = Array.from(files);
    if (
      batch.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5242880,
      )
    )
      return toast.error("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB mỗi ảnh.");
    if (
      [...photos.map((p) => p.file), ...batch].reduce(
        (n, f) => n + (f?.size ?? 0),
        0,
      ) >
      25 * 1024 * 1024
    )
      return toast.error("Tổng ảnh mới tối đa 25 MB mỗi lần lưu.");
    change([
      ...photos,
      ...batch.map((file) => {
        const url = URL.createObjectURL(file);
        urls.add(url);
        return { file, url, altText: "", colorId: color || null };
      }),
    ]);
  }
  const visible = photos.flatMap((p, i) =>
    (p.colorId ?? "") === color ? [i] : [],
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button
            type="button"
            key={t.id}
            variant="outline"
            aria-pressed={color === t.id}
            className="rounded-full aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
            onClick={() => setColor(t.id)}
          >
            {t.name} ({counts.get(t.id) ?? 0}
            {t.id && `/${MAX_IMAGES_PER_COLOR}`})
          </Button>
        ))}
      </div>
      {color ? (
        <>
          <input
            type="file"
            disabled={isFull(color)}
            multiple
            hidden
            ref={picker}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              if (e.target.files) add(e.target.files);
              e.target.value = "";
            }}
          />
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              add(e.dataTransfer.files);
            }}
          >
            <Button
              type="button"
              variant="outline"
              size="auto"
              disabled={isFull(color)}
              className="w-full flex-col border-dashed bg-subtle px-3 py-6 whitespace-normal disabled:opacity-100"
              onClick={() => picker.current?.click()}
            >
              <UploadCloud className="size-6 text-primary" />
              {isFull(color)
                ? "Đã đạt giới hạn ảnh của màu này"
                : "Kéo thả hoặc chọn ảnh · " +
                  tabs.find((t) => t.id === color)?.name}
              <span className="text-xs font-normal text-muted-foreground">
                {isFull(color)
                  ? "Gỡ hoặc chuyển ảnh sang màu khác để thêm ảnh mới."
                  : "JPG, PNG, WebP · Tối đa 5 MB mỗi ảnh"}
              </span>
            </Button>
          </div>
        </>
      ) : (
        <p>Chọn màu cho từng ảnh cũ hoặc gỡ ảnh khỏi sản phẩm.</p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
        {visible.map((i, position) => {
          const p = photos[i];
          const update = (values: Partial<Photo>) =>
            change(photos.map((o) => (o === p ? { ...o, ...values } : o)));
          return (
            <div key={p.id ?? p.url} className="min-w-0 space-y-2">
              <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-muted">
                <Image
                  unoptimized
                  fill
                  src={p.url}
                  alt={p.altText || "Ảnh sản phẩm"}
                  className="object-cover"
                />
              </div>
              {color && (
                <Button
                  type="button"
                  size="auto"
                  variant="outline"
                  className="min-h-9 w-full gap-1.5 px-1 py-1 text-xs whitespace-normal disabled:border-primary disabled:bg-primary-soft disabled:text-primary disabled:opacity-100"
                  disabled={position === 0}
                  onClick={() =>
                    change(movePhoto(photos, visible, position, 0))
                  }
                >
                  <Star
                    aria-hidden="true"
                    className={position === 0 ? "fill-current" : undefined}
                  />
                  {position === 0 ? "Ảnh chính" : "Đặt làm ảnh chính"}
                </Button>
              )}
              <select
                aria-label={"Màu ảnh " + (i + 1)}
                className={field}
                value={p.colorId ?? ""}
                onChange={(e) => {
                  if (isFull(e.target.value))
                    return toast.error(imageLimitMessage);
                  // Thêm cuối để không thay ảnh chính của màu đích.
                  change([
                    ...photos.filter((o) => o !== p),
                    { ...p, colorId: e.target.value },
                  ]);
                }}
              >
                {!p.colorId && <option value="">Chọn màu</option>}
                {colors.map((t) => (
                  <option
                    key={t.id}
                    value={t.id}
                    disabled={t.id !== color && isFull(t.id)}
                  >
                    {t.name}
                    {t.id !== color && isFull(t.id) ? " (đã đủ ảnh)" : ""}
                  </option>
                ))}
              </select>
              <input
                aria-label={"Mô tả ảnh " + (i + 1)}
                className={field}
                placeholder="Mô tả ảnh"
                maxLength={160}
                value={p.altText}
                onChange={(e) => update({ altText: e.target.value })}
              />
              <div className="flex justify-between">
                {[-1, 1].map((n) => (
                  <Button
                    type="button"
                    key={n}
                    variant="outline"
                    size="icon-sm"
                    aria-label={n < 0 ? "Đưa ảnh lên trước" : "Đưa ảnh ra sau"}
                    disabled={visible[position + n] === undefined}
                    onClick={() =>
                      change(movePhoto(photos, visible, position, position + n))
                    }
                  >
                    {n < 0 ? <ArrowLeft /> : <ArrowRight />}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Gỡ ảnh"
                  className="text-primary"
                  onClick={() => {
                    change(photos.filter((o) => o !== p));
                  }}
                >
                  <X />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
