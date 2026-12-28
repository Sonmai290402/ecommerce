import ColorInput from "../Colors/ColorInput";
import { parseHex } from "@/lib/color";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAdminRequest, message } from "../request";
import { field } from "../styles";
import { codePattern, slugify, type Options } from "./model";
const labels = { categories: "danh mục", colors: "màu sắc" };
export default function AddOption<K extends keyof typeof labels>({
  primary = false,
  kind,
  onAdd,
}: {
  primary?: boolean;
  kind: K;
  onAdd: (value: Options[K][number]) => void;
}) {
  const [open, setOpen] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const category = kind === "categories";
  const request = useAdminRequest();
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!busy) {
          setOpen(v);
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          size={primary ? "form" : "sm"}
          variant={primary ? "default" : "link"}
        >
          <Plus />
          Thêm {labels[kind]}
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92dvh] overflow-y-auto bg-white font-store text-neutral-900"
      >
        <DialogTitle>Thêm {labels[kind]}</DialogTitle>
        <form
          className="grid gap-4 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            if (!category) {
              const hex = parseHex(String(data.hex));
              if (!hex) return setError("Mã HEX chưa hợp lệ.");
              data.hex = hex;
              if (!data.code)
                data.code =
                  slugify(String(data.name)).slice(0, 32).toUpperCase() ||
                  hex.slice(1);
            }
            if (category && !data.slug) data.slug = slugify(String(data.name));
            setBusy(true);
            try {
              onAdd(await request(kind, data));
              setOpen(false);
            } catch (err) {
              setError(message(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Tên {labels[kind]}
            <input className={field} name="name" required maxLength={160} />
          </label>
          {category ? (
            <label>
              Đường dẫn
              <input
                className={field}
                name="slug"
                placeholder="Tự tạo theo tên"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={160}
              />
            </label>
          ) : (
            <label>
              Mã dùng cho SKU (tự tạo nếu để trống)
              <input
                className={field}
                name="code"
                pattern={codePattern}
                placeholder="VD: TRANG"
              />
            </label>
          )}
          {!category && <ColorInput />}
          {error && (
            <p role="alert" className="text-primary">
              {error}
            </p>
          )}
          <Button disabled={busy}>Lưu {labels[kind]}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
