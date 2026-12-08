import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-xs uppercase tracking-[0.18em] font-medium transition-all duration-300 ease-out hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D44725] disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#D44725] text-[#EAE1D5] hover:bg-[#B83A1C] border border-[#D44725]",
        charcoal:
          "bg-[#0D0A0C] text-[#EAE1D5] hover:bg-[#39303C] border border-[#0D0A0C]",
        ivory:
          "bg-[#EAE1D5] text-[#0D0A0C] hover:bg-white border border-[#EAE1D5]",
        bronze:
          "bg-[#CE936D] text-[#0D0A0C] hover:bg-[#B87D58] border border-[#CE936D]",
        blue:
          "bg-[#6B94B6] text-[#0D0A0C] hover:bg-[#577E9F] border border-[#6B94B6]",
        outline:
          "border border-[#0D0A0C] bg-transparent text-[#0D0A0C] hover:bg-[#0D0A0C] hover:text-[#EAE1D5]",
        ghost:
          "text-[#0D0A0C] hover:bg-[#E7CBB4]/60 hover:text-[#D44725]",
        danger: "bg-red-700 text-white hover:bg-red-800 border border-red-700",
      },
      size: {
        default: "h-11 px-6",
        sm: "h-9 px-4 text-[11px]",
        lg: "h-13 px-8 text-xs",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

/**
 * Button look for links: <Link href="/shop" className={buttonStyles()}>.
 * Use this instead of a <Button> inside a <Link>, which gives keyboard users
 * two tab stops for one action.
 */
export function buttonStyles({
  variant,
  size,
  className,
}: VariantProps<typeof buttonVariants> & { className?: string } = {}) {
  return cn(buttonVariants({ variant, size, className }));
}
