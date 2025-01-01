import * as React from "react"
import { Cross2Icon } from "@radix-ui/react-icons"
import * as ToastPrimitives from "@radix-ui/react-toast"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const ToastProvider = ToastPrimitives.Provider

const ToastViewport = React.forwardRef(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    className={cn(
      "sb-fixed sb-top-0 sb-z-[100] sb-flex sb-max-h-screen sb-w-full sb-flex-col-reverse sb-p-4 sm:sb-bottom-0 sm:sb-right-0 sm:sb-top-auto sm:sb-flex-col md:sb-max-w-[420px]",
      className
    )}
    {...props} />
))
ToastViewport.displayName = ToastPrimitives.Viewport.displayName

const toastVariants = cva(
  "sb-group sb-pointer-events-auto sb-relative sb-flex sb-w-full sb-items-center sb-justify-between sb-space-x-2 sb-overflow-hidden sb-rounded-md sb-border sb-border-zinc-200 sb-p-4 sb-pr-6 sb-shadow-lg sb-transition-all data-[swipe=cancel]:sb-translate-x-0 data-[swipe=end]:sb-translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:sb-translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:sb-transition-none data-[state=open]:sb-animate-in data-[state=closed]:sb-animate-out data-[swipe=end]:sb-animate-out data-[state=closed]:sb-fade-out-80 data-[state=closed]:sb-slide-out-to-right-full data-[state=open]:sb-slide-in-from-top-full data-[state=open]:sm:sb-slide-in-from-bottom-full dark:sb-border-zinc-800",
  {
    variants: {
      variant: {
        default: "sb-border sb-bg-white sb-text-zinc-950 dark:sb-bg-zinc-950 dark:sb-text-zinc-50",
        success: "sb-border sb-bg-green-500 sb-text-white",
        destructive:
          "sb-destructive sb-group sb-border-red-500 sb-bg-red-500 sb-text-zinc-50 dark:sb-border-red-900 dark:sb-bg-red-900 dark:sb-text-zinc-50",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Toast = React.forwardRef(({ className, variant, ...props }, ref) => {
  return (
    (<ToastPrimitives.Root
      ref={ref}
      className={cn(toastVariants({ variant }), className)}
      {...props} />)
  );
})
Toast.displayName = ToastPrimitives.Root.displayName

const ToastAction = React.forwardRef(({ className, ...props }, ref) => (
  <ToastPrimitives.Action
    ref={ref}
    className={cn(
      "sb-inline-flex sb-h-8 sb-shrink-0 sb-items-center sb-justify-center sb-rounded-md sb-border sb-border-zinc-200 sb-bg-transparent sb-px-3 sb-text-sm sb-font-medium sb-transition-colors hover:sb-bg-zinc-100 focus:sb-outline-none focus:sb-ring-1 focus:sb-ring-zinc-950 disabled:sb-pointer-events-none disabled:sb-opacity-50 group-[.destructive]:sb-border-zinc-100/40 group-[.destructive]:hover:sb-border-red-500/30 group-[.destructive]:hover:sb-bg-red-500 group-[.destructive]:hover:sb-text-zinc-50 group-[.destructive]:focus:sb-ring-red-500 dark:sb-border-zinc-800 dark:hover:sb-bg-zinc-800 dark:focus:sb-ring-zinc-300 dark:group-[.destructive]:sb-border-zinc-800/40 dark:group-[.destructive]:hover:sb-border-red-900/30 dark:group-[.destructive]:hover:sb-bg-red-900 dark:group-[.destructive]:hover:sb-text-zinc-50 dark:group-[.destructive]:focus:sb-ring-red-900",
      className
    )}
    {...props} />
))
ToastAction.displayName = ToastPrimitives.Action.displayName

const ToastClose = React.forwardRef(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    className={cn(
      "sb-absolute sb-right-1 sb-top-1 sb-rounded-md sb-p-1 sb-text-zinc-950/50 sb-opacity-0 sb-transition-opacity hover:sb-text-zinc-950 focus:sb-opacity-100 focus:sb-outline-none focus:sb-ring-1 group-hover:sb-opacity-100 group-[.destructive]:sb-text-red-300 group-[.destructive]:hover:sb-text-red-50 group-[.destructive]:focus:sb-ring-red-400 group-[.destructive]:focus:sb-ring-offset-red-600 dark:sb-text-zinc-50/50 dark:hover:sb-text-zinc-50",
      className
    )}
    toast-close=""
    {...props}>
    <Cross2Icon className="sb-h-4 sb-w-4" />
  </ToastPrimitives.Close>
))
ToastClose.displayName = ToastPrimitives.Close.displayName

const ToastTitle = React.forwardRef(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn("sb-text-sm sb-font-semibold [&+div]:sb-text-xs", className)}
    {...props} />
))
ToastTitle.displayName = ToastPrimitives.Title.displayName

const ToastDescription = React.forwardRef(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn("sb-text-sm sb-opacity-90", className)}
    {...props} />
))
ToastDescription.displayName = ToastPrimitives.Description.displayName

export { ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose, ToastAction };
