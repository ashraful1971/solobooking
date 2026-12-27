import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Notice from '@/components/molecules/Notice';
import { formatTime } from '@/lib/format';
import { shortDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { Booking } from '@/types/api';

interface ConfirmViewProps {
	booking: Booking;
	children: ReactNode;
	confirmLabel: string;
	tone: 'danger' | 'primary';
	busy: boolean;
	error: string;
	onBack: () => void;
	onConfirm: () => void;
}

export const DANGER_SOLID =
	'border-danger-fg from-danger-fg to-danger-fg enabled:hover:bg-danger-fg enabled:hover:brightness-110';

// Reference: design-concepts/coast-v8/booking-editor.js (cancel/delete/cash confirmations).
const ConfirmView = ( {
	booking,
	children,
	confirmLabel,
	tone,
	busy,
	error,
	onBack,
	onConfirm,
}: ConfirmViewProps ) => (
	<div className="grid">
		<p className="mt-[18px] mb-[23px] [overflow-wrap:anywhere]">
			<b className="font-[620]">{ booking.name }</b>
			{ ' · ' }
			{ shortDay( booking.start_local.slice( 0, 10 ) ) },{ ' ' }
			{ formatTime( booking.start_local.slice( 11, 16 ) ) }
		</p>
		<p className="text-body leading-[1.55] text-ink-soft">{ children }</p>
		{ error && (
			<Notice tone="danger" live="assertive" className="mt-4">
				<span className="flex items-center gap-[10px]">
					<Icon name="alert" size={ 16 } className="flex-none" />
					{ error }
				</span>
			</Notice>
		) }
		<div className="mt-5 flex flex-wrap justify-end gap-[10px] border-t border-line pt-[18px]">
			<Button data-autofocus onClick={ onBack } disabled={ busy }>
				{ __( 'Back', 'solo-booking' ) }
			</Button>
			<Button
				variant="primary"
				loading={ busy }
				onClick={ onConfirm }
				className={ cn( tone === 'danger' && DANGER_SOLID ) }
			>
				{ confirmLabel }
			</Button>
		</div>
	</div>
);

export default ConfirmView;
