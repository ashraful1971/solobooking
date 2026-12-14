import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';
import Icon from '@/components/atoms/Icon';
import { ErrorState } from '@/components/molecules/StateViews';
import { formatDate, formatTime } from '@/lib/format';
import { useAddScheduleException, useDeleteScheduleException, useScheduleExceptions } from '../api';

const formatDay = ( date: string ): string =>
	formatDate( date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } );

const ScheduleExceptions = () => {
	const [ type, setType ] = useState< 'block' | 'open' >( 'block' );
	const [ date, setDate ] = useState( '' );
	const [ allDay, setAllDay ] = useState( true );
	const [ start, setStart ] = useState( '09:00' );
	const [ end, setEnd ] = useState( '17:00' );
	const [ title, setTitle ] = useState( '' );
	const { data: items = [], isPending, isError, error, refetch } = useScheduleExceptions();
	const addException = useAddScheduleException();
	const deleteException = useDeleteScheduleException();

	// 'open' (custom hours) is always timed; a 'block' can be all-day or a range.
	const timed = type === 'open' || ! allDay;

	const add = () => {
		if ( ! date ) {
			toast( { variant: 'destructive', title: __( 'Pick a date first', 'solo-booking' ) } );
			return;
		}
		const payload: Record< string, unknown > = { type, date, title: title || null };
		if ( timed ) {
			payload.start_time = `${ start }:00`;
			payload.end_time = `${ end }:00`;
		}
		addException.mutate( payload, {
			onSuccess: () => {
				setDate( '' );
				setTitle( '' );
			},
		} );
	};

	const renderList = () => {
		if ( isPending ) {
			return null;
		}
		if ( isError ) {
			return <ErrorState message={ error.message } onRetry={ refetch } />;
		}
		if ( items.length === 0 ) {
			return (
				<div
					style={ {
						fontSize: 13,
						color: 'var(--sb-muted)',
						textAlign: 'center',
						padding: '16px 0',
					} }
				>
					{ __( 'No time off or custom hours yet.', 'solo-booking' ) }
				</div>
			);
		}
		return (
			<div style={ { display: 'flex', flexDirection: 'column', gap: 8 } }>
				{ items.map( item => (
					<div
						key={ item.id }
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: 12,
							padding: '12px 14px',
							background: 'var(--sb-card)',
							border: '1px solid var(--sb-border)',
							borderRadius: 10,
						} }
					>
						<span
							style={ {
								fontSize: 11,
								fontWeight: 600,
								padding: '3px 8px',
								borderRadius: 6,
								background:
									item.type === 'block' ? 'var(--sb-red-light)' : 'var(--sb-accent-light)',
								color: item.type === 'block' ? 'var(--sb-red)' : 'var(--sb-accent-dark)',
							} }
						>
							{ item.type === 'block'
								? __( 'Time off', 'solo-booking' )
								: __( 'Custom', 'solo-booking' ) }
						</span>
						<div style={ { flex: 1 } }>
							<div style={ { fontWeight: 500, fontSize: 13.5 } }>{ formatDay( item.date ) }</div>
							<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
								{ item.all_day
									? __( 'All day', 'solo-booking' )
									: `${ formatTime( item.start ) } – ${ formatTime( item.end ) }` }
								{ item.title ? ` · ${ item.title }` : '' }
							</div>
						</div>
						<button
							type="button"
							className="sb-icon-btn"
							aria-label={ __( 'Remove', 'solo-booking' ) }
							onClick={ () => deleteException.mutate( item.id ) }
							style={ {
								background: 'none',
								border: 'none',
								color: 'var(--sb-muted)',
								cursor: 'pointer',
								padding: 4,
								display: 'flex',
							} }
						>
							<Icon name="trash" size={ 15 } />
						</button>
					</div>
				) ) }
			</div>
		);
	};

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 16 } }>
			<div
				style={ {
					background: 'var(--sb-bg)',
					borderRadius: 10,
					padding: 16,
					display: 'flex',
					flexDirection: 'column',
					gap: 12,
				} }
			>
				<div style={ { display: 'flex', gap: 8 } }>
					{ (
						[
							[ 'block', __( 'Time off', 'solo-booking' ) ],
							[ 'open', __( 'Custom hours', 'solo-booking' ) ],
						] as const
					 ).map( ( [ v, label ] ) => (
						<button
							key={ v }
							type="button"
							className="sb-tab-btn"
							onClick={ () => setType( v ) }
							style={ {
								flex: 1,
								fontSize: 13,
								fontWeight: 500,
								padding: '8px 6px',
								borderRadius: 8,
								border: type === v ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
								background: type === v ? 'var(--sb-accent-light)' : 'var(--sb-card)',
								color: type === v ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
								cursor: 'pointer',
								fontFamily: 'inherit',
							} }
						>
							{ label }
						</button>
					) ) }
				</div>

				<div className="sb-grid-2" style={ { gap: 10 } }>
					<input
						className="sb-input"
						type="date"
						value={ date }
						onChange={ e => setDate( e.target.value ) }
					/>
					<input
						className="sb-input"
						placeholder={ __( 'Label (optional)', 'solo-booking' ) }
						value={ title }
						onChange={ e => setTitle( e.target.value ) }
					/>
				</div>

				{ type === 'block' && (
					<label
						htmlFor="sb-exception-all-day"
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: 8,
							fontSize: 13,
							color: 'var(--sb-muted)',
						} }
					>
						<input
							id="sb-exception-all-day"
							type="checkbox"
							checked={ allDay }
							onChange={ e => setAllDay( e.target.checked ) }
						/>
						{ __( 'Block the whole day', 'solo-booking' ) }
					</label>
				) }

				{ timed && (
					<div className="sb-grid-2" style={ { gap: 10 } }>
						<input
							className="sb-input"
							type="time"
							value={ start }
							onChange={ e => setStart( e.target.value ) }
						/>
						<input
							className="sb-input"
							type="time"
							value={ end }
							onChange={ e => setEnd( e.target.value ) }
						/>
					</div>
				) }

				<button
					type="button"
					className="sb-btn sb-btn-primary"
					onClick={ add }
					disabled={ addException.isPending }
					style={ {
						alignSelf: 'flex-start',
						display: 'inline-flex',
						alignItems: 'center',
						gap: 6,
					} }
				>
					<Icon name="plus" size={ 14 } /> { __( 'Add', 'solo-booking' ) }
				</button>
			</div>

			{ renderList() }
		</div>
	);
};

export default ScheduleExceptions;
