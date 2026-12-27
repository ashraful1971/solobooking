import { __ } from '@wordpress/i18n';
import { cn } from '@/lib/utils';

interface SpinnerProps {
	size?: number;
	label?: string;
	className?: string;
}

/**
 * Inherits the text colour; frozen as a static ring when motion is reduced.
 * @param root0
 * @param root0.size
 * @param root0.label
 * @param root0.className
 */
const Spinner = ( {
	size = 20,
	label = __( 'Loading', 'solo-booking' ),
	className,
}: SpinnerProps ) => (
	<svg
		width={ size }
		height={ size }
		viewBox="0 0 24 24"
		fill="none"
		role="img"
		aria-label={ label }
		className={ cn( 'shrink-0 animate-[sb-spin_0.8s_linear_infinite]', className ) }
	>
		<circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
		<path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
	</svg>
);

export default Spinner;
