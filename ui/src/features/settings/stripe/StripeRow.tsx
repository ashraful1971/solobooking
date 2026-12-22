import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Badge from '@/components/atoms/Badge';
import Button from '@/components/atoms/Button';
import Notice from '@/components/molecules/Notice';
import type { SettingsSnapshot } from '../api';
import { useOpener } from '../hooks/useOpener';
import { fieldId } from '../types';
import StripeSetupDialog from './StripeSetupDialog';
import {
	MISMATCH_MESSAGE,
	connectionState,
	missingLabels,
	modeLabel,
	stateLabel,
} from './lib/stripeStatus';

export const stripeReady = ( snapshot: SettingsSnapshot ): boolean => snapshot.stripe.ready;

const TONES = {
	connected: 'success',
	attention: 'warning',
	incomplete: 'warning',
	not_connected: 'neutral',
} as const;

/**
 * Card payments row (C9's Payments mount point). The keys are typed in the dialog only and
 * never enter the settings draft.
 * Reference: design-concepts/coast-v8/settings.js (paymentsView, stripeSetup).
 * @param root0
 * @param root0.snapshot
 */
const StripeRow = ( { snapshot }: { snapshot: SettingsSnapshot } ) => {
	const { stripe } = snapshot;
	const [ open, setOpen ] = useState( false );
	const opener = useOpener();
	const state = connectionState( stripe );
	const mode = modeLabel( stripe.mode );
	const missing = state === 'incomplete' ? missingLabels( stripe ) : [];

	return (
		<div className="sb-settings-card-row sb-settings-target">
			<div className="sb-settings-option">
				<span className="sb-settings-option-text">
					<b>
						{ __( 'Card payments', 'solo-booking' ) }{ ' ' }
						<Badge tone={ TONES[ state ] } dot={ false } className="ms-1 align-middle">
							{ stateLabel( state ) }
						</Badge>
						{ mode && (
							<Badge tone="info" dot={ false } className="ms-1 align-middle">
								{ mode }
							</Badge>
						) }
					</b>
					<small>{ __( 'Accept online payments through Stripe.', 'solo-booking' ) }</small>
					{ missing.length > 0 && (
						<small>
							{ sprintf(
								/* translators: %s: list of missing Stripe keys */
								__( 'Still missing: %s.', 'solo-booking' ),
								missing.join( ', ' ),
							) }
						</small>
					) }
				</span>
				<Button
					id={ fieldId( 'card_payments' ) }
					trailingIcon="chevronRight"
					aria-haspopup="dialog"
					onClick={ () => {
						opener.remember();
						setOpen( true );
					} }
				>
					{ state === 'connected' || state === 'attention'
						? __( 'Manage', 'solo-booking' )
						: __( 'Set up Stripe', 'solo-booking' ) }
				</Button>
			</div>
			{ stripe.mode_mismatch && <Notice tone="warning">{ MISMATCH_MESSAGE() }</Notice> }
			{ open && (
				<StripeSetupDialog
					stripe={ stripe }
					onClose={ () => {
						setOpen( false );
						opener.restore( document.getElementById( fieldId( 'card_payments' ) ) );
					} }
					onCloseAutoFocus={ opener.keep }
				/>
			) }
		</div>
	);
};

export default StripeRow;
