import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    (<input
      type={type}
      className={cn(
        "sb-flex sb-h-9 sb-w-full sb-rounded-md sb-border sb-border-zinc-200 sb-bg-transparent sb-px-3 sb-py-1 sb-text-sm sb-shadow-sm sb-transition-colors file:sb-border-0 file:sb-bg-transparent file:sb-text-sm file:sb-font-medium placeholder:sb-text-zinc-500 focus-visible:sb-outline-none focus-visible:sb-ring-1 focus-visible:sb-ring-zinc-950 disabled:sb-cursor-not-allowed disabled:sb-opacity-50 dark:sb-border-zinc-800 dark:placeholder:sb-text-zinc-400 dark:focus-visible:sb-ring-zinc-300",
        className
      )}
      ref={ref}
      {...props} />)
  );
})
Input.displayName = "Input"

export { Input }
