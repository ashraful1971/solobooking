import { Link } from 'react-router';
import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import Notice from '@/components/molecules/Notice';

// Reference: design-concepts/coast-v8/admin.js (.setup-return).
const SetupReturnBar = ( { hint }: { hint: string } ) => (
	<Notice
		live="polite"
		className="mb-[var(--sb-gutter)] max-[761px]:flex-wrap max-[761px]:justify-start max-[761px]:gap-[10px]"
	>
		<span className="flex flex-wrap items-center gap-x-[14px] gap-y-1">
			<Link
				to="/dashboard"
				className="inline-flex items-center gap-[6px] font-[560] text-accent hover:underline"
			>
				<Icon name="arrowLeft" size={ 15 } />
				{ __( 'Back to setup', 'solo-booking' ) }
			</Link>
			<span>{ hint }</span>
		</span>
	</Notice>
);

export default SetupReturnBar;
