import { cn } from '@/lib/utils';

// Stroke icons on a 24px grid. Paths follow design-concepts/coast-v8/shell.js.
const paths = {
	alert: 'M11 4a1.2 1.2 0 0 1 2 0l9 15q1 2-1 2H3q-2 0-1-2ZM12 9v5m0 3v.3',
	arrowDown: 'M12 5v14M5 12l7 7 7-7',
	arrowLeft: 'M20 12H4m6-6-6 6 6 6',
	arrowRight: 'M4 12h16m-6-6 6 6-6 6',
	arrowUp: 'M12 19V5M5 12l7-7 7 7',
	bell: 'M5 10a7 7 0 1 1 14 0c0 5 3 5 2 7H3c-1-2 2-2 2-7Zm5 10q2 3 4 0',
	calendar:
		'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 11h18m-13 5h.5m3.5 0h.5',
	card: 'M3 5h18q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 1-2ZM2 10h20M6 15h4',
	cash: 'M2 5h20v14H2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM2 9q4 0 4-4m12 0q0 4 4 4M2 15q4 0 4 4m12 0q0-4 4-4',
	check: 'm5 12 4 4L19 6',
	checkCircle: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
	chevronDown: 'M6 9l6 6 6-6',
	chevronLeft: 'm15 6-6 6 6 6',
	chevronRight: 'm9 6 6 6-6 6',
	clock: 'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
	code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
	copy: 'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2V10q0-2 1-2ZM4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 2',
	dollar: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
	download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
	edit: 'M14 5l5 5M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Z',
	eye: 'M2 12s3.4-7 10-7 10 7 10 7-3.4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
	filter: 'M3 5h18M6 12h12M9 19h6',
	form: 'M4 5q0-2 2-2h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2ZM8 8h8M8 12h8M8 16h4',
	globe:
		'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z',
	grid: 'M4.5 3h4Q10 3 10 4.5v4Q10 10 8.5 10h-4Q3 10 3 8.5v-4Q3 3 4.5 3Zm11 0h4Q21 3 21 4.5v4q0 1.5-1.5 1.5h-4Q14 10 14 8.5v-4Q14 3 15.5 3Zm-11 11h4q1.5 0 1.5 1.5v4Q10 21 8.5 21h-4Q3 21 3 19.5v-4Q3 14 4.5 14Zm11 0h4q1.5 0 1.5 1.5v4q0 1.5-1.5 1.5h-4q-1.5 0-1.5-1.5v-4q0-1.5 1.5-1.5Z',
	hourglass:
		'M5 3h14M5 21h14M7 3v3c0 3 3 5 5 6-2 1-5 3-5 6v3M17 3v3c0 3-3 5-5 6 2 1 5 3 5 6v3M10 7h4',
	info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 16v-4m0-4h.01',
	layers: 'm2 8 10-5 10 5-10 5L2 8Zm0 5 10 5 10-5M2 17l10 5 10-5',
	link: 'M9 15l6-6m-4-2 2.6-2.6a4.3 4.3 0 0 1 6 6L17 13m-4 4-2.6 2.6a4.3 4.3 0 0 1-6-6L7 11',
	list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
	mail: 'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM4 6l8 6 8-6',
	more: 'M4 12a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0M11.25 12a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0M18.5 12a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0',
	page: 'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4',
	pause: 'M7 5v14M17 5v14',
	people:
		'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 5a4 4 0 0 1 0 7M19 15q3 1 3 6',
	person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
	phone:
		'M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2c-3-1.3-5-3.3-6-6l2-2-2-5Z',
	play: 'M7 4.8Q7 3.6 8.4 4.4L20 11.2Q21.2 12 20 12.8L8.4 19.6Q7 20.4 7 19.2Z',
	plus: 'M12 4v16M4 12h16',
	rebook: 'M5 5h14q2 0 2 2v5M3 17V7q0-2 2-2m2-2v4m10-4v4M3 10h18m-4 4v8m-4-4h8m-18-1q0 3 2 3h5',
	replay: 'M4 11A8 8 0 1 1 6 18M4 4v7h7',
	retry: 'M4 11a8 8 0 1 1 1 5M4 4v7h7',
	search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15.5 15.5 21 21',
	sparkle: 'M10 4c0 5 3 8 8 8-5 0-8 3-8 8 0-5-3-8-8-8 5 0 8-3 8-8ZM19 2v6M16 5h6',
	settings:
		'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42',
	sliders:
		'M3 7h4m5 0h9M3 17h10m5 0h3M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
	trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
	trend: 'M3 19h18M5 15v-4m7 4V5m7 10V8',
	upload: 'M12 21V9m-5 5 5-5 5 5M4 9V5q0-2 2-2h12q2 0 2 2v4',
	users:
		'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
	x: 'M6 6l12 12M6 18 18 6',
	zap: 'M13 2 3 14h9l-1 8 10-12h-9l1-8Z',
} as const;

export type IconName = keyof typeof paths;

// Directional glyphs point the other way in right-to-left layouts.
const MIRRORED: ReadonlySet< IconName > = new Set( [
	'arrowLeft',
	'arrowRight',
	'chevronLeft',
	'chevronRight',
	'retry',
] );

interface IconProps {
	name: IconName;
	size?: number;
	strokeWidth?: number;
	className?: string;
}

const Icon = ( { name, size = 16, strokeWidth = 1.8, className }: IconProps ) => (
	<svg
		width={ size }
		height={ size }
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth={ strokeWidth }
		strokeLinecap="round"
		strokeLinejoin="round"
		className={ cn( 'shrink-0', MIRRORED.has( name ) && 'rtl:-scale-x-100', className ) }
		aria-hidden="true"
		focusable="false"
	>
		<path d={ paths[ name ] } />
	</svg>
);

export default Icon;
