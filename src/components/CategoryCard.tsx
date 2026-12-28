import Image from "next/image";
import Link from "next/link";

type Props = {
  name: string;
  image: string;
  href: string;
  onSelect?: () => void;
};

export function CategoryCard({ name, image, href, onSelect }: Props) {
  return (
    <Link
      href={href}
      onClick={onSelect}
      className="group block min-w-0 snap-start text-center text-sm font-medium hover:text-primary tablet:text-base"
    >
      <div className="aspect-3/4 overflow-hidden rounded-lg bg-surface">
        <Image
          src={image}
          alt=""
          width={360}
          height={480}
          unoptimized
          className="size-full object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
        />
      </div>
      <span className="mt-2 block tablet:mt-3">{name}</span>
    </Link>
  );
}
