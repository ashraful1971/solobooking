import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/style.css (.counter).
const CountBadge = ( { count, className }: { count: number; className?: string } ) => (
	<span
		className={ cn(
			'inline-flex h-[21px] min-w-[21px] items-center justify-center rounded-item bg-warning-bg px-[6px] text-meta font-[620] text-warning-fg tabular-nums',
			className,
		) }
	>
		{ count }
	</span>
);

export default CountBadge;
