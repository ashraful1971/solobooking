import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}) {
  return (
    (<DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("sb-p-3", className)}
      classNames={{
        months: "sb-flex sb-flex-col sm:sb-flex-row sb-space-y-4 sm:sb-space-x-4 sm:sb-space-y-0",
        month: "sb-space-y-4",
        caption: "sb-flex sb-justify-center sb-pt-1 sb-relative sb-items-center",
        caption_label: "sb-text-sm sb-font-medium",
        nav: "sb-space-x-1 sb-flex sb-items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "sb-h-7 sb-w-7 sb-bg-transparent sb-p-0 sb-opacity-50 hover:sb-opacity-100"
        ),
        nav_button_previous: "sb-absolute sb-left-1",
        nav_button_next: "sb-absolute sb-right-1",
        table: "sb-w-full sb-border-collapse sb-space-y-1",
        head_row: "sb-flex",
        head_cell:
          "sb-text-zinc-500 sb-rounded-md sb-w-8 sb-font-normal sb-text-[0.8rem] dark:sb-text-zinc-400",
        row: "sb-flex sb-w-full sb-mt-2",
        cell: cn(
          "sb-relative sb-p-0 sb-text-center sb-text-sm focus-within:sb-relative focus-within:sb-z-20 [&:has([aria-selected])]:sb-bg-zinc-100 [&:has([aria-selected].day-outside)]:sb-bg-zinc-100/50 [&:has([aria-selected].day-range-end)]:sb-rounded-r-md dark:[&:has([aria-selected])]:sb-bg-zinc-800 dark:[&:has([aria-selected].day-outside)]:sb-bg-zinc-800/50",
          props.mode === "range"
            ? "[&:has(>.day-range-end)]:sb-rounded-r-md [&:has(>.day-range-start)]:sb-rounded-l-md first:[&:has([aria-selected])]:sb-rounded-l-md last:[&:has([aria-selected])]:sb-rounded-r-md"
            : "[&:has([aria-selected])]:sb-rounded-md"
        ),
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "sb-h-8 sb-w-8 sb-p-0 sb-font-normal aria-selected:sb-opacity-100"
        ),
        day_range_start: "sb-day-range-start",
        day_range_end: "sb-day-range-end",
        day_selected:
          "sb-bg-zinc-900 sb-text-zinc-50 hover:sb-bg-zinc-900 hover:sb-text-zinc-50 focus:sb-bg-zinc-900 focus:sb-text-zinc-50 dark:sb-bg-zinc-50 dark:sb-text-zinc-900 dark:hover:sb-bg-zinc-50 dark:hover:sb-text-zinc-900 dark:focus:sb-bg-zinc-50 dark:focus:sb-text-zinc-900",
        day_today: "sb-bg-zinc-100 sb-text-zinc-900 dark:sb-bg-zinc-800 dark:sb-text-zinc-50",
        day_outside:
          "sb-day-outside sb-text-zinc-500 sb-opacity-50 sb- aria-selected:sb-bg-zinc-100/50 aria-selected:sb-text-zinc-500 aria-selected:sb-opacity-30 dark:sb-text-zinc-400 dark:aria-selected:sb-bg-zinc-800/50 dark:aria-selected:sb-text-zinc-400",
        day_disabled: "sb-text-zinc-500 sb-opacity-50 dark:sb-text-zinc-400",
        day_range_middle:
          "aria-selected:sb-bg-zinc-100 aria-selected:sb-text-zinc-900 dark:aria-selected:sb-bg-zinc-800 dark:aria-selected:sb-text-zinc-50",
        day_hidden: "sb-invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ ...props }) => <ChevronLeftIcon className="sb-h-4 sb-w-4" />,
        IconRight: ({ ...props }) => <ChevronRightIcon className="sb-h-4 sb-w-4" />,
      }}
      {...props} />)
  );
}
Calendar.displayName = "Calendar"

export { Calendar }
