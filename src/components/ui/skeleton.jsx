import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}) {
  return (
    (<div
      className={cn(
        "sb-animate-pulse sb-rounded-md sb-bg-zinc-900/10 dark:sb-bg-zinc-50/10",
        className
      )}
      {...props} />)
  );
}

export { Skeleton }
