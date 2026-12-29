import ColorInput from "./ColorInput";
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
import { codePattern, codePrefix, type Options } from "../ProductEditor/model";
export default function AddColor({
  onAdd,
}: {
  onAdd: (v: Options["colors"][number]) => void;
}) {
  const [open, setOpen] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);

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
        <Button type="button" size="form">
          <Plus />
          Thêm màu sắc
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92dvh] overflow-y-auto bg-white font-store text-neutral-900"
      >
        <DialogTitle>Thêm màu sắc</DialogTitle>
        <form
          className="grid gap-4 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            {
              const hex = parseHex(String(data.hex));
              if (!hex) return setError("Mã HEX chưa hợp lệ.");
              data.hex = hex;
              if (!data.code)
                data.code =
                  codePrefix(String(data.name)).slice(0, 32) || hex.slice(1);
            }

            setBusy(true);
            try {
              onAdd(await request("colors", data));
              setOpen(false);
            } catch (err) {
              setError(message(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Tên màu sắc
            <input className={field} name="name" required maxLength={160} />
          </label>

          <label>
            Mã dùng cho SKU (tự tạo nếu để trống)
            <input
              className={field}
              name="code"
              pattern={codePattern}
              placeholder="VD: TRANG"
            />
          </label>
          <ColorInput />
          {error && (
            <p role="alert" className="text-primary">
              {error}
            </p>
          )}
          <Button disabled={busy}>Lưu màu sắc</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
