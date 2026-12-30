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
    <Breadcrumb className="mb-2 laptop:mb-4">
      <BreadcrumbList className="text-xs text-muted-foreground tablet:text-sm [&_a:hover]:text-primary [&_[aria-current=page]]:font-medium [&_[aria-current=page]]:text-foreground">
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/">Trang chủ</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="text-muted-foreground/70">
          /
        </BreadcrumbSeparator>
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
            <BreadcrumbSeparator className="text-muted-foreground/70">
              /
            </BreadcrumbSeparator>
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
            <BreadcrumbSeparator className="text-muted-foreground/70">
              /
            </BreadcrumbSeparator>
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage>{product}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
