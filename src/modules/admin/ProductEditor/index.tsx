import { notFound } from "next/navigation";
import { z } from "zod";
import { requireWorkspace } from "../workspace";
import Editor from "./Editor";
export default async function ProductEditor({
  params,
}: {
  params?: PageProps<"/admin/products/[productId]">["params"];
}) {
  const { admin, user } = await requireWorkspace("products");
  const productId = (await params)?.productId;
  if (productId !== undefined && !z.uuid().safeParse(productId).success)
    notFound();
  const item =
    productId === undefined
      ? null
      : await admin.detail(user, productId).catch((e) => {
          if (e.code === "P2025") notFound();
          throw e;
        });
  const options = await admin.options(user);

  return <Editor item={item} options={options} />;
}
