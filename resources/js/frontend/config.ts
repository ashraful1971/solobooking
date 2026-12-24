import { DEFAULT_FORM_DESIGN, isFormDesign, type FormDesign } from '@/lib/formDesigns';
import { weekStartsOn } from '@/lib/week';
import { availablePaymentMethods } from './lib/payments';
import { getLocale } from './lib/locale';
import { businessTimeZone } from './lib/timezone';
import { getConfig, type PaymentChoice } from './types';

export interface VisitorConfig {
	design: FormDesign;
	businessTz: string;
	businessName: string;
	businessEmail: string;
	ownerName: string;
	bio: string;
	maxAdvance: number;
	weekStart: number;
	styleUrl: string;
	successMessage: string;
	redirectUrl: string;
	methods: PaymentChoice[];
	stripeKey: string;
	/** The page locale (`<html lang>`), read once here for every formatter. */
	locale: string;
}

/**
 * The mount's `data-design`, else `soloBooking.design`, else Coast; URL parameters are never read.
 * @param mount
 */
export function readDesign( mount?: HTMLElement | null ): FormDesign {
	const candidates = [ mount?.dataset.design, getConfig().design ];
	return ( candidates.find( isFormDesign ) as FormDesign | undefined ) ?? DEFAULT_FORM_DESIGN;
}

export function readConfig( mount?: HTMLElement | null ): VisitorConfig {
	const config = getConfig();
	const maxAdvance = Number( config.max_advance ?? 30 );
	return {
		design: readDesign( mount ),
		stripeKey: config.stripe_key ?? '',
		locale: getLocale(),
		businessTz: businessTimeZone(),
		businessName: config.business_name ?? '',
		businessEmail: config.business_email ?? '',
		ownerName: ( config.owner_name ?? '' ).trim(),
		bio: ( config.bio ?? '' ).trim(),
		maxAdvance: Number.isFinite( maxAdvance ) && maxAdvance >= 0 ? Math.floor( maxAdvance ) : 30,
		weekStart: weekStartsOn(),
		styleUrl: config.style_url || `${ config.plugin_url ?? '' }build/frontend.css`,
		successMessage: config.success_message ?? '',
		redirectUrl: config.redirect_url ?? '',
		methods: availablePaymentMethods(),
	};
}
