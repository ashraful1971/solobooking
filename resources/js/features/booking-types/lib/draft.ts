import { __, sprintf } from '@wordpress/i18n';
import { centsToDecimal, depositCents, parseMoneyInput } from '@/lib/money';
import type { BookingType, Question } from '@/types/api';
import { effectiveBuffer } from './pricing';
import { type QuestionDraft, questionsToPayload, toQuestionDrafts } from './questions';

export type EditorMode = 'new' | 'edit' | 'duplicate';
export type DepositKind = '' | 'percent' | 'fixed';

export const NAME_MAX = 255;
export const DESCRIPTION_MAX = 2000;
const DURATIONS = [ 15, 30, 45, 60, 90, 120, 180, 240, 480 ];
const BUFFERS = [ 0, 5, 10, 15, 30, 60 ];

/** What the form holds: money as the text the owner typed so it is not reformatted mid-keystroke. */
export interface Draft {
	name: string;
	description: string;
	duration: number;
	priceText: string;
	buffer: number;
	depositKind: DepositKind;
	depositText: string;
	active: boolean;
	questions: QuestionDraft[];
}

export interface ServicePayload {
	name: string;
	description: string;
	duration: number;
	price: number;
	buffer_time: number;
	deposit_type: 'fixed' | 'percent';
	deposit_amount: number;
	active: number;
	questions: Question[];
}

export interface DraftErrors {
	price?: string;
	deposit?: string;
}

export const duplicateName = ( name: string ): string => {
	const suffix = ` ${ __( '(copy)', 'solo-booking' ) }`;
	return (
		Array.from( name )
			.slice( 0, NAME_MAX - suffix.length )
			.join( '' ) + suffix
	);
};

const depositText = ( kind: DepositKind, amount: number ): string => {
	if ( kind === 'fixed' ) {
		return centsToDecimal( amount );
	}
	return kind === 'percent' ? String( amount ) : '';
};

export const toDraft = ( record: BookingType | null, mode: EditorMode ): Draft => {
	if ( ! record ) {
		return {
			name: '',
			description: '',
			duration: 60,
			priceText: '',
			buffer: 0,
			depositKind: '',
			depositText: '',
			active: true,
			questions: [],
		};
	}
	const amount = record.deposit_amount ?? 0;
	const kind: DepositKind =
		record.price > 0 && amount > 0 && record.deposit_type ? record.deposit_type : '';
	return {
		name: mode === 'duplicate' ? duplicateName( record.name ) : record.name,
		description: record.description ?? '',
		duration: record.duration,
		priceText: record.price ? centsToDecimal( record.price ) : '',
		buffer: record.buffer_time ?? 0,
		depositKind: kind,
		depositText: depositText( kind, amount ),
		active: mode === 'duplicate' ? false : record.active ?? true,
		questions: toQuestionDrafts( record.questions ),
	};
};

const priceCents = ( draft: Draft ): number => parseMoneyInput( draft.priceText ).cents ?? 0;

/**
 * A free service cannot take a deposit.
 * @param draft
 */
export const effectiveDepositKind = ( draft: Draft ): DepositKind =>
	priceCents( draft ) > 0 ? draft.depositKind : '';

export const validateDraft = ( draft: Draft ): DraftErrors => {
	const price = parseMoneyInput( draft.priceText );
	if ( price.error ) {
		return { price: price.error };
	}
	const kind = effectiveDepositKind( draft );
	if ( kind === 'percent' ) {
		const text = draft.depositText.trim();
		const percent = Number( text );
		if ( ! /^\d+$/.test( text ) || percent < 1 || percent > 100 ) {
			return { deposit: __( 'Enter a whole percentage from 1 to 100.', 'solo-booking' ) };
		}
	}
	if ( kind === 'fixed' ) {
		const deposit = parseMoneyInput( draft.depositText );
		if ( deposit.error ) {
			return { deposit: deposit.error };
		}
		if ( ! deposit.cents || deposit.cents <= 0 ) {
			return { deposit: __( 'Enter a deposit above zero.', 'solo-booking' ) };
		}
		if ( deposit.cents > ( price.cents ?? 0 ) ) {
			return { deposit: __( 'The deposit cannot be more than the price.', 'solo-booking' ) };
		}
	}
	return {};
};

export const draftToPayload = ( draft: Draft ): ServicePayload => {
	const kind = effectiveDepositKind( draft );
	let amount = 0;
	if ( kind === 'percent' ) {
		amount = Number( draft.depositText );
	} else if ( kind === 'fixed' ) {
		amount = parseMoneyInput( draft.depositText ).cents ?? 0;
	}
	return {
		name: draft.name.trim(),
		description: draft.description.trim(),
		duration: draft.duration,
		price: priceCents( draft ),
		buffer_time: draft.buffer,
		deposit_type: kind === 'percent' ? 'percent' : 'fixed',
		deposit_amount: amount,
		active: Number( draft.active ),
		questions: questionsToPayload( draft.questions ),
	};
};

/**
 * Re-save an existing service with only its editable fields (the switch and menu use this).
 * @param service
 * @param active
 */
export const recordToPayload = ( service: BookingType, active: boolean ): ServicePayload =>
	draftToPayload( { ...toDraft( service, 'edit' ), active } );

export const estimate = (
	draft: Draft,
	defaultBuffer: number,
): { minutes: number; deposit: number } => {
	const payload = draftToPayload( draft );
	const valid = ! validateDraft( draft ).deposit;
	return {
		minutes: payload.duration + effectiveBuffer( payload.buffer_time, defaultBuffer ),
		deposit: valid
			? depositCents( payload.price, payload.deposit_type, payload.deposit_amount )
			: 0,
	};
};

/**
 * Menu choices, always including the current value so an older one is never silently changed.
 * @param base
 * @param current
 */
const withCurrent = ( base: number[], current: number ): number[] =>
	base.includes( current ) ? base : [ ...base, current ].sort( ( a, b ) => a - b );

export const durationOptions = ( current: number ): number[] => withCurrent( DURATIONS, current );
export const bufferOptions = ( current: number ): number[] => withCurrent( BUFFERS, current );

export const bufferOptionLabel = ( minutes: number, defaultBuffer: number ): string => {
	if ( minutes === 0 ) {
		return defaultBuffer > 0
			? sprintf(
					/* translators: %d: the default buffer in minutes */
					__( 'Default (%d min)', 'solo-booking' ),
					defaultBuffer,
			  )
			: __( 'None', 'solo-booking' );
	}
	return sprintf(
		/* translators: %d: minutes */
		__( '%d min', 'solo-booking' ),
		minutes,
	);
};
