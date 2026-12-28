import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

type Props = {
  category?: string;
  categorySlug?: string;
  product?: string;
};

export function ProductBreadcrumb({ category, categorySlug, product }: Props) {
  return (
    <Breadcrumb className="mb-4 tablet:mb-7">
      <BreadcrumbList className="text-xs text-[#666] tablet:text-[13px] [&_a:hover]:text-primary">
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/">Trang chủ</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          {category || product ? (
            <BreadcrumbLink asChild>
              <Link href="/products">Sản phẩm</Link>
            </BreadcrumbLink>
          ) : (
            <BreadcrumbPage>Sản phẩm</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {category && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {product && categorySlug ? (
                <BreadcrumbLink asChild>
                  <Link
                    href={{
                      pathname: "/products",
                      query: { category: categorySlug },
                    }}
                  >
                    {category}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{category}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </>
        )}
        {product && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage>{product}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
