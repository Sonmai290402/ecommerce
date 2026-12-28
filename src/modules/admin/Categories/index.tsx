import { requireWorkspace } from "../workspace";

export default async function Categories() {
  await requireWorkspace("categories");
  return null;
}
