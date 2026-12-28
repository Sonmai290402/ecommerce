import type { ComponentProps } from "react";

// Adapted from https://ui.shadcn.com/r/styles/new-york-v4/skeleton.json
export function Skeleton({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={`motion-safe:animate-pulse rounded-lg bg-neutral-100 ${className}`}
      {...props}
    />
  );
}
