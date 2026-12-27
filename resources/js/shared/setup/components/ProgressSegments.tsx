import { cn } from '@/lib/utils';

interface ProgressSegmentsProps {
	total: number;
	done: number;
}

// Reference: design-concepts/coast-v8/admin.css (.segments). Decorative: the text beside it carries the count.
const ProgressSegments = ( { total, done }: ProgressSegmentsProps ) => (
	<div aria-hidden="true" className="mt-[10px] flex w-[min(216px,58%)] gap-1">
		{ Array.from( { length: total }, ( _, index ) => (
			<i
				key={ index }
				className={ cn(
					'h-[5px] flex-1 rounded-[8px] bg-skeleton-warm',
					index < done &&
						'origin-left bg-switch-on animate-[sb-fill-x_460ms_ease-out] rtl:origin-right',
				) }
			/>
		) ) }
	</div>
);

export default ProgressSegments;
