import { getCatalog } from "./app.module";
import { databaseErrorInfo } from "./database";
import type { CatalogService } from "./catalog";

type CatalogReader = Pick<CatalogService, "list" | "find" | "options">;

export async function catalogResponse(
  read: (service: CatalogReader) => Promise<unknown>,
) {
  try {
    const preview =
      process.env.NODE_ENV === "development" &&
      process.env.APP_ENV !== "production" &&
      !process.env.DATABASE_URL;
    const catalog = preview
      ? (await import("./preview")).previewCatalog
      : await getCatalog();
    const data = await read(catalog);
    if (data === null) {
      return Response.json(
        { code: "NOT_FOUND", message: "Không tìm thấy sản phẩm." },
        { status: 404 },
      );
    }
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (preview) headers.set("X-Catalog-Source", "preview");
    return Response.json(data, { headers });
  } catch (error) {
    console.error("Không thể đọc danh mục", databaseErrorInfo(error));
    return Response.json(
      { code: "UNAVAILABLE", message: "Tạm thời không thể tải sản phẩm." },
      { status: 503 },
    );
  }
}
