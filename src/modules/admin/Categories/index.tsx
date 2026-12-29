import { requireWorkspace } from "../workspace";
import Manager from "./Manager";
export default async function Categories() {
  const { admin, user } = await requireWorkspace("categories");
  return (
    <Manager kind="categories" rows={await admin.groups(user, "categories")} />
  );
}
