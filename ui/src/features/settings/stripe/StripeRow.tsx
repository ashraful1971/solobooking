import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Badge from '@/components/atoms/Badge';
import Button from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import { toast } from '@/components/ui/use-toast';
import { useSaveStripeKeys, type SettingsSnapshot } from '../api';
import { fieldId } from '../types';

const EMPTY = { stripe_publishable_key: '', stripe_secret_key: '', stripe_webhook_secret: '' };

export const stripeReady = ( snapshot: SettingsSnapshot ): boolean =>
	Boolean( snapshot.stripePublishableKey ) &&
	snapshot.hasStripeSecret &&
	snapshot.hasStripeWebhookSecret;

/**
 * Card payments row. Keys live in this component only — never in the settings draft or browser
 * storage — and are saved on their own. C11 replaces this row with the Stripe dialog.
 * @param root0
 * @param root0.snapshot
 */
const StripeRow = ( { snapshot }: { snapshot: SettingsSnapshot } ) => {
	const [ open, setOpen ] = useState( false );
	const [ keys, setKeys ] = useState( EMPTY );
	const [ error, setError ] = useState( '' );
	const save = useSaveStripeKeys();
	const ready = stripeReady( snapshot );
	const filled = Object.fromEntries(
		Object.entries( keys ).filter( ( [ , value ] ) => value.trim() ),
	);

	const close = () => {
		setKeys( EMPTY );
		setError( '' );
		setOpen( false );
	};

	const submit = () => {
		setError( '' );
		save.mutate(
			Object.fromEntries(
				Object.entries( filled ).map( ( [ key, value ] ) => [ key, value.trim() ] ),
			),
			{
				onSuccess: () => {
					close();
					toast( { title: __( 'Stripe keys saved', 'solo-booking' ) } );
				},
				onError: failure => setError( failure.message ),
			},
		);
	};

	const field = ( key: keyof typeof EMPTY, label: string, secret: boolean, saved: boolean ) => (
		<FormField label={ label }>
			<Input
				id={ fieldId( key ) }
				type={ secret ? 'password' : 'text' }
				autoComplete="off"
				spellCheck={ false }
				value={ keys[ key ] }
				placeholder={ saved ? __( 'Saved — enter a new secret to replace', 'solo-booking' ) : '' }
				onChange={ event => setKeys( current => ( { ...current, [ key ]: event.target.value } ) ) }
				onKeyDown={ event => {
					// Enter saves the keys, not the settings draft around them.
					if ( event.key === 'Enter' ) {
						event.preventDefault();
						if ( Object.keys( filled ).length ) {
							submit();
						}
					}
				} }
			/>
		</FormField>
	);

	return (
		<div className="sb-settings-card-row sb-settings-target">
			<div className="sb-settings-option">
				<span className="sb-settings-option-text">
					<b>
						{ __( 'Card payments', 'solo-booking' ) }{ ' ' }
						<Badge
							tone={ ready ? 'success' : 'neutral' }
							dot={ false }
							className="ms-1 align-middle"
						>
							{ ready ? __( 'Connected', 'solo-booking' ) : __( 'Not connected', 'solo-booking' ) }
						</Badge>
					</b>
					<small>{ __( 'Accept online payments through Stripe.', 'solo-booking' ) }</small>
				</span>
				<Button
					id={ fieldId( 'card_payments' ) }
					trailingIcon="chevronRight"
					aria-expanded={ open }
					aria-controls="sb-stripe-keys"
					onClick={ () => ( open ? close() : setOpen( true ) ) }
				>
					{ ready ? __( 'Manage', 'solo-booking' ) : __( 'Set up Stripe', 'solo-booking' ) }
				</Button>
			</div>
			{ open && (
				<div id="sb-stripe-keys" className="sb-settings-stripe-keys">
					{ field(
						'stripe_publishable_key',
						__( 'Publishable key', 'solo-booking' ),
						false,
						false,
					) }
					{ field(
						'stripe_secret_key',
						__( 'Secret key', 'solo-booking' ),
						true,
						snapshot.hasStripeSecret,
					) }
					{ field(
						'stripe_webhook_secret',
						__( 'Webhook signing secret', 'solo-booking' ),
						true,
						snapshot.hasStripeWebhookSecret,
					) }
					<small>
						{ __(
							'Find your keys in Stripe Dashboard → Developers → API keys. Use the signing secret of the webhook that handles payment_intent.succeeded.',
							'solo-booking',
						) }
					</small>
					{ error && (
						<p role="alert" className="text-ui text-danger-fg">
							{ error }
						</p>
					) }
					<div className="flex flex-wrap justify-end gap-[10px]">
						<Button onClick={ close }>{ __( 'Cancel', 'solo-booking' ) }</Button>
						<Button
							variant="primary"
							loading={ save.isPending }
							disabled={ Object.keys( filled ).length === 0 }
							onClick={ submit }
						>
							{ __( 'Save keys', 'solo-booking' ) }
						</Button>
					</div>
				</div>
			) }
		</div>
	);
};

export default StripeRow;
