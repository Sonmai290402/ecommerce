import Inventory from "@/modules/admin/Inventory";

export default function Page(props: PageProps<"/admin/inventory">) {
  return <Inventory {...props} />;
}
