import { requireWorkspace } from "../workspace";

export default async function Orders() {
  await requireWorkspace("orders");
  return null;
}
