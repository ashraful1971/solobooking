const GLYPHS = {
	clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
	arrow: 'M4 12h16m-6-6 6 6-6 6',
	prev: 'm15 6-6 6 6 6',
	next: 'm9 6 6 6-6 6',
	down: 'm6 9 6 6 6-6',
	calendar:
		'M4 7q0-2 2-2h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2zM8 3v4m8-4v4M4 10h16M8 14h.3m3.7 0h.3m-4.3 3h.3',
	check: 'm5 12 5 5L20 7',
	globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18',
	card: 'M3 7q0-2 2-2h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM3 10h18M7 15h3',
	lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4m-4 4v2',
	edit: 'm15 5 4 4M4 16l13-13 4 4L8 20l-5 1Z',
	back: 'M20 12H4m6-6-6 6 6 6',
	cash: 'M2 6h20v12H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.2M19 12h.2',
	download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
	mail: 'M3 5h18v14H3zM3 5l9 8 9-8',
	info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v5m0-9v.25',
	sparkle: 'M12 2C11 9 9 11 2 12c7 1 9 3 10 10 1-7 3-9 10-10-7-1-9-3-10-10Z',
	alert: 'M12 3 2 21h20L12 3Zm0 7v5m0 3v.25',
} as const;

export type IconName = keyof typeof GLYPHS;

const DIRECTIONAL: IconName[] = [ 'arrow', 'prev', 'next', 'back' ];

export default function Icon( { name }: { name: IconName } ) {
	return (
		<svg
			className={ `icon${ DIRECTIONAL.includes( name ) ? ' directional' : '' }` }
			aria-hidden="true"
			focusable="false"
			viewBox="0 0 24 24"
		>
			<path d={ GLYPHS[ name ] } />
		</svg>
	);
}
