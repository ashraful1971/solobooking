import * as React from "react"

import { cn } from "@/lib/utils"

const Table = React.forwardRef(({ className, ...props }, ref) => (
  <div className="sb-relative sb-w-full sb-overflow-auto">
    <table
      ref={ref}
      className={cn("sb-w-full sb-caption-bottom sb-text-sm", className)}
      {...props} />
  </div>
))
Table.displayName = "Table"

const TableHeader = React.forwardRef(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("[&_tr]:sb-border-b", className)} {...props} />
))
TableHeader.displayName = "TableHeader"

const TableBody = React.forwardRef(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:sb-border-0", className)}
    {...props} />
))
TableBody.displayName = "TableBody"

const TableFooter = React.forwardRef(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      "sb-border-t sb-bg-zinc-100/50 sb-font-medium [&>tr]:last:sb-border-b-0 dark:sb-bg-zinc-800/50",
      className
    )}
    {...props} />
))
TableFooter.displayName = "TableFooter"

const TableRow = React.forwardRef(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "sb-border-b sb-transition-colors hover:sb-bg-zinc-100/50 data-[state=selected]:sb-bg-zinc-100 dark:hover:sb-bg-zinc-800/50 dark:data-[state=selected]:sb-bg-zinc-800",
      className
    )}
    {...props} />
))
TableRow.displayName = "TableRow"

const TableHead = React.forwardRef(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "sb-h-10 sb-px-2 sb-text-left sb-align-middle sb-font-medium sb-text-zinc-500 [&:has([role=checkbox])]:sb-pr-0 [&>[role=checkbox]]:sb-translate-y-[2px] dark:sb-text-zinc-400",
      className
    )}
    {...props} />
))
TableHead.displayName = "TableHead"

const TableCell = React.forwardRef(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "sb-p-2 sb-align-middle [&:has([role=checkbox])]:sb-pr-0 [&>[role=checkbox]]:sb-translate-y-[2px]",
      className
    )}
    {...props} />
))
TableCell.displayName = "TableCell"

const TableCaption = React.forwardRef(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("sb-mt-4 sb-text-sm sb-text-zinc-500 dark:sb-text-zinc-400", className)}
    {...props} />
))
TableCaption.displayName = "TableCaption"

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
