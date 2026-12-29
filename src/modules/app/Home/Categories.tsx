import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { CategoryCard } from "@/components/CategoryCard";
import { Skeleton } from "@/components/ui/skeleton";

export type HomeCategory = { slug: string; name: string; image: string };

export function Categories({
  items,
  onSelect,
}: {
  items?: HomeCategory[];
  onSelect?: (category: HomeCategory) => void;
}) {
  if (items?.length === 0) return null;
  const slide = "basis-1/3 pl-3 tablet:basis-1/4 tablet:pl-6 desktop:basis-1/6";
  const control = "static translate-y-0 tablet:size-9";
  return (
    <Carousel aria-labelledby="danh-muc" opts={{ align: "start" }}>
      <div className="mb-4 flex items-center justify-between gap-2 tablet:mb-8">
        <h2
          id="danh-muc"
          className="text-2xl font-bold tracking-tight tablet:text-[28px] tablet:leading-9"
        >
          Khám phá danh mục
        </h2>
        {items && (
          <div className="hidden gap-2 has-[:enabled]:flex">
            <CarouselPrevious className={control} aria-label="Danh mục trước" />
            <CarouselNext className={control} aria-label="Danh mục tiếp theo" />
          </div>
        )}
      </div>
      <CarouselContent className="-ml-3 touch-pan-y tablet:-ml-6">
        {items?.map((c) => (
          <CarouselItem key={c.slug} className={slide}>
            <CategoryCard
              name={c.name}
              image={c.image}
              href={
                onSelect
                  ? "#san-pham-moi"
                  : "/products?category=" + encodeURIComponent(c.slug)
              }
              onSelect={onSelect ? () => onSelect(c) : undefined}
            />
          </CarouselItem>
        )) ??
          Array.from({ length: 6 }, (_, i) => (
            <CarouselItem key={i} className={slide}>
              <Skeleton className="aspect-3/4" />
              <Skeleton className="mx-auto mt-2 h-5 w-1/2 tablet:mt-3 tablet:h-6" />
            </CarouselItem>
          ))}
      </CarouselContent>
    </Carousel>
  );
}
