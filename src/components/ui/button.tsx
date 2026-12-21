import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0 select-none",
  {
    variants: {
      variant: {
        primary: "bg-forest-800 text-white shadow-card hover:bg-forest-900 hover:shadow-pop active:bg-forest-950",
        accent: "bg-leaf-400 text-forest-950 shadow-card hover:bg-leaf-300 hover:shadow-pop",
        secondary: "bg-forest-50 text-forest-800 hover:bg-forest-100 border border-forest-100",
        outline: "border border-line-strong bg-paper text-ink hover:border-forest-300 hover:bg-forest-50/60 hover:text-forest-900",
        ghost: "text-ink-soft hover:bg-forest-50 hover:text-forest-800",
        danger: "bg-[#a63a2c] text-white hover:bg-[#8f2a1f] shadow-card",
        link: "text-forest-700 underline-offset-4 hover:underline px-0 h-auto active:scale-100",
      },
      size: {
        sm: "h-9 px-3.5",
        md: "h-11 px-4 md:h-10",
        lg: "h-12 px-6 text-[15px] md:h-11",
        icon: "h-11 w-11 md:h-10 md:w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild, loading, children, disabled, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      type={asChild ? undefined : (type ?? "button")}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
});
