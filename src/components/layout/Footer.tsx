import { Suspense } from "react";
import { connection } from "next/server";
import { getCatalog } from "@/server/app.module";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FooterSection } from "./FooterSection";
import { SocialIcons } from "./SocialIcons";

async function FooterCategories() {
  await connection();
  const categories = process.env.DATABASE_URL
    ? await getCatalog()
        .then((catalog) => catalog.footerCategories())
        .catch(() => [])
    : [];
  if (!categories.length) return <Link href="/products">Tất cả sản phẩm</Link>;
  return (
    <ul className="space-y-2">
      {categories.map(({ slug, name }) => (
        <li key={slug}>
          <Link
            className="block w-fit max-laptop:py-1"
            href={{ pathname: "/products", query: { category: slug } }}
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const help = [
  [
    "Hướng dẫn mua hàng",
    "Chọn sản phẩm, màu sắc và kích cỡ, sau đó thêm vào giỏ. Kiểm tra số lượng và tổng tiền trong giỏ trước khi đăng nhập để đặt hàng.",
  ],
  [
    "Chính sách giao hàng",
    "YOLO giao hàng toàn quốc. Phí giao hàng được hiển thị trong giỏ hàng. Bạn thanh toán cho người giao hàng khi nhận đơn.",
  ],
  [
    "Chính sách đổi trả",
    "Nếu cần đổi hoặc trả hàng, hãy liên hệ bộ phận hỗ trợ của YOLO và cung cấp mã đơn hàng cùng thông tin sản phẩm cần đổi trả.",
  ],
];

export function Footer() {
  return (
    <footer className="bg-inverse font-store text-sm leading-5 text-inverse-foreground/80 [&_a]:transition-colors [&_a:hover]:text-inverse-foreground">
      <div className="mx-auto w-[calc(100%-2rem)] max-w-[1232px] py-8 laptop:py-14">
        <div className="grid laptop:grid-cols-4 laptop:gap-8">
          <div className="max-laptop:pb-6">
            <Link
              href="/"
              className="inline-block text-2xl leading-tight font-extrabold tracking-tight text-inverse-foreground laptop:text-[32px]"
            >
              YOLO
            </Link>
            <p className="mt-3 laptop:mt-4">
              Thương hiệu thời trang tối giản Việt Nam, đồng hành cùng phong
              cách sống hiện đại
              <span className="max-laptop:hidden"> và chuyển động</span> mỗi
              ngày.
            </p>
          </div>
          <FooterSection title="Danh mục" defaultOpen>
            <Suspense
              fallback={
                <Skeleton className="h-5 w-24 bg-inverse-foreground/20" />
              }
            >
              <FooterCategories />
            </Suspense>
          </FooterSection>
          <FooterSection title="Hỗ trợ khách hàng">
            <ul className="space-y-2">
              {help.map(([title, description]) => (
                <li key={title}>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        type="button"
                        variant="plain"
                        size="auto"
                        className="block text-left font-normal whitespace-normal hover:text-inverse-foreground max-laptop:py-1"
                      >
                        {title}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="font-store">
                      <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription className="leading-6">
                          {description}
                        </DialogDescription>
                      </DialogHeader>
                    </DialogContent>
                  </Dialog>
                </li>
              ))}
              <li>
                <Link className="block max-laptop:py-1" href="/account/orders">
                  Tra cứu đơn hàng
                </Link>
              </li>
            </ul>
          </FooterSection>
          <FooterSection title="Liên hệ">
            <address className="space-y-2 not-italic">
              <p>
                Điện thoại: <a href="tel:19006868">1900 6868</a>
              </p>
              <p>
                Email: <a href="mailto:cskh@yolo.vn">cskh@yolo.vn</a>
              </p>
              <p>Địa chỉ: 128 Nguyễn Trãi, Quận 1, TP. Hồ Chí Minh</p>
            </address>
            <div className="mt-4 hidden laptop:block">
              <SocialIcons />
            </div>
          </FooterSection>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-inverse-foreground/10 pt-6 text-xs laptop:mt-12 laptop:text-sm">
          <p>© 2026 YOLO. Bảo lưu mọi quyền.</p>
          <span className="max-laptop:hidden">Thời trang cơ bản Việt Nam</span>
          <div className="laptop:hidden">
            <SocialIcons />
          </div>
        </div>
      </div>
    </footer>
  );
}
