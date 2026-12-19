import * as React from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons';
import { DayPicker } from 'react-day-picker';

import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/atoms/Button';

export type CalendarProps = React.ComponentProps< typeof DayPicker >;

function Calendar( { className, classNames, showOutsideDays = true, ...props }: CalendarProps ) {
	return (
		<DayPicker
			showOutsideDays={ showOutsideDays }
			className={ cn( 'p-3', className ) }
			classNames={ {
				months: 'flex flex-col sm:flex-row gap-y-4 sm:gap-x-4 sm:gap-y-0',
				month: 'space-y-4',
				month_caption: 'flex justify-center pt-1 relative items-center',
				caption_label: 'text-ui font-[600]',
				nav: 'space-x-1 flex items-center',
				button_previous: cn( buttonVariants( { size: 'xs' } ), 'absolute start-1 w-7 p-0' ),
				button_next: cn( buttonVariants( { size: 'xs' } ), 'absolute end-1 w-7 p-0' ),
				month_grid: 'w-full border-collapse space-y-1',
				weekdays: 'flex',
				weekday: 'text-muted rounded-item w-8 font-normal text-meta',
				week: 'flex w-full mt-2',
				day: cn(
					'relative p-0 text-center text-ui focus-within:relative focus-within:z-20',
					'[&:has([aria-selected])]:bg-surface-selected [&:has([aria-selected].day-range-end)]:rounded-e-md',
					props.mode === 'range'
						? '[&:has(>.day-range-end)]:rounded-r-md [&:has(>.day-range-start)]:rounded-l-md first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md'
						: '[&:has([aria-selected])]:rounded-md',
				),
				day_button:
					'inline-flex size-8 cursor-pointer items-center justify-center rounded-badge p-0 font-normal hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus aria-selected:opacity-100',
				range_start: 'day-range-start',
				range_end: 'day-range-end',
				selected:
					'rounded-badge bg-primary text-on-primary [&>button]:text-on-primary [&>button]:hover:bg-primary-hover',
				today: 'rounded-badge font-[620] text-highlight',
				outside: 'day-outside text-faint opacity-60',
				disabled: 'text-faint opacity-50',
				range_middle: 'aria-selected:bg-surface-selected aria-selected:text-ink',
				hidden: 'invisible',
				...classNames,
			} }
			components={ {
				Chevron: ( { orientation } ) =>
					orientation === 'left' ? (
						<ChevronLeftIcon className="h-4 w-4" />
					) : (
						<ChevronRightIcon className="h-4 w-4" />
					),
			} }
			{ ...props }
		/>
	);
}
Calendar.displayName = 'Calendar';

export { Calendar };
