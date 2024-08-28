import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "sb-inline-flex sb-h-9 sb-items-center sb-justify-center sb-rounded-lg sb-bg-zinc-100 sb-p-1 sb-text-zinc-500 dark:sb-bg-zinc-800 dark:sb-text-zinc-400",
      className
    )}
    {...props} />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "sb-inline-flex sb-items-center sb-justify-center sb-whitespace-nowrap sb-rounded-md sb-px-3 sb-py-1 sb-text-sm sb-font-medium sb-ring-offset-white sb-transition-all focus-visible:sb-outline-none focus-visible:sb-ring-2 focus-visible:sb-ring-zinc-950 focus-visible:sb-ring-offset-2 disabled:sb-pointer-events-none disabled:sb-opacity-50 data-[state=active]:sb-bg-white data-[state=active]:sb-text-zinc-950 data-[state=active]:sb-shadow dark:sb-ring-offset-zinc-950 dark:focus-visible:sb-ring-zinc-300 dark:data-[state=active]:sb-bg-zinc-950 dark:data-[state=active]:sb-text-zinc-50",
      className
    )}
    {...props} />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "sb-mt-2 sb-ring-offset-white focus-visible:sb-outline-none focus-visible:sb-ring-2 focus-visible:sb-ring-zinc-950 focus-visible:sb-ring-offset-2 dark:sb-ring-offset-zinc-950 dark:focus-visible:sb-ring-zinc-300",
      className
    )}
    {...props} />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
