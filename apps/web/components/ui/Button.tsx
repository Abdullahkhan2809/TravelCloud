import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-ink text-gold-soft hover:bg-black",
  accent: "bg-gold-soft text-ink hover:bg-gold",
  outline: "border border-ink/15 bg-white hover:bg-cream",
  ghost: "hover:bg-cream",
  danger: "border border-red-200 text-red-700 hover:bg-red-50",
};

export type Variant = keyof typeof VARIANTS;

// Shared by <Button> and by <Link>s that should look like buttons.
export function buttonClass(variant: Variant = "primary", size: "sm" | "md" = "md") {
  const pad = size === "sm" ? "px-4 py-2 text-sm" : "px-5 py-3";
  return `inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${pad} ${VARIANTS[variant]}`;
}

export default function Button({
  variant,
  size,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" }) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}
