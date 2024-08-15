import * as React from "react"
import * as SheetPrimitive from "@radix-ui/react-dialog"
import { Cross2Icon } from "@radix-ui/react-icons"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const Sheet = SheetPrimitive.Root

const SheetTrigger = SheetPrimitive.Trigger

const SheetClose = SheetPrimitive.Close

const SheetPortal = SheetPrimitive.Portal

const SheetOverlay = React.forwardRef(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    className={cn(
      "sb-fixed sb-inset-0 sb-z-50 sb-bg-black/80 sb- data-[state=open]:sb-animate-in data-[state=closed]:sb-animate-out data-[state=closed]:sb-fade-out-0 data-[state=open]:sb-fade-in-0",
      className
    )}
    {...props}
    ref={ref} />
))
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName

const sheetVariants = cva(
  "sb-fixed sb-z-50 sb-gap-4 sb-bg-white sb-p-6 sb-shadow-lg sb-transition sb-ease-in-out data-[state=closed]:sb-duration-300 data-[state=open]:sb-duration-500 data-[state=open]:sb-animate-in data-[state=closed]:sb-animate-out dark:sb-bg-zinc-950",
  {
    variants: {
      side: {
        top: "sb-inset-x-0 sb-top-0 sb-border-b data-[state=closed]:sb-slide-out-to-top data-[state=open]:sb-slide-in-from-top",
        bottom:
          "sb-inset-x-0 sb-bottom-0 sb-border-t data-[state=closed]:sb-slide-out-to-bottom data-[state=open]:sb-slide-in-from-bottom",
        left: "sb-inset-y-0 sb-left-0 sb-h-full sb-w-3/4 sb-border-r data-[state=closed]:sb-slide-out-to-left data-[state=open]:sb-slide-in-from-left sm:sb-max-w-sm",
        right:
          "sb-inset-y-0 sb-right-0 sb-h-full sb-w-3/4 sb-border-l data-[state=closed]:sb-slide-out-to-right data-[state=open]:sb-slide-in-from-right sm:sb-max-w-sm",
      },
    },
    defaultVariants: {
      side: "right",
    },
  }
)

const SheetContent = React.forwardRef(({ side = "right", className, children, ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay />
    <SheetPrimitive.Content ref={ref} className={cn(sheetVariants({ side }), className)} {...props}>
      <SheetPrimitive.Close
        className="sb-absolute sb-right-4 sb-top-4 sb-rounded-sm sb-opacity-70 sb-ring-offset-white sb-transition-opacity hover:sb-opacity-100 focus:sb-outline-none focus:sb-ring-2 focus:sb-ring-zinc-950 focus:sb-ring-offset-2 disabled:sb-pointer-events-none data-[state=open]:sb-bg-zinc-100 dark:sb-ring-offset-zinc-950 dark:focus:sb-ring-zinc-300 dark:data-[state=open]:sb-bg-zinc-800">
        <Cross2Icon className="sb-h-4 sb-w-4" />
        <span className="sb-sr-only">Close</span>
      </SheetPrimitive.Close>
      {children}
    </SheetPrimitive.Content>
  </SheetPortal>
))
SheetContent.displayName = SheetPrimitive.Content.displayName

const SheetHeader = ({
  className,
  ...props
}) => (
  <div
    className={cn(
      "sb-flex sb-flex-col sb-space-y-2 sb-text-center sm:sb-text-left",
      className
    )}
    {...props} />
)
SheetHeader.displayName = "SheetHeader"

const SheetFooter = ({
  className,
  ...props
}) => (
  <div
    className={cn(
      "sb-flex sb-flex-col-reverse sm:sb-flex-row sm:sb-justify-end sm:sb-space-x-2",
      className
    )}
    {...props} />
)
SheetFooter.displayName = "SheetFooter"

const SheetTitle = React.forwardRef(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn(
      "sb-text-lg sb-font-semibold sb-text-zinc-950 dark:sb-text-zinc-50",
      className
    )}
    {...props} />
))
SheetTitle.displayName = SheetPrimitive.Title.displayName

const SheetDescription = React.forwardRef(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn("sb-text-sm sb-text-zinc-500 dark:sb-text-zinc-400", className)}
    {...props} />
))
SheetDescription.displayName = SheetPrimitive.Description.displayName

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
