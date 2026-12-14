import { useState, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/use-toast';
import Icon from '@/components/atoms/Icon';

interface Exception {
	id: number;
	type: 'block' | 'open';
	title: string | null;
	date: string;
	start: string;
	end: string;
	all_day: boolean;
}

const prettyDate = ( d: string ): string => {
	const date = new Date( `${ d }T00:00:00` );
	return date.toLocaleDateString( undefined, {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	} );
};

const ScheduleExceptions = () => {
	const [ items, setItems ] = useState< Exception[] >( [] );
	const [ type, setType ] = useState< 'block' | 'open' >( 'block' );
	const [ date, setDate ] = useState( '' );
	const [ allDay, setAllDay ] = useState( true );
	const [ start, setStart ] = useState( '09:00' );
	const [ end, setEnd ] = useState( '17:00' );
	const [ title, setTitle ] = useState( '' );
	const [ saving, setSaving ] = useState( false );

	const load = async () => {
		try {
			const res = await api.get< { data: Exception[] } >( 'schedule_exceptions' );
			setItems( res?.data ?? [] );
		} catch {
			setItems( [] );
		}
	};

	useEffect( () => {
		load();
	}, [] );

	// 'open' (custom hours) is always timed; a 'block' can be all-day or a range.
	const timed = type === 'open' || ! allDay;

	const add = async () => {
		if ( ! date ) {
			toast( { variant: 'destructive', title: __( 'Pick a date first', 'solo-booking' ) } );
			return;
		}
		const payload: Record< string, unknown > = { type, date, title: title || null };
		if ( timed ) {
			payload.start_time = `${ start }:00`;
			payload.end_time = `${ end }:00`;
		}
		try {
			setSaving( true );
			await api.post( 'schedule_exceptions', payload );
			setDate( '' );
			setTitle( '' );
			toast( { title: __( 'Saved', 'solo-booking' ) } );
			await load();
		} catch ( e ) {
			toast( {
				variant: 'destructive',
				title: __( 'Could not save', 'solo-booking' ),
				description: e instanceof Error ? e.message : '',
			} );
		} finally {
			setSaving( false );
		}
	};

	const remove = async ( id: number ) => {
		try {
			await api.delete( `schedule_exceptions/${ id }` );
			await load();
		} catch ( e ) {
			toast( {
				variant: 'destructive',
				title: __( 'Could not remove', 'solo-booking' ),
				description: e instanceof Error ? e.message : '',
			} );
		}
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
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: 8,
							fontSize: 13,
							color: 'var(--sb-muted)',
						} }
					>
						<input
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
					disabled={ saving }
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

			{ items.length === 0 ? (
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
			) : (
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
										item.type === 'block' ? 'rgba(192,57,43,0.1)' : 'var(--sb-accent-light)',
									color: item.type === 'block' ? '#c0392b' : 'var(--sb-accent-dark)',
								} }
							>
								{ item.type === 'block'
									? __( 'Time off', 'solo-booking' )
									: __( 'Custom', 'solo-booking' ) }
							</span>
							<div style={ { flex: 1 } }>
								<div style={ { fontWeight: 500, fontSize: 13.5 } }>{ prettyDate( item.date ) }</div>
								<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
									{ item.all_day
										? __( 'All day', 'solo-booking' )
										: `${ item.start } – ${ item.end }` }
									{ item.title ? ` · ${ item.title }` : '' }
								</div>
							</div>
							<button
								type="button"
								onClick={ () => remove( item.id ) }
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
			) }
		</div>
	);
};

export default ScheduleExceptions;
