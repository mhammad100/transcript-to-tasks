import type { ComponentProps } from "react";

const variants = {
  primary: "bg-highlight text-on-highlight hover:bg-highlight-hover",
  secondary: "border border-border bg-surface hover:bg-subtle",
  danger: "bg-danger text-surface",
  quietDanger: "text-danger hover:bg-danger-subtle",
};

export const buttonClass = (variant: keyof typeof variants = "primary") =>
  `inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-control px-4 text-label font-semibold transition-colors disabled:opacity-50 ${variants[variant]}`;

export function Button({
  variant,
  ...props
}: Omit<ComponentProps<"button">, "className"> & {
  variant?: keyof typeof variants;
}) {
  return <button type="button" className={buttonClass(variant)} {...props} />;
}

export function IconButton({
  label,
  isCompact,
  className = "",
  ...props
}: ComponentProps<"button"> & { label: string; isCompact?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid shrink-0 place-items-center rounded-control transition-colors ${
        isCompact ? "size-8" : "size-10"
      } ${className}`}
      {...props}
    />
  );
}
