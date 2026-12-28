import type { ComponentProps, ReactNode } from "react";
import { fieldLabel, fieldControl } from "./styles";
export function Field({
  title,
  ...props
}: ComponentProps<"input"> & { title: string }) {
  return (
    <label className={fieldLabel}>
      {title}
      <input
        {...props}
        className={`${fieldControl} ${props.className ?? ""}`}
      />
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
    <label className={fieldLabel}>
      {title}
      <select className={fieldControl} name={name} defaultValue={value}>
        {children}
      </select>
    </label>
  );
}
