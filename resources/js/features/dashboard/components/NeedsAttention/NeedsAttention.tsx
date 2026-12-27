import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import SectionHeading from '@/components/molecules/SectionHeading';
import { formatTime } from '@/lib/format';
import { useReducedMotion } from '@/lib/motion';
import { move } from '../../lib/animate';
import { relativeDayTime } from '../../lib/relativeDay';
import type { AttentionItem } from '../../types';
import { HOVER_SURFACE } from '../Agenda/AgendaRow';
import { cn } from '@/lib/utils';

interface NeedsAttentionProps {
	total: number;
	items: AttentionItem[];
	today: string;
	onOpen: ( item: AttentionItem ) => void;
}

const RAYS = 10;

// Reference: design-concepts/coast-v8/style.css (.pending, #review, .resolved); motion.js celebrateReview.
const NeedsAttention = ( { total, items, today, onOpen }: NeedsAttentionProps ) => {
	const reduced = useReducedMotion();
	const previous = useRef( total );
	const seal = useRef< HTMLSpanElement >( null );
	const [ burst, setBurst ] = useState( false );
	const resolved = total === 0;

	useEffect( () => {
		const justCleared = previous.current > 0 && total === 0;
		previous.current = total;
		if ( ! justCleared || reduced ) {
			return;
		}
		setBurst( true );
		const timer = window.setTimeout( () => setBurst( false ), 700 );
		return () => window.clearTimeout( timer );
	}, [ total, reduced ] );

	useEffect( () => {
		if ( burst ) {
			Array.from( seal.current?.querySelectorAll( 'i' ) ?? [] ).forEach( ( ray, index ) =>
				move(
					ray,
					[
						{ opacity: 0, transform: `rotate(${ index * 36 }deg) translateY(-15px) scaleY(.15)` },
						{
							opacity: 1,
							transform: `rotate(${ index * 36 }deg) translateY(-22px) scaleY(1)`,
							offset: 0.36,
						},
						{ opacity: 0, transform: `rotate(${ index * 36 }deg) translateY(-30px) scaleY(.2)` },
					],
					550,
					100 + ( index % 2 ) * 30,
					false,
				),
			);
		}
	}, [ burst ] );

	return (
		<Panel aria-labelledby="dashboard-attention-title" className="pb-[19px]">
			<SectionHeading
				id="dashboard-attention-title"
				icon={ resolved ? 'check' : 'bell' }
				tone={ resolved ? 'resolved' : 'attention' }
				title={
					resolved ? __( 'All caught up', 'solo-booking' ) : __( 'Needs attention', 'solo-booking' )
				}
				count={ resolved ? undefined : total }
			/>
			{ resolved ? (
				<p role="status" className="mt-[17px] flex items-center gap-[10px] text-body text-muted">
					<span
						ref={ seal }
						className="relative inline-flex size-[37px] shrink-0 items-center justify-center rounded-full bg-success-bg text-success-fg"
					>
						<Icon name="check" size={ 16 } />
						{ burst &&
							Array.from( { length: RAYS }, ( _, index ) => (
								<i
									key={ index }
									aria-hidden="true"
									className={ cn(
										'pointer-events-none absolute start-[calc(50%-1px)] top-[calc(50%-3px)] h-[6px] w-[2px] rounded-[3px] bg-[var(--sb-color-ray-a)] opacity-0',
										index % 2 === 1 && 'bg-[var(--sb-color-ray-b)]',
										index % 3 === 2 && 'bg-[var(--sb-color-ray-c)]',
									) }
								/>
							) ) }
					</span>
					{ __( 'No bookings need your attention.', 'solo-booking' ) }
				</p>
			) : (
				<ul className="mt-[17px] grid gap-3">
					{ items.map( item => (
						<li key={ item.id }>
							<button
								type="button"
								onClick={ () => onOpen( item ) }
								className={ cn(
									HOVER_SURFACE,
									'grid min-h-12 w-full cursor-pointer grid-cols-[37px_minmax(0,1fr)_auto_14px] items-center gap-[10px] text-start before:-inset-y-[6px] max-laptop:grid-cols-[37px_minmax(0,1fr)_auto]',
								) }
							>
								<Avatar name={ item.name } seed={ String( item.booking_type_id ) } />
								<span className="min-w-0">
									<b className="block truncate text-base font-[600]">{ item.name }</b>
									<small className="mt-[3px] block truncate text-xs font-[430] text-muted">
										{ relativeDayTime(
											item.start_local,
											today,
											formatTime( item.start_local.slice( 11 ) ),
										) }
									</small>
								</span>
								<Badge tone="warning">
									{ item.reason === 'cash_due'
										? __( 'Payment due', 'solo-booking' )
										: __( 'Pending', 'solo-booking' ) }
								</Badge>
								<Icon name="chevronRight" size={ 14 } className="text-chevron max-laptop:hidden" />
							</button>
						</li>
					) ) }
				</ul>
			) }
		</Panel>
	);
};

export default NeedsAttention;
