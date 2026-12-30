import { Button } from "@/components/ui/button";
import Image from "next/image";
import { previewImage, type Audience } from "../preview";

export function Collections({
  onSelect,
}: {
  onSelect: (audience: Audience) => void;
}) {
  return (
    <section
      aria-label="Bộ sưu tập"
      className="grid gap-4 tablet:grid-cols-2 tablet:gap-6"
    >
      {(["Nam", "Nữ"] as const).map((audience) => (
        <a
          key={audience}
          href="#san-pham-moi"
          onClick={() => onSelect(audience)}
          className="group relative isolate flex aspect-4/3 flex-col items-start justify-end gap-2 overflow-hidden rounded-xl bg-muted p-4 tablet:gap-4 laptop:p-8"
        >
          <Image
            src={previewImage}
            alt=""
            fill
            unoptimized
            className="-z-20 object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-overlay/65 to-transparent to-70%" />
          <h2 className="text-2xl font-bold tracking-tight text-overlay-foreground laptop:text-[32px] laptop:leading-10">
            Thời trang {audience.toLowerCase()}
          </h2>
          <Button
            asChild
            variant="plain"
            size="auto"
            className="min-h-11 rounded-lg bg-background px-6 group-hover:text-primary"
          >
            <span>Khám phá ngay</span>
          </Button>
        </a>
      ))}
    </section>
  );
}
