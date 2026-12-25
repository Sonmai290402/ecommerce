import type { ComponentProps, ReactNode } from "react";
export function Field({
  title,
  ...props
}: ComponentProps<"input"> & { title: string }) {
  return (
    <label>
      {title}
      <input {...props} />
    </label>
  );
}
export function Select({
  title,
  name,
  value,
  children,
}: {
  title: string;
  name: string;
  value?: string;
  children: ReactNode;
}) {
  return (
    <label>
      {title}
      <select name={name} defaultValue={value}>
        {children}
      </select>
    </label>
  );
}
