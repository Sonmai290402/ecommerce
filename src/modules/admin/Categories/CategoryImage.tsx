import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function CategoryImage({ current }: { current?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);
  const src = preview ?? current;
  return (
    <div className="flex items-center gap-4">
      <div className="flex h-24 w-18 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
        {src ? (
          <Image
            src={src}
            alt="Ảnh danh mục"
            width={72}
            height={96}
            unoptimized
            className="size-full object-cover object-top"
          />
        ) : (
          <ImagePlus aria-hidden="true" className="text-muted-foreground/70" />
        )}
      </div>
      <div className="grid justify-items-start gap-1.5">
        <span className="font-medium">Ảnh danh mục *</span>
        <input
          aria-label="Ảnh danh mục"
          ref={input}
          type="file"
          name="file"
          className="sr-only"
          tabIndex={-1}
          accept="image/jpeg,image/png,image/webp"
          required={!current}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (
              file &&
              (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
                !file.size ||
                file.size > 5242880)
            ) {
              e.target.value = "";
              setPreview(undefined);
              toast.error("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.");
              return;
            }
            setPreview(file ? URL.createObjectURL(file) : undefined);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => input.current?.click()}
          >
            {src ? "Đổi ảnh" : "Chọn ảnh"}
          </Button>
          {preview && (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={() => {
                if (input.current) input.current.value = "";
                setPreview(undefined);
              }}
            >
              {current ? "Giữ ảnh cũ" : "Bỏ chọn"}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          JPG, PNG hoặc WebP, tối đa 5 MB. Nên dùng ảnh dọc 3:4.
        </p>
      </div>
    </div>
  );
}
