import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { LuCheck } from 'react-icons/lu';
import {
	formatDay,
	displayTimeZone,
	formatTimeRange,
	slotTimes,
	timeZoneLabel,
} from '../lib/timezone';
import { getConfig, type Confirmation } from '../types';

interface Props {
	confirmation: Confirmation;
	onReset: () => void;
}

export default function ConfirmationScreen( { confirmation, onReset }: Props ) {
	const heading = useRef< HTMLHeadingElement >( null );
	const zone = displayTimeZone();
	const times = slotTimes( confirmation.date, confirmation.startTime );

	useEffect( () => {
		heading.current?.focus();
	}, [] );

	return (
		<div className="space-y-3 text-center">
			<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
				<LuCheck className="h-6 w-6" aria-hidden="true" />
			</div>
			<h2 ref={ heading } tabIndex={ -1 } className="text-xl font-semibold focus:outline-none">
				{ __( "You're booked!", 'solo-booking' ) }
			</h2>
			<p className="text-zinc-700">
				{ getConfig().success_message ||
					__( 'Thank you! Your booking is confirmed.', 'solo-booking' ) }
			</p>
			<div className="rounded-lg bg-zinc-100 px-3 py-3 text-sm">
				<p className="font-semibold text-zinc-900">{ confirmation.service }</p>
				<p className="text-zinc-700">{ formatDay( times.start, zone ) }</p>
				<p className="text-zinc-700">
					{ formatTimeRange( times, zone ) } · { timeZoneLabel( zone, times.start ) }
				</p>
			</div>
			<button
				type="button"
				onClick={ onReset }
				className="min-h-11 rounded-lg px-3 text-sm font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
			>
				{ __( 'Book another', 'solo-booking' ) }
			</button>
		</div>
	);
}
