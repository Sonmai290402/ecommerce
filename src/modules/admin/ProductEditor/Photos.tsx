import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { field } from "../styles";
import type { Options, Photo } from "./model";
export default function Photos({
  colors,
  photos,
  change,
}: {
  colors: Options["colors"];
  photos: Photo[];
  change: (p: Photo[]) => void;
}) {
  const [picked, setColor] = useState<string | null>(null),
    [error, setError] = useState("");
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
      <p className="rounded-lg border border-dashed border-line p-6 text-center text-neutral-500">
        Chọn màu để tải ảnh lên.
      </p>
    );
  function add(files: FileList) {
    if (!color) return;
    const batch = Array.from(files);
    if (
      batch.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5242880,
      )
    )
      return setError("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB mỗi ảnh.");
    if (
      [...photos.map((p) => p.file), ...batch].reduce(
        (n, f) => n + (f?.size ?? 0),
        0,
      ) >
      25 * 1024 * 1024
    )
      return setError("Tổng ảnh mới tối đa 25 MB mỗi lần lưu.");
    setError("");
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
  function move(index: number, to: number) {
    const next = [...photos];
    [next[index], next[to]] = [next[to], next[index]];
    change(next);
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button
            type="button"
            key={t.id}
            variant="outline"
            aria-pressed={color === t.id}
            className="rounded-full aria-pressed:border-primary aria-pressed:bg-red-50 aria-pressed:text-primary"
            onClick={() => setColor(t.id)}
          >
            {t.name} ({photos.filter((p) => (p.colorId ?? "") === t.id).length})
          </Button>
        ))}
      </div>
      {color ? (
        <>
          <input
            type="file"
            multiple
            hidden
            ref={picker}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              if (e.target.files) add(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="auto"
            className="w-full flex-col border-dashed bg-neutral-50 px-3 py-6 whitespace-normal"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              add(e.dataTransfer.files);
            }}
            onClick={() => picker.current?.click()}
          >
            <UploadCloud className="size-6 text-primary" />
            Kéo thả hoặc chọn ảnh · {tabs.find((t) => t.id === color)?.name}
            <span className="text-xs font-normal text-neutral-600">
              JPG, PNG, WebP · Tối đa 5 MB mỗi ảnh
            </span>
          </Button>
        </>
      ) : (
        <p>Chọn màu cho từng ảnh cũ hoặc gỡ ảnh khỏi sản phẩm.</p>
      )}
      {error && (
        <p role="alert" className="text-primary">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
        {visible.map((i, position) => {
          const p = photos[i];
          const update = (values: Partial<Photo>) =>
            change(photos.map((o) => (o === p ? { ...o, ...values } : o)));
          return (
            <div key={p.id ?? p.url} className="min-w-0 space-y-2">
              <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-neutral-100">
                <Image
                  unoptimized
                  fill
                  src={p.url}
                  alt={p.altText || "Ảnh sản phẩm"}
                  className="object-cover"
                />
                {position === 0 && color && (
                  <span className="absolute top-2 left-2 rounded bg-primary px-2 py-1 text-xs text-white">
                    Ảnh chính của màu
                  </span>
                )}
              </div>
              <select
                aria-label={"Màu ảnh " + (i + 1)}
                className={field}
                value={p.colorId ?? ""}
                onChange={(e) => update({ colorId: e.target.value || null })}
              >
                {!p.colorId && <option value="">Chọn màu</option>}
                {colors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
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
                    onClick={() => move(i, visible[position + n])}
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
                    setError("");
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
