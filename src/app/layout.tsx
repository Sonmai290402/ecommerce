import type { Metadata } from "next";
import { BasketProvider } from "./shop/basket";
import { Header, Footer } from "./shop/ui";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/be-vietnam-pro/800.css";
import "./globals.css";
import "./shop.css";

export const metadata: Metadata = {
  title: "FORM · Trang phục hằng ngày",
  description: "Khám phá mẫu áo, màu sắc và kích cỡ tại FORM.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body>
        <BasketProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </BasketProvider>
      </body>
    </html>
  );
}
