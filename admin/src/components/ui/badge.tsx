import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "bronze" | "gold" | "blue" | "outline" | "success" | "danger";
  className?: string;
}) {
  const styles = {
    default: "bg-[#D44725] text-[#EAE1D5]",
    bronze: "bg-[#E7CBB4] text-[#0D0A0C] border border-[#CE936D]",
    gold: "bg-[#CE936D]/20 text-[#39303C] border border-[#CE936D]",
    blue: "bg-[#6B94B6]/20 text-[#0D0A0C] border border-[#6B94B6]/40",
    outline: "border border-[#CE936D] text-[#39303C]",
    success: "bg-emerald-950/10 text-emerald-900 border border-emerald-900/20",
    danger: "bg-red-950/10 text-red-900 border border-red-900/20",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 text-[10px] uppercase tracking-[0.16em] font-medium",
        styles,
        className
      )}
    >
      {children}
    </span>
  );
}
