import { __, sprintf } from '@wordpress/i18n';
import type { ServiceOption, SlotRecord } from '../../types';
import {
	formatDuration,
	formatRange,
	formatTime,
	longDate,
	priceLabel,
	shortDate,
} from '../../flow/format';
import { localDate } from '../../flow/slots';
import { cityName } from '../../flow/zones';
import Icon from '../atoms/Icon';
import { useLocale } from '../locale';

interface Props {
	service: ServiceOption;
	slot: SlotRecord | null;
	zone: string;
	businessTz: string;
	hour12: boolean;
	onChangeService?: () => void;
	onChangeTime?: () => void;
}

export default function Summary( {
	service,
	slot,
	zone,
	businessTz,
	hour12,
	onChangeService,
	onChangeTime,
}: Props ) {
	const locale = useLocale();
	const otherZone =
		slot &&
		zone !== businessTz &&
		formatTime( slot.startMs, zone, false, locale ) + localDate( slot.startMs, zone ) !==
			formatTime( slot.startMs, businessTz, false, locale ) + localDate( slot.startMs, businessTz );
	return (
		<div className="summary">
			<div className="item">
				<Icon name="sparkle" />
				<span>
					<b>{ service.name }</b>
					<small>
						{ formatDuration( service.duration ) } ·{ ' ' }
						{ priceLabel( service.price, service.currency ) }
					</small>
				</span>
				{ onChangeService && (
					<button
						type="button"
						className="square"
						aria-label={ __( 'Change service', 'solo-booking' ) }
						title={ __( 'Change service', 'solo-booking' ) }
						onClick={ onChangeService }
					>
						<Icon name="edit" />
					</button>
				) }
			</div>
			{ slot && (
				<div className="item">
					<Icon name="calendar" />
					<span>
						<b>{ longDate( localDate( slot.startMs, zone ), locale ) }</b>
						<small>
							{ formatRange( slot.startMs, slot.endMs, zone, hour12, locale ) }
							<br />{ ' ' }
							{ sprintf(
								/* translators: %s: city of the time zone, e.g. "New York" */
								__( '%s time', 'solo-booking' ),
								cityName( zone ),
							) }
						</small>
						{ otherZone && (
							<small>
								{ sprintf(
									/* translators: 1: short date, 2: time, 3: city of the business time zone */
									__( '%1$s · %2$s in %3$s', 'solo-booking' ),
									shortDate( slot.businessDate, locale ),
									formatTime( slot.startMs, businessTz, hour12, locale ),
									cityName( businessTz ),
								) }
							</small>
						) }
					</span>
					{ onChangeTime && (
						<button
							type="button"
							className="square"
							aria-label={ __( 'Change date and time', 'solo-booking' ) }
							title={ __( 'Change date and time', 'solo-booking' ) }
							onClick={ onChangeTime }
						>
							<Icon name="edit" />
						</button>
					) }
				</div>
			) }
		</div>
	);
}
