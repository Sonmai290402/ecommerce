"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode, type FormEvent } from "react";
import { ChevronLeft, Save, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { heading, toolbar, panel, field } from "../styles";
import { statusLabel } from "../Products/status";
import { useAdminRequest, message } from "../request";
import { type Product, type Options, type Photo, type Variant } from "./model";
import Guide, { readGuide } from "./Guide";
import Photos from "./Photos";
import Variants from "./Variants";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={panel}>
      <h2 className="border-b border-line px-5 py-4 text-base font-semibold">
        {title}
      </h2>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
const list = "/admin/products";
export default function Editor({
  item,
  options,
}: {
  item: Product | null;
  options: Options;
}) {
  const router = useRouter();
  const request = useAdminRequest();
  const assigned = new Set(item?.collections.map((c) => c.collectionId));
  const [parent, setParent] = useState(item?.category.parent ?? "");
  const subcategories = options.categories.filter((c) => c.parent === parent);
  const [category, setCategory] = useState(item?.categoryId ?? "");
  const [productName, setProductName] = useState(item?.name ?? "");
  const [photos, setPhotos] = useState<Photo[]>(item?.images ?? []);
  const [variants, setVariants] = useState<Variant[]>(
    () =>
      item?.variants.map((v) => ({
        colorId: v.colorId,
        sizeId: v.sizeId,
        sku: v.sku,
        isActive: v.isActive,
        stock: v.inventory?.availableQty ?? 0,
      })) ?? [],
  );
  const [chosen, choose] = useState<string[]>(() =>
    Array.from(
      new Set([
        ...variants.map((v) => v.colorId),
        ...photos.flatMap((p) => (p.colorId ? [p.colorId] : [])),
      ]),
    ),
  );
  const selected = options.colors.filter((c) => chosen.includes(c.id));
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const value = (k: string) => String(data.get(k) ?? "").trim();
    const name = value("name");
    setBusy(true);
    setError("");
    try {
      if (!selected.length) throw new Error("Hãy chọn màu sản phẩm.");
      if (photos.some((p) => !p.colorId))
        throw new Error("Hãy gán màu cho ảnh cũ trước khi lưu.");
      for (const c of selected) {
        const rows = variants.filter((v) => v.colorId === c.id);
        if (!rows.length)
          throw new Error("Hãy chọn kích cỡ cho màu " + c.name + ".");
        if (
          rows.some((v) => v.isActive) &&
          !photos.some((p) => p.colorId === c.id)
        )
          throw new Error("Hãy thêm ảnh cho màu " + c.name + ".");
      }
      if (new Set(variants.map((v) => v.sku)).size !== variants.length)
        throw new Error(
          "Mã SKU bị trùng. Hãy nhập mã riêng cho từng biến thể.",
        );
      const body = new FormData();
      body.set(
        "product",
        JSON.stringify({
          id: item?.id,
          revision: item?.updatedAt.toISOString(),
          name,

          parent,
          categoryId: category,
          collectionIds: data.getAll("collectionIds"),
          priceVnd: value("priceVnd"),
          material: value("material") || null,
          description: value("description") || null,
          status: value("status"),
          sizeGuide: readGuide(data, options.sizes),
          variants: variants.map(({ sku, colorId, sizeId, isActive }) => ({
            sku,
            colorId,
            sizeId,
            isActive,
          })),
          images: photos.map(({ id, file, altText, colorId }, i) => {
            if (file) body.set("file-" + i, file);
            return { id, colorId, altText: altText.trim() || name };
          }),
        }),
      );
      await request("products/save", body);
      router.replace(list);
      router.refresh();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      aria-busy={busy}
      onInvalid={(e) => {
        const input = e.target as HTMLInputElement;
        input.setCustomValidity(
          input.validity.valueMissing
            ? "Vui lòng điền trường này."
            : "Vui lòng kiểm tra định dạng và giá trị.",
        );
        setTimeout(() => input.setCustomValidity(""), 0);
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-6">
        <div className={toolbar}>
          <div className="flex items-start gap-3">
            <Button variant="outline" size="icon" asChild>
              <Link href={list} aria-label="Quay lại">
                <ChevronLeft />
              </Link>
            </Button>
            <div>
              <h1 className={heading}>
                {item ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm"}
              </h1>
              <p className="mt-1 text-neutral-600">
                Cập nhật thông tin, hình ảnh theo màu, bảng kích cỡ và tổ hợp
                biến thể SKU.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button size="form" variant="outline" asChild>
              <Link href={list}>Hủy</Link>
            </Button>
            <Button size="form" type="submit">
              {busy ? <LoaderCircle className="animate-spin" /> : <Save />}Lưu
              sản phẩm
            </Button>
          </div>
        </div>
        {error && (
          <p
            role="alert"
            className="sticky top-16 z-10 rounded-lg border border-red-200 bg-red-50 p-4 text-primary"
          >
            {error}
          </p>
        )}
        <Section title="Thông tin cơ bản">
          <div className="grid gap-x-6 gap-y-4 font-medium md:grid-cols-2 [&_label]:grid [&_label]:content-end [&_label]:gap-2">
            <label>
              Tên sản phẩm *
              <input
                className={field}
                required
                maxLength={160}
                name="name"
                defaultValue={item?.name}
                onChange={(e) => setProductName(e.target.value)}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                Danh mục chính *
                <select
                  name="parent"
                  required
                  className={field}
                  value={parent}
                  onChange={(e) => {
                    setParent(e.target.value);
                    setCategory("");
                  }}
                >
                  <option value="">Chọn NAM hoặc NỮ</option>
                  <option>NAM</option>
                  <option>NỮ</option>
                </select>
              </label>
              <label>
                Danh mục con *
                <select
                  name="categoryId"
                  required
                  disabled={!parent}
                  className={field}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">
                    {parent && !subcategories.length
                      ? "Chưa có danh mục con"
                      : "Chọn danh mục con"}
                  </option>
                  {subcategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {!c.isActive && " (ẩn)"}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Chất liệu
              <input
                className={field}
                name="material"
                maxLength={160}
                defaultValue={item?.material ?? ""}
              />
            </label>
            <label>
              Trạng thái hiển thị
              <select
                className={field}
                name="status"
                defaultValue={item?.status ?? "DRAFT"}
              >
                {Object.entries(statusLabel).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Giá bán (đ) *
              <input
                className={field}
                required
                name="priceVnd"
                inputMode="numeric"
                pattern="[1-9][0-9]{0,14}"
                defaultValue={item?.priceVnd.toString()}
              />
            </label>
            <label className="md:col-span-2">
              Mô tả
              <textarea
                name="description"
                maxLength={5000}
                className={field + " min-h-28 py-3"}
                defaultValue={item?.description ?? ""}
              />
            </label>
          </div>
        </Section>
        <Section title="Bộ sưu tập">
          <p className="mb-4 text-neutral-600">
            Có thể chọn nhiều bộ sưu tập hoặc để trống.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {options.collections.map((c) => (
              <label
                key={c.id}
                className="flex items-center gap-3 rounded-lg border border-line p-3 has-checked:border-primary has-checked:bg-red-50 has-disabled:text-neutral-400"
              >
                <input
                  className="size-4 accent-primary"
                  type="checkbox"
                  name="collectionIds"
                  value={c.id}
                  defaultChecked={assigned.has(c.id)}
                  disabled={!c.isActive && !assigned.has(c.id)}
                />
                {c.name}
                {!c.isActive && " (ẩn)"}
              </label>
            ))}
            {!options.collections.length && <p>Chưa có bộ sưu tập.</p>}
          </div>
        </Section>
        <Section title="Màu sắc và hình ảnh">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p>
              Chọn màu sản phẩm. Ảnh của mỗi màu dùng chung cho mọi kích cỡ.
            </p>
          </div>
          <div className="mb-5 flex flex-wrap gap-2">
            {options.colors.map((c) => {
              const checked = chosen.includes(c.id);
              const locked = variants.some(
                (v) => v.colorId === c.id && v.stock !== undefined,
              );
              return (
                <Button
                  type="button"
                  variant="outline"
                  key={c.id}
                  aria-pressed={checked}
                  disabled={locked}
                  className="aria-pressed:border-primary aria-pressed:bg-red-50 aria-pressed:text-primary disabled:opacity-100"
                  onClick={() => {
                    if (checked) {
                      if (
                        (photos.some((p) => p.colorId === c.id) ||
                          variants.some((v) => v.colorId === c.id)) &&
                        !confirm(
                          "Bỏ màu " +
                            c.name +
                            " cùng các ảnh và biến thể chưa lưu?",
                        )
                      )
                        return;
                      setPhotos(photos.filter((p) => p.colorId !== c.id));
                      setVariants(variants.filter((v) => v.colorId !== c.id));
                    }
                    choose(
                      checked
                        ? chosen.filter((id) => id !== c.id)
                        : [...chosen, c.id],
                    );
                  }}
                >
                  <span
                    className="size-5 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex ?? "transparent" }}
                  />
                  {c.name}
                </Button>
              );
            })}
          </div>
          <Photos colors={selected} photos={photos} change={setPhotos} />
        </Section>
        <Section title="Biến thể sản phẩm">
          <Variants
            options={{ ...options, colors: selected }}
            rows={variants}
            change={setVariants}
            productName={productName}
          />
        </Section>
        <Section title="Bảng hướng dẫn kích cỡ">
          <Guide sizes={options.sizes} guide={item?.sizeGuide ?? null} />
        </Section>
      </fieldset>
    </form>
  );
}
