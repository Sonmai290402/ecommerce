import { Toaster } from "@/components/ui/sonner";
import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/be-vietnam-pro/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "YOLO · Trang phục hằng ngày",
  description: "Khám phá mẫu áo, màu sắc và kích cỡ tại YOLO.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body className="flex min-h-dvh flex-col leading-[1.55] dark:bg-white dark:text-neutral-900 **:focus-visible:outline-2 **:focus-visible:outline-offset-3 **:focus-visible:outline-primary">
        {children}
        <Toaster
          position="top-right"
          theme="light"
          richColors
          closeButton
          containerAriaLabel="Thông báo"
          toastOptions={{
            closeButtonAriaLabel: "Đóng thông báo",
            className: "font-store pointer-events-auto",
          }}
        />
      </body>
    </html>
  );
}
