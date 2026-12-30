import { toast } from "sonner";
import { showInvalidField } from "@/components/notifications";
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
import { codePrefix, type Options } from "../ProductEditor/model";
export default function AddColor({
  onAdd,
}: {
  onAdd: (v: Options["colors"][number]) => void;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);

  const request = useAdminRequest();
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!busy) {
          setOpen(v);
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
        className="max-h-[92dvh] overflow-y-auto bg-background font-store text-foreground"
      >
        <DialogTitle>Thêm màu sắc</DialogTitle>
        <form
          onInvalid={showInvalidField}
          className="grid gap-4 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            {
              const hex = parseHex(String(data.hex));
              if (!hex) return toast.error("Mã HEX chưa hợp lệ.");
              data.hex = hex;
              data.code =
                codePrefix(String(data.name)).slice(0, 32) || hex.slice(1);
            }

            setBusy(true);
            try {
              onAdd(await request("colors", data));
              toast.success("Đã thêm màu sắc.");
              setOpen(false);
            } catch (err) {
              toast.error(message(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Tên màu sắc
            <input className={field} name="name" required maxLength={160} />
          </label>

          <ColorInput />

          <Button disabled={busy}>Lưu màu sắc</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
