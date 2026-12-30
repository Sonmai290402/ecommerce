"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FooterSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <section className="max-laptop:border-t max-laptop:border-inverse-foreground/15">
      <h2 className="font-semibold text-inverse-foreground laptop:mb-3 laptop:text-base">
        <span className="hidden laptop:inline">{title}</span>
        <Button
          type="button"
          variant="plain"
          size="auto"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="group min-h-14 w-full justify-between font-semibold laptop:hidden"
        >
          {title}
          <ChevronDown
            aria-hidden="true"
            className="size-5 transition-transform group-aria-expanded:rotate-180"
          />
        </Button>
      </h2>
      <div id={id} className={open ? "max-laptop:pb-5" : "max-laptop:hidden"}>
        {children}
      </div>
    </section>
  );
}
