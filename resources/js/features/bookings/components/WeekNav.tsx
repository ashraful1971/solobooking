import { forwardRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import IconButton from '@/components/atoms/IconButton';

interface WeekNavProps {
	range: string;
	onJump: () => void;
	onStep: ( step: -1 | 1 ) => void;
	onToday: () => void;
}

// Reference: design-concepts/coast-v8/bookings.html (.week-nav).
const WeekNav = forwardRef< HTMLButtonElement, WeekNavProps >(
	( { range, onJump, onStep, onToday }, ref ) => (
		<div className="sb-bk-week-nav">
			<Button
				ref={ ref }
				variant="plain"
				icon="calendar"
				trailingIcon="chevronDown"
				aria-label={ `${ __( 'Jump to date', 'solo-booking' ) }, ${ range }` }
				onClick={ onJump }
				className="gap-2 p-0 text-[14.5px] font-[610] tracking-[-0.025em] text-ink max-[1250px]:gap-[5px] max-[1250px]:text-[13px] [&>svg:first-child]:text-[var(--sb-color-heading-icon)] [&>svg:last-child]:w-[13px] [&>svg:last-child]:text-chevron"
			>
				{ range }
			</Button>
			<div className="flex items-center gap-[3px] max-[1250px]:gap-0">
				<IconButton
					icon="chevronLeft"
					size="xs"
					variant="ghost"
					tooltip={ false }
					label={ __( 'Previous week', 'solo-booking' ) }
					onClick={ () => onStep( -1 ) }
					className="rtl:-scale-x-100"
				/>
				<Button size="xs" onClick={ onToday }>
					{ __( 'Today', 'solo-booking' ) }
				</Button>
				<IconButton
					icon="chevronRight"
					size="xs"
					variant="ghost"
					tooltip={ false }
					label={ __( 'Next week', 'solo-booking' ) }
					onClick={ () => onStep( 1 ) }
					className="rtl:-scale-x-100"
				/>
			</div>
		</div>
	),
);

export default WeekNav;
