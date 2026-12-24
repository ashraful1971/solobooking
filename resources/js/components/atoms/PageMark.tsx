import type { ReactElement } from 'react';
import { cn } from '@/lib/utils';
import { TILE_CLASSES } from './DateTile';

// Illustrations copied from design-concepts/coast-v8/{services,clients,payments,settings}.html.
const marks: Record< 'services' | 'clients' | 'payments' | 'settings', ReactElement > = {
	services: (
		<svg width="34" height="34" viewBox="0 0 32 32" strokeLinejoin="round" strokeLinecap="round">
			<path d="M3 21 16 28 29 21" fill="none" stroke="#235a4e" strokeWidth="2.2" />
			<path d="M3 15.5 16 22.5 29 15.5" fill="none" stroke="#579283" strokeWidth="2.2" />
			<path d="M3 10 16 3 29 10 16 17Z" fill="#ee8057" stroke="#dc663c" strokeWidth="1.3" />
		</svg>
	),
	clients: (
		<svg width="34" height="34" viewBox="0 0 34 34">
			<path
				d="M7 6h19a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H7Z"
				fill="#e1efe9"
				stroke="#27584b"
				strokeWidth="1.7"
			/>
			<path
				d="M4 11h5m-5 7h5m-5 7h5"
				fill="none"
				stroke="#27584b"
				strokeLinecap="round"
				strokeWidth="2.4"
			/>
			<circle cx="18" cy="14" r="4" fill="#e6774b" />
			<path d="M11 25q0-6 7-6t7 6Z" fill="#e6774b" />
		</svg>
	),
	payments: (
		<svg width="36" height="36" viewBox="0 0 36 36" fill="none">
			<rect
				x="2"
				y="9"
				width="27"
				height="18"
				rx="3.3"
				transform="rotate(-12 2 9)"
				fill="#ef8055"
				stroke="#d56943"
				strokeWidth="1.3"
			/>
			<rect
				x="6"
				y="12"
				width="27"
				height="18"
				rx="3.3"
				fill="#e6f3ee"
				stroke="#26594e"
				strokeWidth="1.8"
			/>
			<path d="M6 17h27" stroke="#26594e" strokeWidth="3" />
			<path d="M11 25h6" stroke="#26594e" strokeWidth="2" strokeLinecap="round" />
			<circle cx="27" cy="24" r="2" fill="#ee8057" />
		</svg>
	),
	settings: (
		<svg
			width="34"
			height="34"
			viewBox="0 0 36 36"
			fill="none"
			stroke="#245a4f"
			strokeWidth="2.1"
			strokeLinecap="round"
		>
			<path d="M4 9h28M4 18h28M4 27h28" />
			<circle cx="12" cy="9" r="3.8" fill="#ffe1c5" stroke="#db7544" />
			<circle cx="25" cy="18" r="3.8" fill="#d9f0e6" />
			<circle cx="15" cy="27" r="3.8" fill="#d9f0e6" />
		</svg>
	),
};

export type PageMarkName = keyof typeof marks;

const PageMark = ( { name, className }: { name: PageMarkName; className?: string } ) => (
	<div aria-hidden="true" className={ cn( TILE_CLASSES, 'justify-center', className ) }>
		{ marks[ name ] }
	</div>
);

export default PageMark;
