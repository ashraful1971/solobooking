import { useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import SectionHeader from '@/components/molecules/SectionHeader';
import TabBar from '@/components/molecules/TabBar';
import SaveRow from '@/components/molecules/SaveRow';
import Icon from '@/components/atoms/Icon';
import Toggle from '@/components/atoms/Toggle';
import FormField from '@/components/molecules/FormField';
import WorkingDaysInput from '@/components/WorkingDaysInput';
import ScheduleExceptions from '../components/ScheduleExceptions';

interface AvailabilityPanelProps {
	settings: Record< string, string >;
	onChange: ( key: string, val: unknown ) => void;
	onSave: () => void;
	isLoading: boolean;
}

const getSubTabs = () => [
	{ key: 'weekly', label: __( 'Weekly Schedule', 'solo-booking' ) },
	{ key: 'custom', label: __( 'Time Off', 'solo-booking' ) },
	{ key: 'buffer', label: __( 'Buffer & Notice', 'solo-booking' ) },
];

const BUFFER_OPTIONS = [ 0, 5, 10, 15, 30 ];

/* translators: %d: number of hours */
const HOUR_LABEL = ( n: number ) => sprintf( _n( '%d hour', '%d hours', n, 'solo-booking' ), n );
/* translators: %d: number of weeks */
const WEEK_LABEL = ( n: number ) => sprintf( _n( '%d week', '%d weeks', n, 'solo-booking' ), n );
/* translators: %d: number of months */
const MONTH_LABEL = ( n: number ) => sprintf( _n( '%d month', '%d months', n, 'solo-booking' ), n );

const getNoticeOptions = () => [
	{ value: '1', label: HOUR_LABEL( 1 ) },
	{ value: '2', label: HOUR_LABEL( 2 ) },
	{ value: '4', label: HOUR_LABEL( 4 ) },
	{ value: '12', label: HOUR_LABEL( 12 ) },
	{ value: '24', label: HOUR_LABEL( 24 ) },
	{ value: '48', label: HOUR_LABEL( 48 ) },
];

const getAdvanceOptions = () => [
	{ value: '14', label: WEEK_LABEL( 2 ) },
	{ value: '30', label: MONTH_LABEL( 1 ) },
	{ value: '60', label: MONTH_LABEL( 2 ) },
	{ value: '90', label: MONTH_LABEL( 3 ) },
	{ value: '180', label: MONTH_LABEL( 6 ) },
];

const BufferChips = ( { value, onChange }: { value: number; onChange: ( v: number ) => void } ) => (
	<div style={ { display: 'flex', gap: 6, flexWrap: 'wrap' } }>
		{ BUFFER_OPTIONS.map( v => (
			<button
				key={ v }
				type="button"
				onClick={ () => onChange( v ) }
				style={ {
					fontSize: 13,
					fontWeight: 500,
					padding: '8px 14px',
					borderRadius: 8,
					border: value === v ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
					background: value === v ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
					color: value === v ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
					cursor: 'pointer',
					fontFamily: 'inherit',
				} }
			>
				{ v === 0
					? __( 'None', 'solo-booking' )
					: sprintf(
							/* translators: %d: buffer time in minutes */
							__( '%dm', 'solo-booking' ),
							v,
					  ) }
			</button>
		) ) }
	</div>
);

const AvailabilityPanel = ( { settings, onChange, onSave, isLoading }: AvailabilityPanelProps ) => {
	const [ tab, setTab ] = useState( 'weekly' );
	const bufferAfter = Number( settings.buffer_after ?? 0 );

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<SectionHeader
				title={ __( 'Availability', 'solo-booking' ) }
				sub={ __( 'Control exactly when clients can book with you', 'solo-booking' ) }
			/>

			<TabBar tabs={ getSubTabs() } active={ tab } onChange={ setTab } size="sm" />

			{ /* ── Weekly schedule ── */ }
			{ tab === 'weekly' && (
				<div style={ { display: 'flex', flexDirection: 'column', gap: 16 } }>
					<div
						style={ {
							background: 'var(--sb-bg)',
							borderRadius: 10,
							padding: '13px 15px',
							fontSize: 13,
							color: 'var(--sb-muted)',
							lineHeight: 1.6,
						} }
					>
						{ __(
							'Set your regular weekly hours. Clients can only book during these times.',
							'solo-booking',
						) }
					</div>
					<WorkingDaysInput
						label=""
						name="availability"
						value={ settings.availability }
						minuteInterval={ 30 }
						onChange={ ( name: string, val: unknown ) => onChange( name, val ) }
					/>
				</div>
			) }

			{ /* ── Time off & custom hours ── */ }
			{ tab === 'custom' && (
				<div style={ { display: 'flex', flexDirection: 'column', gap: 16 } }>
					<div
						style={ {
							background: 'var(--sb-bg)',
							borderRadius: 10,
							padding: '13px 15px',
							fontSize: 13,
							color: 'var(--sb-muted)',
							lineHeight: 1.6,
						} }
					>
						{ __(
							'Block out holidays and time off, or set custom hours for a specific date. These override your weekly schedule and save instantly.',
							'solo-booking',
						) }
					</div>
					<ScheduleExceptions />
				</div>
			) }

			{ /* ── Buffer & notice ── */ }
			{ tab === 'buffer' && (
				<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
					<div>
						<label
							style={ {
								fontSize: 12.5,
								fontWeight: 500,
								color: 'var(--sb-muted)',
								display: 'block',
								marginBottom: 10,
							} }
						>
							{ __( 'Buffer after sessions', 'solo-booking' ) }
						</label>
						<BufferChips
							value={ bufferAfter }
							onChange={ v => onChange( 'buffer_after', String( v ) ) }
						/>
						<div style={ { fontSize: 12, color: 'var(--sb-muted)', marginTop: 7 } }>
							{ __( 'Recovery / wrap-up time blocked after each session ends.', 'solo-booking' ) }
						</div>
					</div>

					<div style={ { height: 1, background: 'var(--sb-border)' } } />

					<div className="sb-grid-2">
						<FormField label={ __( 'Minimum booking notice', 'solo-booking' ) }>
							<select
								className="sb-input"
								value={ settings.min_notice ?? '1' }
								onChange={ e => onChange( 'min_notice', e.target.value ) }
							>
								{ getNoticeOptions().map( o => (
									<option key={ o.value } value={ o.value }>
										{ o.label }
									</option>
								) ) }
							</select>
						</FormField>
						<FormField label={ __( 'Max days in advance', 'solo-booking' ) }>
							<select
								className="sb-input"
								value={ settings.max_advance ?? '30' }
								onChange={ e => onChange( 'max_advance', e.target.value ) }
							>
								{ getAdvanceOptions().map( o => (
									<option key={ o.value } value={ o.value }>
										{ o.label }
									</option>
								) ) }
							</select>
						</FormField>
					</div>
				</div>
			) }

			<SaveRow onSave={ onSave } isLoading={ isLoading } />
		</div>
	);
};

export default AvailabilityPanel;
