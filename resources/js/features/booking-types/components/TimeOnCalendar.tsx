import type { CSSProperties } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { formatDuration } from '@/lib/format';
import { bufferLabel } from '../lib/pricing';

interface TimeOnCalendarProps {
	duration: number;
	buffer: number;
}

const STRIPES =
	'bg-[repeating-linear-gradient(-55deg,var(--sb-color-meter-buffer-a)_0_2px,var(--sb-color-meter-buffer-b)_2px_4px)]';
const STRIPES_DOT =
	'before:bg-[repeating-linear-gradient(-55deg,var(--sb-color-meter-buffer-a)_0_2px,var(--sb-color-meter-buffer-b)_2px_4px)]';

const grow = ( minutes: number ) => ( { '--grow': minutes } ) as CSSProperties;

// Reference: design-concepts/coast-v8/services.css (.schedule, .meter, .legend).
const TimeOnCalendar = ( { duration, buffer }: TimeOnCalendarProps ) => (
	<div className="my-[21px] border-y border-line py-[19px] text-body short:my-4 short:py-4 max-tablet:col-start-1 max-tablet:m-0 max-tablet:mt-[18px] max-tablet:border-0 max-tablet:p-0">
		<div className="flex items-center justify-between gap-3">
			<b className="font-[600]">{ __( 'Time on calendar', 'solo-booking' ) }</b>
			<strong className="text-copy font-[590]">{ formatDuration( duration + buffer ) }</strong>
		</div>
		<div aria-hidden="true" className="mt-[15px] mb-[11px] flex h-[9px] gap-[3px]">
			<i
				className="grow-[var(--grow)] basis-0 origin-left rounded-[4px] bg-meter-session animate-[sb-fill-x_460ms_cubic-bezier(.18,.72,.28,1)_backwards] rtl:origin-right"
				// eslint-disable-next-line react/forbid-dom-props -- dynamic proportion
				style={ grow( duration ) }
			/>
			{ buffer > 0 && (
				<i
					className={ `grow-[var(--grow)] basis-0 origin-left rounded-[4px] ${ STRIPES } animate-[sb-fill-x_460ms_cubic-bezier(.18,.72,.28,1)_150ms_backwards] rtl:origin-right` }
					// eslint-disable-next-line react/forbid-dom-props -- dynamic proportion
					style={ grow( buffer ) }
				/>
			) }
		</div>
		<div className="flex items-center gap-[18px] text-xs text-legend max-[1251px]:gap-3 max-[631px]:text-[11px] tablet:max-[1131px]:text-caption">
			<span className="flex items-center gap-[6px] before:size-[9px] before:rounded-[3px] before:bg-meter-session before:content-['']">
				{ sprintf(
					/* translators: %d: session length in minutes */
					__( '%d min session', 'solo-booking' ),
					duration,
				) }
			</span>
			<span
				className={ `flex items-center gap-[6px] before:size-[9px] before:rounded-[3px] before:content-[''] ${ STRIPES_DOT }` }
			>
				{ bufferLabel( buffer ) }
			</span>
		</div>
	</div>
);

export default TimeOnCalendar;
