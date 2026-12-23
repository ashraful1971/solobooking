import { __, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import { formatDuration, formatTime } from '@/lib/format';
import type { OpenGap } from '../../lib/openGaps';
import { clockString } from '../../lib/time';

// Reference: design-concepts/coast-v8/style.css (.gap).
interface OpenGapRowProps {
	gap: OpenGap;
	onBook: () => void;
}

const OpenGapRow = ( { gap, onBook }: OpenGapRowProps ) => {
	const window = `${ formatTime( clockString( gap.start ) ) } – ${ formatTime(
		clockString( gap.end ),
	) }`;
	const label = sprintf(
		/* translators: %s: length of free time, e.g. "1h 15m" */
		__( '%s open', 'solo-booking' ),
		formatDuration( gap.minutes ),
	);
	return (
		<button
			type="button"
			onClick={ onBook }
			aria-label={ sprintf(
				/* translators: 1: length of free time, 2: time window */
				__( 'New booking, %1$s open, %2$s', 'solo-booking' ),
				formatDuration( gap.minutes ),
				window,
			) }
			className="group flex h-[31px] w-full cursor-pointer items-center gap-3 text-[12px] font-[470] text-gap-text before:h-0 before:flex-[0_0_93px] before:border-t before:border-dashed before:border-gap-line before:content-[''] after:h-0 after:flex-1 after:border-t after:border-dashed after:border-gap-line after:content-[''] max-desktop:before:flex-[0_0_72px]"
		>
			<span className="flex items-center gap-[5px] rounded-[7px] px-[7px] py-[5px] whitespace-nowrap group-hover:bg-gap-hover-bg group-hover:text-gap-hover-fg">
				<Icon name="plus" size={ 13 } />
				{ label }
				<span className="ps-[6px] max-desktop:hidden" aria-hidden="true">
					· { window }
				</span>
			</span>
		</button>
	);
};

export default OpenGapRow;
