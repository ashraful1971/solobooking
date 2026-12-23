import { useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Badge from '@/components/atoms/Badge';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { Input } from '@/components/atoms/Input';
import CopyField from '@/components/molecules/CopyField';
import FormField from '@/components/molecules/FormField';
import Notice from '@/components/molecules/Notice';
import ConfirmDialog from '@/components/organisms/ConfirmDialog';
import Dialog from '@/components/organisms/Dialog';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/lib/api';
import { useDisconnectStripe, useSaveStripeKeys, useStripeCheck } from './api';
import {
	MISMATCH_MESSAGE,
	STRIPE_FIELDS,
	THROTTLED_MESSAGE,
	checkMessage,
	connectionState,
	fieldLabel,
	isSaved,
	modeLabel,
	type CheckResult,
	type StripeKeyField,
	type StripeStatus,
} from './lib/stripeStatus';

type Keys = Record< StripeKeyField, string >;

const EMPTY: Keys = {
	stripe_publishable_key: '',
	stripe_secret_key: '',
	stripe_webhook_secret: '',
};

const inputId = ( field: StripeKeyField ) => `sb-stripe-${ field }`;

interface StripeSetupDialogProps {
	stripe: StripeStatus;
	onClose: () => void;
	onCloseAutoFocus: ( event: Event ) => void;
}

/**
 * Secrets are write-only: typed here, held in this component only, sent once and dropped.
 * They never go to the settings draft, browser storage, the URL or the query cache.
 * @param root0
 * @param root0.stripe
 * @param root0.onClose
 * @param root0.onCloseAutoFocus
 */
const StripeSetupDialog = ( { stripe, onClose, onCloseAutoFocus }: StripeSetupDialogProps ) => {
	const [ keys, setKeys ] = useState< Keys >( EMPTY );
	const [ errors, setErrors ] = useState< Partial< Keys > >( {} );
	const [ formError, setFormError ] = useState( '' );
	const [ result, setResult ] = useState< CheckResult | null >( null );
	const [ confirming, setConfirming ] = useState( false );
	const first = useRef< HTMLInputElement >( null );
	const save = useSaveStripeKeys();
	const check = useStripeCheck();
	const disconnect = useDisconnectStripe();
	const connected = connectionState( stripe ) !== 'not_connected';
	const filled = STRIPE_FIELDS.filter( field => keys[ field ].trim() );
	const mode = modeLabel( stripe.mode );

	const close = () => {
		if ( save.isPending || disconnect.isPending ) {
			return;
		}
		setKeys( EMPTY );
		save.reset();
		check.reset();
		onClose();
	};

	const submit = () => {
		setErrors( {} );
		setFormError( '' );
		save.mutate( Object.fromEntries( filled.map( field => [ field, keys[ field ].trim() ] ) ), {
			onSuccess: () => {
				setKeys( EMPTY );
				save.reset();
				toast( { title: __( 'Stripe keys saved', 'solo-booking' ) } );
				onClose();
			},
			onError: failure => {
				const fieldErrors =
					failure instanceof ApiError
						? ( Object.fromEntries(
								Object.entries( failure.errors ).filter( ( [ key ] ) =>
									( STRIPE_FIELDS as readonly string[] ).includes( key ),
								),
						  ) as Partial< Keys > )
						: {};
				setErrors( fieldErrors );
				const firstInvalid = STRIPE_FIELDS.find( field => fieldErrors[ field ] );
				if ( firstInvalid ) {
					document.getElementById( inputId( firstInvalid ) )?.focus();
				} else {
					setFormError( failure.message );
				}
			},
		} );
	};

	const runCheck = () => {
		setResult( null );
		check.mutate( undefined, {
			onSuccess: setResult,
			onError: failure =>
				setResult( {
					ok: false,
					mode: null,
					error: 'unexpected',
					warning: null,
					message:
						failure instanceof ApiError && failure.status === 429
							? THROTTLED_MESSAGE()
							: checkMessage( { error: 'unexpected', message: '' } ),
				} ),
		} );
	};

	const keyField = ( field: StripeKeyField, autoFocus: boolean ) => {
		const saved = isSaved( stripe, field );
		const secret = field !== 'stripe_publishable_key';
		return (
			<FormField
				key={ field }
				label={ fieldLabel( field ) }
				error={ errors[ field ] }
				hint={ saved ? __( 'Saved — leave blank to keep', 'solo-booking' ) : undefined }
			>
				<Input
					ref={ autoFocus ? first : undefined }
					id={ inputId( field ) }
					name={ field }
					type={ secret ? 'password' : 'text' }
					autoComplete="off"
					spellCheck={ false }
					autoCapitalize="off"
					value={ keys[ field ] }
					placeholder={
						saved
							? __( 'Saved — leave blank to keep', 'solo-booking' )
							: {
									stripe_publishable_key: 'pk_test_…',
									stripe_secret_key: 'sk_test_…',
									stripe_webhook_secret: 'whsec_…',
							  }[ field ]
					}
					onChange={ event => {
						const value = event.target.value;
						setKeys( current => ( { ...current, [ field ]: value } ) );
						setErrors( current => ( { ...current, [ field ]: undefined } ) );
					} }
				/>
			</FormField>
		);
	};

	return (
		<Dialog
			open
			size="md"
			onOpenChange={ next => ! next && close() }
			onOpenAutoFocus={ event => {
				event.preventDefault();
				first.current?.focus();
			} }
			onCloseAutoFocus={ onCloseAutoFocus }
			title={
				connected ? __( 'Manage Stripe', 'solo-booking' ) : __( 'Set up Stripe', 'solo-booking' )
			}
			description={ __(
				'Find your keys in Stripe under Developers → API keys. Card payments start once all three are saved.',
				'solo-booking',
			) }
		>
			<form
				noValidate
				autoComplete="off"
				className="sb-stripe-setup"
				onSubmit={ event => {
					event.preventDefault();
					// React bubbles portal events to the settings form; keep this submit to the dialog.
					event.stopPropagation();
					if ( filled.length ) {
						submit();
					}
				} }
			>
				{ connected && (
					<div className="sb-stripe-status">
						<ul aria-label={ __( 'Saved keys', 'solo-booking' ) }>
							{ STRIPE_FIELDS.map( key => {
								const saved = isSaved( stripe, key );
								return (
									<li key={ key } data-saved={ saved || undefined }>
										<Icon name={ saved ? 'checkCircle' : 'alert' } size={ 15 } />
										<span>{ fieldLabel( key ) }</span>
										<small>
											{ saved ? __( 'Saved', 'solo-booking' ) : __( 'Not saved', 'solo-booking' ) }
										</small>
									</li>
								);
							} ) }
						</ul>
						{ mode && (
							<Badge tone="info" dot={ false }>
								{ mode }
							</Badge>
						) }
					</div>
				) }
				{ stripe.mode_mismatch && <Notice tone="warning">{ MISMATCH_MESSAGE() }</Notice> }
				{ STRIPE_FIELDS.map( ( key, index ) => keyField( key, index === 0 ) ) }
				{ formError && (
					<Notice tone="danger" live="assertive">
						{ formError }
					</Notice>
				) }
				<section className="sb-stripe-webhook" aria-labelledby="sb-stripe-webhook-title">
					<h3 id="sb-stripe-webhook-title">{ __( 'Webhook', 'solo-booking' ) }</h3>
					<p>
						{ __(
							'In Stripe, add a webhook endpoint with this address and these events, then paste its signing secret above.',
							'solo-booking',
						) }
					</p>
					<CopyField
						value={ stripe.webhook_url }
						label={ __( 'Webhook address', 'solo-booking' ) }
					/>
					<p className="sb-stripe-events">
						{ stripe.webhook_events.map( event => (
							<code key={ event }>{ event }</code>
						) ) }
					</p>
					{ ! stripe.webhook_url_secure && (
						<Notice tone="warning">
							{ __(
								'Stripe only sends webhooks to https addresses. Refunds and disputes won’t show up here until this site uses https.',
								'solo-booking',
							) }
						</Notice>
					) }
				</section>
				{ stripe.secret_key_set && (
					<section className="sb-stripe-check" aria-labelledby="sb-stripe-check-title">
						<h3 id="sb-stripe-check-title">{ __( 'Connection', 'solo-booking' ) }</h3>
						<p>
							{ __(
								'Checks the saved secret key and the webhook endpoint with Stripe. The signing secret can’t be checked until Stripe sends an event.',
								'solo-booking',
							) }
						</p>
						<div>
							<Button icon="retry" loading={ check.isPending } onClick={ runCheck }>
								{ __( 'Check connection', 'solo-booking' ) }
							</Button>
						</div>
						{ result && (
							<Notice
								tone={ result.ok ? 'info' : 'danger' }
								live={ result.ok ? 'polite' : 'assertive' }
								className="sb-stripe-result"
							>
								{ checkMessage( result ) }
							</Notice>
						) }
						{ result?.warning && (
							<Notice tone="warning" live="polite" className="sb-stripe-result">
								{ result.warning }
							</Notice>
						) }
					</section>
				) }
				<div className="sb-stripe-actions">
					{ connected && (
						<Button variant="danger" icon="trash" onClick={ () => setConfirming( true ) }>
							{ __( 'Disconnect Stripe', 'solo-booking' ) }
						</Button>
					) }
					<span className="flex-1" />
					<Button onClick={ close } disabled={ save.isPending }>
						{ __( 'Cancel', 'solo-booking' ) }
					</Button>
					<Button
						type="submit"
						variant="primary"
						loading={ save.isPending }
						disabled={ filled.length === 0 }
					>
						{ __( 'Save keys', 'solo-booking' ) }
					</Button>
				</div>
			</form>
			<ConfirmDialog
				open={ confirming }
				onOpenChange={ next => ! disconnect.isPending && setConfirming( next ) }
				tone="danger"
				title={ __( 'Disconnect Stripe?', 'solo-booking' ) }
				description={ __(
					'This removes all three keys from this site. Clients can’t pay by card until you set up Stripe again. Past payments are kept.',
					'solo-booking',
				) }
				confirmLabel={ __( 'Disconnect', 'solo-booking' ) }
				busy={ disconnect.isPending }
				error={ disconnect.error?.message }
				onConfirm={ () =>
					disconnect.mutate( undefined, {
						onSuccess: () => {
							setConfirming( false );
							toast( { title: __( 'Stripe disconnected', 'solo-booking' ) } );
							onClose();
						},
					} )
				}
			/>
		</Dialog>
	);
};

export default StripeSetupDialog;
