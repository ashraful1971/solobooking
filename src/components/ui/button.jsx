import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "sb-inline-flex sb-items-center sb-justify-center sb-whitespace-nowrap sb-rounded-md sb-text-sm sb-font-medium sb-transition-colors focus-visible:sb-outline-none focus-visible:sb-ring-1 focus-visible:sb-ring-zinc-950 disabled:sb-pointer-events-none disabled:sb-opacity-50 dark:focus-visible:sb-ring-zinc-300",
  {
    variants: {
      variant: {
        default:
          "sb-bg-zinc-900 sb-text-zinc-50 sb-shadow hover:sb-bg-zinc-900/90 dark:sb-bg-zinc-50 dark:sb-text-zinc-900 dark:hover:sb-bg-zinc-50/90",
        destructive:
          "sb-bg-red-500 sb-text-zinc-50 sb-shadow-sm hover:sb-bg-red-500/90 dark:sb-bg-red-900 dark:sb-text-zinc-50 dark:hover:sb-bg-red-900/90",
        outline:
          "sb-border sb-border-zinc-200 sb-bg-white sb-shadow-sm hover:sb-bg-zinc-100 hover:sb-text-zinc-900 dark:sb-border-zinc-800 dark:sb-bg-zinc-950 dark:hover:sb-bg-zinc-800 dark:hover:sb-text-zinc-50",
        secondary:
          "sb-bg-zinc-100 sb-text-zinc-900 sb-shadow-sm hover:sb-bg-zinc-100/80 dark:sb-bg-zinc-800 dark:sb-text-zinc-50 dark:hover:sb-bg-zinc-800/80",
        ghost: "hover:sb-bg-zinc-100 hover:sb-text-zinc-900 dark:hover:sb-bg-zinc-800 dark:hover:sb-text-zinc-50",
        link: "sb-text-zinc-900 sb-underline-offset-4 hover:sb-underline dark:sb-text-zinc-50",
      },
      size: {
        default: "sb-h-9 sb-px-4 sb-py-2",
        sm: "sb-h-8 sb-rounded-md sb-px-3 sb-text-xs",
        lg: "sb-h-10 sb-rounded-md sb-px-8",
        icon: "sb-h-9 sb-w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    (<Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props} />)
  );
})
Button.displayName = "Button"

export { Button, buttonVariants }
