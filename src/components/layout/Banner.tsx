import { Button } from "@/components/ui/button";
import Image from "next/image";

export function Banner() {
  return (
    <section
      aria-label="Bộ sưu tập nổi bật"
      className="relative isolate mx-[calc(50%-50cqw)] overflow-hidden bg-muted tablet:flex tablet:min-h-[clamp(340px,38.33vw,640px)] tablet:items-center"
    >
      <Image
        src="/demo/campaign.webp"
        width={1254}
        height={658}
        alt="Áo thun đỏ rượu và trắng phối cùng quần dáng suông"
        className="aspect-[13/10] w-full object-cover object-[80%_top] tablet:absolute tablet:inset-y-0 tablet:right-0 tablet:-z-20 tablet:h-full tablet:w-4/5 tablet:object-right-top"
        preload
        unoptimized
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 hidden bg-linear-to-r from-banner via-banner-shade via-45% to-transparent to-68% tablet:block"
      />
      <div className="mx-auto w-[calc(100%-2rem)] max-w-[1232px] py-6 tablet:w-[86%] tablet:py-10">
        <h1 className="text-[32px] leading-normal font-bold tracking-[-0.035em] tablet:text-[clamp(36px,3.9vw,56px)]">
          MẶC CHẤT
          <br />
          SỐNG RIÊNG
        </h1>
        <p className="mt-3 max-w-52 text-sm leading-5 text-foreground/80 tablet:mt-5 tablet:max-w-[46%] tablet:text-base">
          Những thiết kế tối giản cho mọi chuyển động mỗi ngày.
        </p>
        <Button
          asChild
          size="auto"
          className="mt-3 flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-dark tablet:mt-5 tablet:w-45"
        >
          <a href="#san-pham-moi">Khám phá ngay</a>
        </Button>
      </div>
    </section>
  );
}
