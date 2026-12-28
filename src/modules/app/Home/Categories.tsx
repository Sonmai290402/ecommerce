import { CategoryCard } from "@/components/CategoryCard";

export type HomeCategory = { slug: string; name: string; image: string };

export function Categories({
  items,
  onSelect,
}: {
  items: HomeCategory[];
  onSelect?: (category: HomeCategory) => void;
}) {
  return (
    <section aria-labelledby="danh-muc">
      <h2
        id="danh-muc"
        className="mb-4 text-2xl font-bold tracking-tight tablet:mb-8 tablet:text-[28px] tablet:leading-9"
      >
        Khám phá danh mục
      </h2>
      <div className="grid snap-x grid-flow-col auto-cols-[30%] gap-3 overflow-x-auto max-tablet:-mr-4 max-tablet:pr-4 max-tablet:[scrollbar-width:none] tablet:auto-cols-[calc((100%-4.5rem)/4)] tablet:gap-6 desktop:auto-cols-[calc((100%-7.5rem)/6)]">
        {items.map((c) => (
          <CategoryCard
            key={c.slug}
            name={c.name}
            image={c.image}
            href={
              onSelect
                ? "#san-pham-moi"
                : "/products?category=" + encodeURIComponent(c.slug)
            }
            onSelect={onSelect ? () => onSelect(c) : undefined}
          />
        ))}
      </div>
    </section>
  );
}
