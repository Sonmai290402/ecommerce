import { Field, Select } from "@/components/forms/Fields";
import { Form } from "@/components/forms/Form";
import AdminLayout from "@/components/layout/AdminLayout";
import Pagination from "../Pagination";
import { pageNo, requireWorkspace } from "../workspace";
import { heading, panel, panelHeading, rowForm } from "../styles";

export default async function Categories({
  searchParams,
}: PageProps<"/admin/categories">) {
  const { admin, user, tab } = await requireWorkspace("categories");
  const query = await searchParams;
  const page = { page: pageNo(query.page), pageSize: 12 };
  const data = await admin.categories(page, user);
  return (
    <AdminLayout user={user} tab={tab}>
      <h1 className={`${heading} mb-7`}>Danh mục</h1>
      <section className={panel}>
        <h2 className={panelHeading}>Thêm danh mục</h2>
        <Form
          path="admin/categories"
          label="Thêm danh mục"
          className={rowForm}
          clear
        >
          <Field title="Tên" name="name" />
          <Field title="Đường dẫn" name="slug" placeholder="ao-khoac" />
        </Form>
      </section>
      <section className={panel}>
        <h2 className={panelHeading}>Danh sách danh mục</h2>
        <p className="text-[14px] text-[#606060]">
          Ẩn danh mục sẽ ẩn tất cả sản phẩm bên trong khỏi cửa hàng.
        </p>
        {data.items.map((c) => (
          <Form
            path={"admin/categories/" + c.id}
            key={c.id}
            patch
            label="Lưu"
            quiet
            className={rowForm}
          >
            <Field title="Tên" name="name" defaultValue={c.name} />
            <Field title="Đường dẫn" name="slug" defaultValue={c.slug} />
            <Select title="Hiển thị" name="isActive" value={String(c.isActive)}>
              <option value="true">Công khai</option>
              <option value="false">Ẩn</option>
            </Select>
          </Form>
        ))}
        <Pagination data={data} />
      </section>
    </AdminLayout>
  );
}
