import * as React from "react"

import { cn } from "@/lib/utils"

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  return (
    (<textarea
      className={cn(
        "sb-flex sb-min-h-[60px] sb-w-full sb-rounded-md sb-border sb-border-zinc-200 sb-bg-transparent sb-px-3 sb-py-2 sb-text-sm sb-shadow-sm placeholder:sb-text-zinc-500 focus-visible:sb-outline-none focus-visible:sb-ring-1 focus-visible:sb-ring-zinc-950 disabled:sb-cursor-not-allowed disabled:sb-opacity-50 dark:sb-border-zinc-800 dark:placeholder:sb-text-zinc-400 dark:focus-visible:sb-ring-zinc-300",
        className
      )}
      ref={ref}
      {...props} />)
  );
})
Textarea.displayName = "Textarea"

export { Textarea }
