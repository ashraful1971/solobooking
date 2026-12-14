import type { ReactNode } from 'react';

export type IconName =
	| 'grid'
	| 'calendar'
	| 'list'
	| 'settings'
	| 'plus'
	| 'chevronRight'
	| 'chevronDown'
	| 'clock'
	| 'dollar'
	| 'users'
	| 'check'
	| 'x'
	| 'edit'
	| 'trash'
	| 'copy'
	| 'eye'
	| 'link'
	| 'bell'
	| 'card'
	| 'search'
	| 'filter'
	| 'arrowUp'
	| 'arrowDown'
	| 'globe'
	| 'zap'
	| 'info'
	| 'upload'
	| 'download'
	| 'toggle'
	| 'toggleOff';

interface IconProps {
	name: IconName;
	size?: number;
	stroke?: string;
	fill?: string;
	className?: string;
}

const paths: Record< IconName, ReactNode > = {
	grid: (
		<>
			<rect x="3" y="3" width="7" height="7" rx="1.5" />
			<rect x="14" y="3" width="7" height="7" rx="1.5" />
			<rect x="3" y="14" width="7" height="7" rx="1.5" />
			<rect x="14" y="14" width="7" height="7" rx="1.5" />
		</>
	),
	calendar: (
		<>
			<rect x="3" y="4" width="18" height="17" rx="2.5" />
			<path d="M3 9h18M8 2v4M16 2v4" />
		</>
	),
	list: (
		<>
			<path d="M8 6h13M8 12h13M8 18h13" />
			<circle cx="3" cy="6" r="1.2" fill="currentColor" />
			<circle cx="3" cy="12" r="1.2" fill="currentColor" />
			<circle cx="3" cy="18" r="1.2" fill="currentColor" />
		</>
	),
	settings: (
		<>
			<circle cx="12" cy="12" r="3" />
			<path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
		</>
	),
	plus: <path d="M12 5v14M5 12h14" />,
	chevronRight: <path d="M9 18l6-6-6-6" />,
	chevronDown: <path d="M6 9l6 6 6-6" />,
	clock: (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 7v5l3 3" />
		</>
	),
	dollar: <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />,
	users: (
		<>
			<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
			<circle cx="9" cy="7" r="4" />
			<path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
		</>
	),
	check: <path d="M20 6 9 17l-5-5" />,
	x: <path d="M18 6 6 18M6 6l12 12" />,
	edit: (
		<>
			<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
			<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
		</>
	),
	trash: (
		<>
			<polyline points="3 6 5 6 21 6" />
			<path d="M19 6l-1 14H6L5 6" />
			<path d="M10 11v6M14 11v6" />
			<path d="M9 6V4h6v2" />
		</>
	),
	copy: (
		<>
			<rect x="9" y="9" width="13" height="13" rx="2" />
			<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
		</>
	),
	eye: (
		<>
			<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
			<circle cx="12" cy="12" r="3" />
		</>
	),
	link: (
		<>
			<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
			<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
		</>
	),
	bell: (
		<>
			<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
			<path d="M13.73 21a2 2 0 0 1-3.46 0" />
		</>
	),
	card: (
		<>
			<rect x="1" y="4" width="22" height="16" rx="2" />
			<line x1="1" y1="10" x2="23" y2="10" />
		</>
	),
	search: (
		<>
			<circle cx="11" cy="11" r="8" />
			<path d="M21 21l-4.35-4.35" />
		</>
	),
	filter: <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />,
	arrowUp: <path d="M12 19V5M5 12l7-7 7 7" />,
	arrowDown: <path d="M12 5v14M5 12l7 7 7-7" />,
	globe: (
		<>
			<circle cx="12" cy="12" r="10" />
			<path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
		</>
	),
	zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
	info: (
		<>
			<circle cx="12" cy="12" r="10" />
			<line x1="12" y1="16" x2="12" y2="12" />
			<line x1="12" y1="8" x2="12.01" y2="8" />
		</>
	),
	upload: (
		<>
			<polyline points="16 16 12 12 8 16" />
			<line x1="12" y1="12" x2="12" y2="21" />
			<path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
		</>
	),
	download: (
		<>
			<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
			<polyline points="7 10 12 15 17 10" />
			<line x1="12" y1="15" x2="12" y2="3" />
		</>
	),
	toggle: (
		<>
			<rect x="1" y="5" width="22" height="14" rx="7" />
			<circle cx="16" cy="12" r="4" fill="currentColor" />
		</>
	),
	toggleOff: (
		<>
			<rect x="1" y="5" width="22" height="14" rx="7" />
			<circle cx="8" cy="12" r="4" fill="currentColor" />
		</>
	),
};

const Icon = ( {
	name,
	size = 16,
	stroke = 'currentColor',
	fill = 'none',
	className,
}: IconProps ) => (
	<svg
		width={ size }
		height={ size }
		viewBox="0 0 24 24"
		fill={ fill }
		stroke={ stroke }
		strokeWidth="1.8"
		strokeLinecap="round"
		strokeLinejoin="round"
		className={ className }
		aria-hidden="true"
	>
		{ paths[ name ] }
	</svg>
);

export default Icon;
