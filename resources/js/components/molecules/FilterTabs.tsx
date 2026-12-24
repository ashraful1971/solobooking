import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import Tooltip from '@/components/atoms/Tooltip';

export interface FilterTabItem< T extends string = string > {
	value: T;
	label: string;
	count?: number;
	/** A badge after the label (e.g. a CountBadge); its text is part of the tab's name. */
	badge?: ReactNode;
	/** A tooltip on hover and keyboard focus (e.g. what "Returning" means). */
	hint?: string;
}

interface FilterTabsProps< T extends string > {
	label: string;
	items: FilterTabItem< T >[];
	value: T;
	onChange: ( value: T ) => void;
	className?: string;
}

// Reference: design-concepts/coast-v8/services.css (.filters, aria-pressed underline).
const FilterTabs = < T extends string >( {
	label,
	items,
	value,
	onChange,
	className,
}: FilterTabsProps< T > ) => (
	<div
		role="group"
		aria-label={ label }
		className={ cn( 'flex flex-wrap items-stretch gap-x-6 gap-y-2', className ) }
	>
		{ items.map( item => {
			const active = item.value === value;
			const button = (
				<button
					key={ item.value }
					type="button"
					aria-pressed={ active }
					onClick={ () => onChange( item.value ) }
					className={ cn(
						'relative inline-flex cursor-pointer items-center gap-[6px] py-2 text-copy whitespace-nowrap transition-colors duration-[140ms] hover:text-tab-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
						'after:absolute after:inset-x-0 after:-bottom-px after:h-[2.5px] after:rounded-[4px] after:bg-accent-strong after:transition-transform after:duration-[170ms]',
						active
							? 'font-[640] text-tab-active after:scale-x-100'
							: 'font-[540] text-muted after:scale-x-0',
					) }
				>
					{ item.label }
					{ item.count !== undefined && (
						<span className="text-meta font-[500] text-faint">{ item.count }</span>
					) }
					{ item.badge }
				</button>
			);
			return item.hint ? (
				<Tooltip key={ item.value } content={ item.hint }>
					{ button }
				</Tooltip>
			) : (
				button
			);
		} ) }
	</div>
);

export default FilterTabs;
