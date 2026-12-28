import Products from "@/modules/admin/Products";

export default function Page(props: PageProps<"/admin/products">) {
  return <Products {...props} />;
}
