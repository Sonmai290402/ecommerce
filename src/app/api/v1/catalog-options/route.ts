import { catalogResponse } from "@/server/http";
import { connection } from "next/server";
import { shippingFee } from "@/server/cart";
export async function GET() {
  await connection();
  return catalogResponse(async (catalog) => ({
    ...(await catalog.options()),
    shippingFeeVnd: String(shippingFee()),
  }));
}
