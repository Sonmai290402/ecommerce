"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { heading, panel, toolbar } from "../styles";
import type { Options } from "../ProductEditor/model";
import AddColor from "./AddColor";
export default function ColorList({ initial }: { initial: Options["colors"] }) {
  const router = useRouter();
  const [added, setAdded] = useState<Options["colors"]>([]);
  const colors = [
    ...added,
    ...initial.filter((c) => !added.some((a) => a.id === c.id)),
  ];
  return (
    <div className="space-y-6">
      <div className={toolbar}>
        <div>
          <h1 className={heading}>Quản lý màu sắc</h1>
          <p className="mt-1 text-muted-foreground">
            Bảng màu dùng chung cho các sản phẩm trong cửa hàng.
          </p>
        </div>
        <AddColor
          onAdd={(c) => {
            setAdded([c, ...added]);
            router.refresh();
          }}
        />
      </div>
      <section className={panel + " p-5"}>
        <h2 className="mb-4 font-semibold">Danh sách màu ({colors.length})</h2>
        {!colors.length && (
          <p className="py-8 text-center text-muted-foreground">
            Chưa có màu sắc. Hãy thêm màu đầu tiên.
          </p>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {colors.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-4 rounded-xl border border-border p-3"
            >
              <span
                className="size-16 shrink-0 rounded-lg border border-foreground/10"
                style={{ backgroundColor: c.hex ?? "transparent" }}
              />
              <div className="min-w-0 wrap-anywhere">
                <h3 className="font-semibold">{c.name}</h3>
                <p className="text-muted-foreground">{c.code}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {c.hex ?? "Chưa có mã HEX"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
