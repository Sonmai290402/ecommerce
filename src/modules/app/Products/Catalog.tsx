"use client";

import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ProductDetailSkeleton } from "@/components/product/ProductSkeleton";
import type { Product } from "@/server/catalog";
import { storefront } from "../storefront";
import { ProductBreadcrumb } from "./ProductBreadcrumb";
import { ProductView } from "./ProductView";
import { ProductListing } from "./Listing";
import { ListingSkeleton } from "./ListingSkeleton";
import { useCatalog, type Options } from "./useCatalog";

function Detail({ slug, fee }: { slug: string; fee: string }) {
  const query = useSearchParams();
  const { data, error, retry } = useCatalog<Product>(
    "products/" + encodeURIComponent(slug),
  );
  return (
    <>
      <ProductBreadcrumb
        category={data?.category.name}
        categorySlug={data?.category.slug}
        product={data?.name}
      />
      {error ? (
        <div role="alert">
          {error}{" "}
          <Button variant="outline" size="form" type="button" onClick={retry}>
            Thử lại
          </Button>
        </div>
      ) : data ? (
        <ProductView
          key={query.toString()}
          item={data}
          requested={query.get("color")?.toUpperCase()}
          variantId={query.get("variant") ?? undefined}
          fee={fee}
        />
      ) : (
        <ProductDetailSkeleton />
      )}
    </>
  );
}

export function Catalog({ slug }: { slug?: string }) {
  const { data, error, retry } = useCatalog<Options>("catalog-options");
  if (error)
    return (
      <div role="alert">
        {error}{" "}
        <Button variant="outline" size="form" type="button" onClick={retry}>
          Thử lại
        </Button>
      </div>
    );
  if (!data) return slug ? <ProductDetailSkeleton /> : <ListingSkeleton />;
  return (
    <div className={storefront}>
      {slug ? (
        <Detail slug={slug} fee={data.shippingFeeVnd} />
      ) : (
        <ProductListing options={data} />
      )}
    </div>
  );
}
