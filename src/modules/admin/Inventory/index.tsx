import { requireWorkspace } from "../workspace";

export default async function Inventory() {
  await requireWorkspace("inventory");
  return null;
}
