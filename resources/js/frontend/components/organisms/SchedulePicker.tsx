import { __ } from '@wordpress/i18n';
import type { ReactNode } from 'react';
import type { SlotRecord } from '../../types';
import { shortDate } from '../../flow/format';
import { nextDaySuggestion } from '../../flow/slots';
import Icon from '../atoms/Icon';
import HourCycleToggle from '../molecules/HourCycleToggle';
import MonthGrid from '../molecules/MonthGrid';
import SlotList from '../molecules/SlotList';
import WeekStrip from '../molecules/WeekStrip';
import ZonePicker from '../molecules/ZonePicker';
import { useLocale } from '../locale';

interface Props {
	variant: 'month' | 'week';
	date: string;
	byDate: Map< string, SlotRecord[] >;
	zone: string;
	businessTz: string;
	browserTz: string;
	hour12: boolean;
	weekStart: number;
	footer?: ReactNode;
	onPickDate: ( date: string ) => void;
	onPickSlot: ( slot: SlotRecord, date: string ) => void;
	onZone: ( zone: string ) => void;
	onHour12: ( hour12: boolean ) => void;
}

export default function SchedulePicker( props: Props ) {
	const locale = useLocale();
	const { variant, date, byDate, zone, hour12, onPickDate, onPickSlot } = props;
	const times = byDate.get( date ) ?? [];
	const suggestion = nextDaySuggestion( byDate, date );
	return (
		<>
			<div className="schedule">
				<div className="days">
					{ variant === 'week' ? (
						<WeekStrip date={ date } byDate={ byDate } onPick={ onPickDate } />
					) : (
						<MonthGrid
							date={ date }
							byDate={ byDate }
							weekStart={ props.weekStart }
							onPick={ onPickDate }
						/>
					) }
				</div>
				<div className="hours">
					<div className="line slots-title">
						<b aria-live="polite">{ shortDate( date, locale ) }</b>
						<HourCycleToggle hour12={ hour12 } onChange={ props.onHour12 } />
					</div>
					<SlotList
						date={ date }
						records={ times }
						zone={ zone }
						hour12={ hour12 }
						onPick={ onPickSlot }
					/>
					{ suggestion && (
						<div className="more-times">
							<div className="line">
								<b>{ shortDate( suggestion.date, locale ) }</b>
								<button
									type="button"
									className="more"
									onClick={ () => onPickDate( suggestion.date ) }
								>
									{ __( 'View all', 'solo-booking' ) }
									<Icon name="arrow" />
								</button>
							</div>
							<SlotList
								date={ suggestion.date }
								records={ suggestion.records }
								zone={ zone }
								hour12={ hour12 }
								onPick={ onPickSlot }
							/>
						</div>
					) }
				</div>
			</div>
			<div className="bottom">
				<ZonePicker
					zone={ zone }
					businessTz={ props.businessTz }
					browserTz={ props.browserTz }
					at={ times[ 0 ]?.startMs ?? Date.now() }
					onChange={ props.onZone }
				/>
				{ props.footer }
			</div>
		</>
	);
}
