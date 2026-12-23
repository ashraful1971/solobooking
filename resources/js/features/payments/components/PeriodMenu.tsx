import { forwardRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Menu from '@/components/molecules/Menu';
import { periodLabel, presetKeys, type PeriodChoice, type PresetKey } from '../lib/period';

interface PeriodMenuProps {
	period: PeriodChoice;
	onPreset: ( key: PresetKey ) => void;
	onCustom: () => void;
}

// Reference: design-concepts/coast-v8/payments.js (togglePeriod, #period-menu).
const PeriodMenu = forwardRef< HTMLButtonElement, PeriodMenuProps >(
	( { period, onPreset, onCustom }, ref ) => (
		<Menu
			label={ __( 'Choose date range', 'solo-booking' ) }
			align="end"
			trigger={
				<Button
					ref={ ref }
					icon="calendar"
					trailingIcon="chevronDown"
					className="max-[530px]:gap-[5px] max-[530px]:px-[9px] max-[530px]:text-[12px] max-[375px]:[&>svg:first-child]:hidden [&>svg:last-child]:text-muted"
				>
					{ periodLabel( period.key ) }
				</Button>
			}
			items={ [
				...presetKeys().map( key => ( {
					label: periodLabel( key ),
					checked: period.key === key,
					onSelect: () => onPreset( key ),
				} ) ),
				{
					label: periodLabel( 'custom' ),
					checked: period.key === 'custom',
					onSelect: onCustom,
				},
			] }
		/>
	),
);

export default PeriodMenu;
