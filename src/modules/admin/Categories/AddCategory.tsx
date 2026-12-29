import CategoryImage from "./CategoryImage";
import { toast } from "sonner";
import { showInvalidField } from "@/components/notifications";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { field, panel } from "../styles";
import { message, useAdminRequest } from "../request";

export default function AddCategory({
  parent,
  onParentChange,
}: {
  parent: string;
  onParentChange: (value: string) => void;
}) {
  const router = useRouter(),
    request = useAdminRequest();
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [version, setVersion] = useState(0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const saved = await request("categories", data);
      setName("");
      setVersion((v) => v + 1);
      toast.success("Đã thêm danh mục “" + saved.name + "”.");
      router.refresh();
    } catch (e) {
      toast.error(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onInvalid={showInvalidField}
      onSubmit={submit}
      className={panel + " space-y-4 p-5"}
    >
      <h2 className="text-base font-semibold">Thêm danh mục</h2>
      <fieldset
        disabled={busy}
        className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_2fr_auto_auto] [&_label]:grid [&_label]:gap-2"
      >
        <label>
          Danh mục chính *
          <select
            required
            className={field}
            name="parent"
            value={parent}
            onChange={(e) => onParentChange(e.target.value)}
          >
            <option>NAM</option>
            <option>NỮ</option>
          </select>
        </label>
        <label>
          Tên danh mục *
          <input
            className={field}
            required
            maxLength={150}
            placeholder="Ví dụ: Áo sơ mi"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <CategoryImage key={version} />
        <Button type="submit" size="form" disabled={!name.trim()}>
          <Plus />
          Thêm danh mục
        </Button>
      </fieldset>
    </form>
  );
}
