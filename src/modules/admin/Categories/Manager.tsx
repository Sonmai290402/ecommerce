"use client";
import { toast } from "sonner";
import { showInvalidField, useConfirmAction } from "@/components/notifications";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AddCategory from "./AddCategory";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { field, panel, table, heading, toolbar } from "../styles";
import { message, useAdminRequest } from "../request";
type Row = {
  id: string;
  name: string;

  isActive: boolean;
  parent?: string;
  _count: { products: number };
};
export default function Manager({
  rows,
  kind,
}: {
  rows: Row[];
  kind: "categories" | "collections";
}) {
  const { confirmAction, confirmDialog } = useConfirmAction();
  const category = kind === "categories";
  const label = category ? "danh mục con" : "bộ sưu tập";
  const [editing, setEditing] = useState<Row | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [parent, setParent] = useState("NAM");
  const request = useAdminRequest(),
    router = useRouter();
  function open(row: Row | null) {
    setEditing(row);
  }
  async function save(data: object, row?: Row | null) {
    setBusy(true);
    try {
      await request(
        (category ? "subcategories" : kind) + (row ? "/" + row.id : ""),
        data,
        row ? "PATCH" : "POST",
      );
      toast.success("Đã lưu " + label + ".");
      setEditing(undefined);
      router.refresh();
    } catch (e) {
      toast.error(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: Row) {
    if (
      !(await confirmAction(
        "Xóa vĩnh viễn danh mục con “" +
          row.name +
          "” thuộc " +
          row.parent +
          "?",
        "Xóa danh mục",
      ))
    )
      return;
    setBusy(true);
    try {
      await request("subcategories/" + row.id, {}, "DELETE");
      toast.success("Đã xóa danh mục con “" + row.name + "”.");
      router.refresh();
    } catch (e) {
      toast.error(message(e));
    } finally {
      setBusy(false);
    }
  }
  const visible = rows.filter((r) => !category || r.parent === parent);
  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className={toolbar}>
        <div>
          <h1 className={heading}>{"Quản lý " + label}</h1>
          <p className="mt-1 text-neutral-600">
            {category
              ? "Mỗi danh mục con thuộc một trong hai nhóm NAM và NỮ. Ẩn danh mục sẽ ẩn các sản phẩm bên trong."
              : "Gom sản phẩm từ mọi danh mục. Ẩn bộ sưu tập vẫn giữ sản phẩm trên cửa hàng."}
          </p>
        </div>
        {!category && (
          <Button size="form" onClick={() => open(null)}>
            <Plus />
            Thêm {label}
          </Button>
        )}
      </div>
      {category && <AddCategory parent={parent} onParentChange={setParent} />}
      {category && (
        <div className="flex gap-2">
          {["NAM", "NỮ"].map((p) => (
            <Button
              key={p}
              variant={parent === p ? "default" : "outline"}
              aria-pressed={parent === p}
              onClick={() => setParent(p)}
            >
              {p} ({rows.filter((r) => r.parent === p).length})
            </Button>
          ))}
        </div>
      )}

      <section className={panel + " overflow-x-auto"}>
        <table className={table}>
          <thead>
            <tr>
              {["Tên " + label, "Sản phẩm", "Trạng thái", "Thao tác"].map(
                (h) => (
                  <th key={h} className="last:text-right">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id}>
                <td className="font-semibold">{r.name}</td>

                <td>{r._count.products}</td>
                <td>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-xs " +
                      (r.isActive
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-neutral-100 text-neutral-600")
                    }
                  >
                    {r.isActive ? "Đang hiển thị" : "Đang ẩn"}
                  </span>
                </td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => open(r)}
                    >
                      Chỉnh sửa
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          !r.isActive ||
                          (await confirmAction(
                            "Ẩn " +
                              label +
                              " “" +
                              r.name +
                              "”" +
                              (category ? " và các sản phẩm bên trong" : "") +
                              "?",
                            "Ẩn " + label,
                          ))
                        )
                          void save({ isActive: !r.isActive }, r);
                      }}
                    >
                      {r.isActive ? "Ẩn" : "Hiện"}
                    </Button>
                    {category && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-primary"
                        disabled={busy || r._count.products > 0}
                        title={
                          r._count.products
                            ? "Chỉ xóa được danh mục trống"
                            : "Xóa danh mục con"
                        }
                        onClick={() => remove(r)}
                      >
                        Xóa
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && (
          <p className="p-10 text-center text-neutral-600">
            Chưa có {label}
            {category ? " thuộc nhóm " + parent : ""}.
          </p>
        )}
      </section>
      <Dialog
        open={editing !== undefined}
        onOpenChange={(v) => {
          if (!v && !busy) {
            setEditing(undefined);
          }
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          className="bg-white font-store text-neutral-900"
        >
          <DialogTitle>
            {editing ? "Chỉnh sửa" : "Thêm"} {label}
          </DialogTitle>
          <form
            onInvalid={showInvalidField}
            className="grid gap-4 text-sm [&_label]:grid [&_label]:gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              await save(data, editing);
              if (category) setParent(String(data.parent));
            }}
          >
            {category && (
              <label>
                Danh mục chính
                <select
                  className={field}
                  name="parent"
                  defaultValue={editing?.parent ?? parent}
                >
                  <option>NAM</option>
                  <option>NỮ</option>
                </select>
              </label>
            )}
            <label>
              Tên {label}
              <input
                name="name"
                required
                maxLength={150}
                defaultValue={editing?.name}
                className={field}
              />
            </label>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                disabled={busy}
                variant="outline"
                onClick={() => {
                  setEditing(undefined);
                }}
              >
                Hủy
              </Button>
              <Button disabled={busy}>Lưu {label}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
