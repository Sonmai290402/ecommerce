import ProductEditor from "@/modules/admin/ProductEditor";

export default function Page(props: PageProps<"/admin/products/[productId]">) {
  return <ProductEditor params={props.params} />;
}
