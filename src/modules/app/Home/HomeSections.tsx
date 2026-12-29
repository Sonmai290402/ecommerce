"use client";
import { Button } from "@/components/ui/button";

import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";
import { useCatalog, type Listing, type Options } from "../Products/useCatalog";
import { Categories } from "./Categories";
import { Collections } from "./Collections";
import { NewProducts, type Selection } from "./NewProducts";
import { Recommendations } from "./Recommendations";
import {
  isSampleCatalog,
  previewCategories,
  previewImage,
  previewProducts,
} from "../preview";

const sections =
  "mx-auto mt-8 grid max-w-[1232px] grid-cols-1 gap-8 laptop:mt-18 laptop:gap-18";

export function HomeSections() {
  const [selection, setSelection] = useState<Selection>("Tất cả");
  const options = useCatalog<Options>("catalog-options");
  const listing = useCatalog<Listing>("products?sort=newest&pageSize=16");
  const failure = listing.error || options.error;
  if (failure)
    return (
      <div className="mt-10 text-center" role="alert">
        {failure}{" "}
        <Button
          variant="plain"
          size="auto"
          type="button"
          className="font-medium text-primary"
          onClick={() => {
            listing.retry();
            options.retry();
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  if (!listing.data || !options.data)
    return (
      <div className={sections} aria-busy="true">
        <Categories />
        <div>
          <div className="mb-4 flex h-24 items-center justify-between tablet:mb-8 laptop:h-[61px]">
            <Skeleton className="h-8 w-1/2 max-w-64" />
            <Skeleton className="h-5 w-24" />
          </div>
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    );

  const { items, total } = listing.data;
  const preview = isSampleCatalog(items);
  const products = preview ? previewProducts : items;
  const categories = (
    preview ? previewCategories : options.data.categories
  ).map((category) => ({
    ...category,
    name:
      "parent" in category
        ? category.parent + " / " + category.name
        : category.name,
    image:
      products.find((item) => item.category.slug === category.slug)?.images[0]
        ?.url ?? previewImage,
  }));
  const fee = options.data.shippingFeeVnd;
  return (
    <div className={sections}>
      <Categories
        items={categories}
        onSelect={preview ? setSelection : undefined}
      />
      <NewProducts
        products={products}
        fee={fee}
        selection={preview ? selection : "Tất cả"}
        onSelect={setSelection}
        preview={preview}
      />
      {preview && <Collections onSelect={setSelection} />}
      <Recommendations
        products={products.slice(8)}
        total={(preview ? products.length : total) - 8}
        fee={fee}
        preview={preview}
      />
    </div>
  );
}
