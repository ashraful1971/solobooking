import { cn } from '@/lib/utils';
import type { BookingType } from '@/types/api';
import { TILE_CLASSES, tileColorOf, tileInitial } from '../lib/tile';

// Reference: design-concepts/coast-v8/services.css (.symbol). Decorative: the name carries the meaning.
const ServiceTile = ( {
	service,
}: {
	service: Pick< BookingType, 'id' | 'name' | 'tile_color' >;
} ) => (
	<span
		aria-hidden="true"
		className={ cn(
			'grid size-[43px] flex-none place-items-center rounded-[13px] text-[18px] leading-none font-[610] tracking-[-0.035em] inset-ring-1 inset-ring-black/[0.03] transition-transform duration-[250ms] ease-spring group-hover/pick:-translate-y-px group-hover/pick:scale-[1.04] max-[1251px]:size-9 max-[1251px]:rounded-[11px] max-[631px]:translate-y-[10px]',
			TILE_CLASSES[ tileColorOf( service ) ],
		) }
	>
		{ tileInitial( service.name ) }
	</span>
);

export default ServiceTile;
