import { catalogResponse } from "@/server/http";
import { filters } from "@/server/filters";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const page = Number(query.get("page") ?? 1);
  const pageSize = Number(query.get("pageSize") ?? 24);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 1000000 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    return Response.json(
      { code: "INVALID_PAGE", message: "Phân trang không hợp lệ." },
      { status: 400 },
    );
  }
  const result = filters.safeParse(
    Object.fromEntries([...query].filter(([, value]) => value !== "")),
  );
  if (!result.success)
    return Response.json(
      {
        code: "INVALID_FILTER",
        message: "Kiểm tra lại khoảng giá và điều kiện lọc.",
      },
      { status: 400 },
    );
  return catalogResponse((service) =>
    service.list(page, pageSize, result.data),
  );
}
