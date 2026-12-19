import { createInterpolateElement } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import SectionHeading from '@/components/molecules/SectionHeading';
import FormField from '@/components/molecules/FormField';
import SaveRow from '@/components/molecules/SaveRow';
import Switch from '@/components/atoms/Switch';
import type { SettingsPanelProps } from '../types';

interface PaymentsPanelProps extends SettingsPanelProps {
	hasStripeSecret?: boolean;
	hasStripeWebhookSecret?: boolean;
	paymentsBlocked?: boolean;
}

// Value is the ISO code Stripe expects; label is what the owner sees.
const getCurrencies = () => [
	{ code: 'USD', label: __( 'USD — US Dollar ($)', 'solo-booking' ) },
	{ code: 'EUR', label: __( 'EUR — Euro (€)', 'solo-booking' ) },
	{ code: 'GBP', label: __( 'GBP — British Pound (£)', 'solo-booking' ) },
	{ code: 'AUD', label: __( 'AUD — Australian Dollar (A$)', 'solo-booking' ) },
	{ code: 'CAD', label: __( 'CAD — Canadian Dollar (C$)', 'solo-booking' ) },
	{ code: 'CHF', label: __( 'CHF — Swiss Franc (CHF)', 'solo-booking' ) },
	{ code: 'INR', label: __( 'INR — Indian Rupee (₹)', 'solo-booking' ) },
];

const PaymentsPanel = ( {
	settings,
	onChange,
	onSave,
	isLoading,
	hasStripeSecret = false,
	hasStripeWebhookSecret = false,
	paymentsBlocked = false,
}: PaymentsPanelProps ) => {
	// The secret is write-only (never echoed back); the server sends a boolean.
	const acceptCash = settings.accept_cash !== '0';
	const missing = [
		! settings.stripe_publishable_key && __( 'publishable key', 'solo-booking' ),
		! ( hasStripeSecret || settings.stripe_secret_key ) && __( 'secret key', 'solo-booking' ),
		! ( hasStripeWebhookSecret || settings.stripe_webhook_secret ) &&
			__( 'webhook signing secret', 'solo-booking' ),
	].filter( Boolean );
	// Cards are only offered to customers once all three are saved.
	const stripeConnected = missing.length === 0;

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 24 } }>
			<SectionHeading title={ __( 'Payments', 'solo-booking' ) } />
			<p className="text-body text-muted">
				{ __(
					"Take card payments with Stripe, or accept cash. Each service's price and deposit are set on the service.",
					'solo-booking',
				) }
			</p>

			{ paymentsBlocked && ! acceptCash && ! stripeConnected && (
				<div
					role="alert"
					style={ {
						fontSize: 13,
						fontWeight: 600,
						color: 'var(--sb-red)',
						background: 'var(--sb-red-light)',
						borderRadius: 8,
						padding: '10px 12px',
					} }
				>
					{ __(
						"Customers can't book your paid services online: turn on cash or connect Stripe.",
						'solo-booking',
					) }
				</div>
			) }

			{ /* Stripe */ }
			<div style={ { display: 'flex', flexDirection: 'column', gap: 14 } }>
				<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
					<span style={ { fontWeight: 600, fontSize: 14 } }>
						{ __( 'Stripe', 'solo-booking' ) }
					</span>
					<span
						style={ {
							fontSize: 11.5,
							fontWeight: 600,
							color: stripeConnected ? 'var(--sb-green)' : 'var(--sb-muted)',
							background: stripeConnected ? 'var(--sb-green-light)' : 'rgba(0,0,0,0.05)',
							padding: '3px 10px',
							borderRadius: 99,
						} }
					>
						{ stripeConnected
							? __( 'Connected', 'solo-booking' )
							: __( 'Not connected', 'solo-booking' ) }
					</span>
				</div>
				{ ! stripeConnected && (
					<div style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>
						{ sprintf(
							/* translators: %s: comma-separated list of missing Stripe settings */
							__(
								'Card payments are off until you add: %s. Customers can only pay in cash until then.',
								'solo-booking',
							),
							missing.join( ', ' ),
						) }
					</div>
				) }

				<FormField label={ __( 'Publishable key', 'solo-booking' ) }>
					<input
						className="sb-input"
						value={ settings.stripe_publishable_key ?? '' }
						onChange={ e => onChange( 'stripe_publishable_key', e.target.value ) }
						placeholder="pk_live_…"
					/>
				</FormField>
				<FormField label={ __( 'Secret key', 'solo-booking' ) }>
					<input
						className="sb-input"
						type="password"
						value={ settings.stripe_secret_key ?? '' }
						onChange={ e => onChange( 'stripe_secret_key', e.target.value ) }
						placeholder={
							hasStripeSecret
								? __( 'Saved — enter a new key to replace', 'solo-booking' )
								: 'sk_live_…'
						}
					/>
				</FormField>
				<FormField label={ __( 'Webhook signing secret', 'solo-booking' ) }>
					<input
						className="sb-input"
						type="password"
						value={ settings.stripe_webhook_secret ?? '' }
						onChange={ e => onChange( 'stripe_webhook_secret', e.target.value ) }
						placeholder={
							hasStripeWebhookSecret
								? __( 'Saved — enter a new secret to replace', 'solo-booking' )
								: 'whsec_…'
						}
					/>
				</FormField>

				<div
					style={ {
						fontSize: 12,
						color: 'var(--sb-muted)',
						background: 'rgba(0,0,0,0.03)',
						borderRadius: 8,
						padding: '10px 12px',
						lineHeight: 1.6,
					} }
				>
					{ createInterpolateElement(
						__(
							'Find your keys in <strong>Stripe Dashboard → Developers → API keys</strong>. Add a webhook for <code>payment_intent.succeeded</code> and paste its signing secret here. Leave blank to skip card payments.',
							'solo-booking',
						),
						{ strong: <strong />, code: <code /> },
					) }
				</div>
			</div>

			{ /* Cash */ }
			<div
				style={ {
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					gap: 16,
					padding: '14px 16px',
					background: 'var(--sb-bg)',
					borderRadius: 12,
				} }
			>
				<div>
					<div style={ { fontWeight: 600, fontSize: 13.5, marginBottom: 2 } }>
						{ __( 'Accept cash (pay at appointment)', 'solo-booking' ) }
					</div>
					<div style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>
						{ __( 'Let clients book now and pay you in person.', 'solo-booking' ) }
					</div>
				</div>
				<Switch
					labelHidden
					checked={ acceptCash }
					label={ __( 'Accept cash (pay at appointment)', 'solo-booking' ) }
					onCheckedChange={ on => onChange( 'accept_cash', on ? '1' : '0' ) }
				/>
			</div>

			{ /* Currency */ }
			<FormField
				label={ __( 'Currency', 'solo-booking' ) }
				hint={ __( 'Used for Stripe charges and the amounts shown to clients.', 'solo-booking' ) }
			>
				<select
					className="sb-input"
					value={ settings.currency ?? 'USD' }
					onChange={ e => onChange( 'currency', e.target.value ) }
				>
					{ getCurrencies().map( c => (
						<option key={ c.code } value={ c.code }>
							{ c.label }
						</option>
					) ) }
				</select>
			</FormField>

			<SaveRow onSave={ onSave } isLoading={ isLoading } />
		</div>
	);
};

export default PaymentsPanel;
