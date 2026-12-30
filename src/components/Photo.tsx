"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

export function Photo({ url, alt }: { url: string | null; alt: string }) {
  const [broken, setBroken] = useState("");
  if (!url || broken === url)
    return (
      <div className="flex aspect-4/5 flex-col items-center justify-center gap-2 overflow-hidden rounded-[10px] bg-muted text-[13px] text-muted-foreground">
        <ImageOff size={22} />
        Ảnh chưa có
      </div>
    );
  return (
    <Image
      className="size-full object-cover object-top"
      src={url}
      alt={alt}
      width={640}
      height={800}
      unoptimized
      onError={() => setBroken(url)}
    />
  );
}
