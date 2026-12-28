import Orders from "@/modules/admin/Orders";

export default function Page(props: PageProps<"/admin/orders">) {
  return <Orders {...props} />;
}
