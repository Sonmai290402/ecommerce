import { requireWorkspace } from "../workspace";

export default async function Overview() {
  await requireWorkspace("overview");
  return null;
}
