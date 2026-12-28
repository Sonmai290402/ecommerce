import { Suspense } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import Loading from "@/modules/admin/Loading";

export const metadata = { title: "YOLO · Quản trị cửa hàng" };

export default function Layout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminLayout>{children}</AdminLayout>
    </Suspense>
  );
}
