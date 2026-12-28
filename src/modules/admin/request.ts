import { useRouter } from "next/navigation";

export function useAdminRequest() {
  const router = useRouter();
  return async function request(
    path: string,
    body: FormData | object,
    method = "POST",
  ) {
    const multipart = body instanceof FormData;
    const res = await fetch("/api/v1/admin/" + path, {
      method,
      headers: {
        "X-YOLO-Request": "1",
        ...(multipart ? {} : { "Content-Type": "application/json" }),
      },
      body: multipart ? body : JSON.stringify(body),
    });
    if (res.status === 401) router.replace("/login");
    const data = await res.json().catch(() => null);
    if (!res.ok || !data)
      throw new Error(data?.message || "Không thể lưu. Vui lòng thử lại.");
    return data;
  };
}
export function message(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : "Không thể kết nối. Vui lòng thử lại.";
}
