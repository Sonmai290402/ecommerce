import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { AdminService } from "@/server/admin";
import type { Account } from "@/server/auth";
import { Field, Select } from "../fields";
import { Form, FilePicker } from "../form";
import { z } from "zod";

type Options = Awaited<ReturnType<AdminService["options"]>>;
type Item = Awaited<ReturnType<AdminService["detail"]>>;
export const statusLabel = {
  DRAFT: "Bản nháp",
  ACTIVE: "Đang bán",
  HIDDEN: "Đã ẩn",
};
function choices(list: Options["sizes"]) {
  return list.map((o) => (
    <option key={o.id} value={o.id}>
      {o.name} · {o.code}
    </option>
  ));
}
function OptionForm({ color = false }: { color?: boolean }) {
  return (
    <details>
      <summary>{color ? "Thêm màu" : "Thêm kích cỡ"}</summary>
      <Form
        path={color ? "admin/colors" : "admin/sizes"}
        label="Thêm"
        className="row"
        clear
      >
        <Field title="Mã" name="code" placeholder={color ? "BLK" : "XL"} />
        <Field title="Tên" name="name" placeholder={color ? "Đen" : "XL"} />
        {color && (
          <Field
            title="Mã màu"
            name="hex"
            type="color"
            defaultValue="#242429"
          />
        )}
        <Field title="Thứ tự" name="sortOrder" type="number" defaultValue={0} />
      </Form>
    </details>
  );
}
function Variants({ item, options }: { item: Item; options: Options }) {
  return (
    <section className="panel">
      <h2>Biến thể và tồn kho</h2>
      <p>
        Mỗi tổ hợp màu và kích cỡ có một mã SKU cố định. Biến thể mới bắt đầu
        với tồn bằng 0.
      </p>
      {item.variants.map((v) => (
        <div key={v.id} className="line">
          <div>
            <b>{v.sku}</b>
            <p>
              {v.color.name} · {v.size.name} ·{" "}
              {v.isActive ? "Đang bật" : "Đã ngừng bán"}
            </p>
          </div>
          <Link href={"/admin/inventory?sku=" + encodeURIComponent(v.sku)}>
            Tồn {v.inventory?.availableQty ?? 0} · Nhập kho →
          </Link>
          <Form
            path={"admin/variants/" + v.id}
            label={v.isActive ? "Ngừng bán" : "Bật lại"}
            quiet
            patch
          >
            <input type="hidden" name="isActive" value={String(!v.isActive)} />
          </Form>
        </div>
      ))}
      <div className="cols">
        <OptionForm color />
        <OptionForm />
      </div>
      <Form
        path={"admin/products/" + item.id + "/variants"}
        label="Thêm biến thể"
        className="row"
        clear
      >
        <Field title="Mã SKU" name="sku" placeholder="AT003-BLK-M" />
        <Select title="Màu" name="colorId">
          {choices(options.colors)}
        </Select>
        <Select title="Kích cỡ" name="sizeId">
          {choices(options.sizes)}
        </Select>
      </Form>
    </section>
  );
}
const measures = [
  ["chest", "Vòng ngực"],
  ["waist", "Vòng eo"],
  ["hips", "Vòng mông"],
  ["length", "Dài"],
];
function Guide({ item, options }: { item: Item; options: Options }) {
  const saved =
    (item.sizeGuide as { rows?: Record<string, string | number>[] } | null)
      ?.rows ?? [];
  const sizes = options.sizes.filter(
    (s) =>
      item.variants.some((v) => v.sizeId === s.id) ||
      saved.some((r) => r.size === s.code),
  );
  return (
    <section className="panel">
      <h2>Bảng số đo thành phẩm (cm)</h2>
      {!sizes.length ? (
        <p>Thêm biến thể để nhập số đo cho từng kích cỡ.</p>
      ) : (
        <>
          <p>Nhập chiều dài và ít nhất một số đo vòng cho mỗi cỡ đang bán.</p>
          <Form path={"admin/products/" + item.id} label="Lưu bảng số đo" patch>
            <div className="scroll">
              <table className="measurements">
                <thead>
                  <tr>
                    <th>Cỡ</th>
                    {measures.map(([key, label]) => (
                      <th key={key}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizes.map((s) => (
                    <tr key={s.id}>
                      <th>{s.code}</th>
                      {measures.map(([key, label]) => (
                        <td key={key} data-label={label}>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            aria-label={label + " cỡ " + s.code}
                            name={"measure/" + s.code + "/" + key}
                            defaultValue={
                              saved.find((r) => r.size === s.code)?.[key]
                            }
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Form>
        </>
      )}
    </section>
  );
}
function Images({ item, options }: { item: Item; options: Options }) {
  function fields(img?: Item["images"][number]) {
    return (
      <>
        <Field
          title="Mô tả ảnh"
          name="altText"
          defaultValue={img?.altText ?? item.name}
        />
        <Select title="Màu liên quan" name="colorId" value={img?.colorId ?? ""}>
          <option value="">Dùng chung</option>
          {choices(options.colors)}
        </Select>
        <Field
          title="Thứ tự"
          type="number"
          name="sortOrder"
          min="0"
          defaultValue={img?.sortOrder ?? item.images.length}
        />
      </>
    );
  }
  return (
    <section className="panel">
      <h2>Ảnh sản phẩm</h2>
      {item.images.map((img) => (
        <Form
          className="row"
          key={img.id}
          path={"admin/images/" + img.id}
          patch
          quiet
          label="Lưu ảnh"
        >
          <Image
            src={img.url}
            alt={img.altText}
            width={56}
            height={70}
            unoptimized
          />
          {fields(img)}
        </Form>
      ))}
      <Form
        path={"admin/products/" + item.id + "/images"}
        upload
        key={item.images.length}
        label="Tải ảnh lên"
        className="row"
      >
        <FilePicker />
        {fields()}
      </Form>
    </section>
  );
}
export async function ProductEditor({
  admin,
  user,
  productId,
}: {
  admin: AdminService;
  user: Account;
  productId: string;
}) {
  if (productId !== "new" && !z.uuid().safeParse(productId).success) notFound();
  const item =
    productId === "new"
      ? null
      : await admin.detail(user, productId).catch((e) => {
          if (e.code === "P2025") notFound();
          throw e;
        });
  const options = await admin.options(user);
  const path = "admin/products" + (item ? "/" + item.id : "");
  return (
    <>
      <Link href="/admin/products">← Danh sách sản phẩm</Link>
      <div className="toolbar">
        <h1>{item?.name ?? "Tạo sản phẩm"}</h1>
        {item && <span className="badge">{statusLabel[item.status]}</span>}
      </div>
      {!options.categories.length ? (
        <Link href="/admin/categories">Tạo danh mục đầu tiên →</Link>
      ) : (
        <section className="panel">
          <h2>Thông tin chung</h2>
          <Form
            path={path}
            patch={!!item}
            label={item ? "Lưu thông tin" : "Tạo bản nháp"}
          >
            <div className="cols">
              <Field
                title="Tên sản phẩm"
                name="name"
                defaultValue={item?.name}
              />
              <Field
                title="Đường dẫn"
                name="slug"
                placeholder="ao-so-mi"
                defaultValue={item?.slug}
              />
              <Select
                title="Danh mục"
                name="categoryId"
                value={item?.categoryId}
              >
                {options.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.isActive ? "" : " (đã ẩn)"}
                  </option>
                ))}
              </Select>
              <Field
                title="Giá chung (đồng)"
                name="priceVnd"
                inputMode="numeric"
                defaultValue={item?.priceVnd.toString()}
              />
              <Field
                title="Chất liệu"
                name="material"
                defaultValue={item?.material ?? ""}
              />
              <label>
                Mô tả
                <textarea
                  name="description"
                  defaultValue={item?.description ?? ""}
                />
              </label>
            </div>
          </Form>
        </section>
      )}
      {item && (
        <>
          <Variants item={item} options={options} />
          <Guide item={item} options={options} />
          <Images item={item} options={options} />
          <section className="panel">
            <h2>Hiển thị tại cửa hàng</h2>
            <p>
              {!item.category.isActive
                ? "Danh mục đang bị ẩn."
                : item.status === "ACTIVE"
                  ? "Hãy ẩn sản phẩm nếu cần thay đổi các kích cỡ đang bán."
                  : "Lưu từng phần trước khi mở bán. Cần có ảnh, biến thể và số đo tương ứng."}
            </p>
            <div className="toolbar">
              <Form
                path={path}
                patch
                label={item.status === "ACTIVE" ? "Ẩn sản phẩm" : "Mở bán"}
              >
                <input
                  type="hidden"
                  name="status"
                  value={item.status === "ACTIVE" ? "HIDDEN" : "ACTIVE"}
                />
              </Form>
              {item.status === "ACTIVE" && item.category.isActive && (
                <Link href={"/products/" + item.slug}>Xem tại cửa hàng →</Link>
              )}
            </div>
          </section>
        </>
      )}
    </>
  );
}
