import type { ReactNode } from "react";

export const fieldClass =
  "block w-full rounded-control bg-surface px-3 text-label ring-1 ring-border ring-inset placeholder:text-muted pointer-coarse:text-body";

export const inputClass = `${fieldClass} h-8 pointer-coarse:h-10`;

export const legendClass = "mb-1 block text-label font-semibold";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={legendClass}>{label}</span>
      {children}
    </label>
  );
}

export function FormError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-control bg-danger-subtle px-3 py-2 text-label text-danger"
    >
      {children}
    </p>
  );
}
