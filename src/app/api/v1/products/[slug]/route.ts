import { catalogResponse } from "@/server/http";

export async function GET(_: Request, context: RouteContext<"/api/v1/products/[slug]">) {
  const { slug } = await context.params;
  return catalogResponse((service) => service.find(slug));
}
