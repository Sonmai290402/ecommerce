import { requireWorkspace } from "../workspace";
import Manager from "../Categories/Manager";
export default async function Collections() {
  const { admin, user } = await requireWorkspace("collections");
  return (
    <Manager
      kind="collections"
      rows={await admin.groups(user, "collections")}
    />
  );
}
