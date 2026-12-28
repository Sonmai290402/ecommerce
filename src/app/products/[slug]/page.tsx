import ProductDetail from "@/modules/app/ProductDetail";

export default function Page(props: PageProps<"/products/[slug]">) {
  return <ProductDetail {...props} />;
}
