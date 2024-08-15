import * as React from "react"
import * as SwitchPrimitives from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

const Switch = React.forwardRef(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "sb-peer sb-inline-flex sb-h-5 sb-w-9 sb-shrink-0 sb-cursor-pointer sb-items-center sb-rounded-full sb-border-2 sb-border-transparent sb-shadow-sm sb-transition-colors focus-visible:sb-outline-none focus-visible:sb-ring-2 focus-visible:sb-ring-zinc-950 focus-visible:sb-ring-offset-2 focus-visible:sb-ring-offset-white disabled:sb-cursor-not-allowed disabled:sb-opacity-50 data-[state=checked]:sb-bg-zinc-900 data-[state=unchecked]:sb-bg-zinc-200 dark:focus-visible:sb-ring-zinc-300 dark:focus-visible:sb-ring-offset-zinc-950 dark:data-[state=checked]:sb-bg-zinc-50 dark:data-[state=unchecked]:sb-bg-zinc-800",
      className
    )}
    {...props}
    ref={ref}>
    <SwitchPrimitives.Thumb
      className={cn(
        "sb-pointer-events-none sb-block sb-h-4 sb-w-4 sb-rounded-full sb-bg-white sb-shadow-lg sb-ring-0 sb-transition-transform data-[state=checked]:sb-translate-x-4 data-[state=unchecked]:sb-translate-x-0 dark:sb-bg-zinc-950"
      )} />
  </SwitchPrimitives.Root>
))
Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
