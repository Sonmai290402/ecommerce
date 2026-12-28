import { requireWorkspace } from "../workspace";
import ColorList from "./ColorList";
export default async function Colors() {
  const { admin, user } = await requireWorkspace("colors");
  const { colors } = await admin.options(user);
  return <ColorList initial={colors} />;
}
