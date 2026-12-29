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
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saved = await request("subcategories", {
        parent,
        name: name.trim(),
      });
      setName("");

      setNotice("Đã thêm " + saved.name + " vào nhóm " + parent + ".");
      router.refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className={panel + " space-y-4 p-5"}>
      <h2 className="text-base font-semibold">Thêm danh mục con</h2>
      <fieldset
        disabled={busy}
        className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_2fr_auto] [&_label]:grid [&_label]:gap-2"
      >
        <label>
          Danh mục chính *
          <select
            required
            className={field}
            value={parent}
            onChange={(e) => onParentChange(e.target.value)}
          >
            <option>NAM</option>
            <option>NỮ</option>
          </select>
        </label>
        <label>
          Tên danh mục con *
          <input
            className={field}
            required
            maxLength={150}
            placeholder="Ví dụ: Áo sơ mi"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <Button type="submit" size="form" disabled={!name.trim()}>
          <Plus />
          Thêm danh mục
        </Button>
      </fieldset>
      {error && (
        <p role="alert" className="text-primary">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-emerald-800">
          {notice}
        </p>
      )}
    </form>
  );
}
