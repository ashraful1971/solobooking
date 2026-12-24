import type { FormDesign } from '@/lib/formDesigns';

const petals = Array.from( { length: 8 }, ( _, i ) => i * 45 );

export default function BrandMark( { design }: { design: FormDesign } ) {
	return (
		<svg className="brandmark" aria-hidden="true" focusable="false" viewBox="0 0 48 48">
			{ design === 'coast' && (
				<>
					<circle cx="24" cy="24" r="24" fill="#204f45" />
					<path fill="#ffc396" d="M13 23a11 11 0 0 1 22 0Z" />
					<g stroke="#fff2da" strokeWidth="1.45" fill="none" strokeLinecap="round">
						<path d="M8 26q8-3 16 0t16 0M11 30q6-2 13 0t13 0M16 34q3-1 8 0t8 0" />
					</g>
				</>
			) }
			{ design === 'bloom' && (
				<>
					<g fill="currentColor">
						{ petals.map( angle => (
							<ellipse
								key={ angle }
								cx="24"
								cy="13"
								rx="5.8"
								ry="11"
								transform={ `rotate(${ angle } 24 24)` }
							/>
						) ) }
					</g>
					<circle cx="24" cy="24" r="5" fill="#ffd7bc" />
				</>
			) }
			{ design === 'tempo' && (
				<>
					<rect width="48" height="48" rx="14" fill="currentColor" />
					<g stroke="white" strokeLinecap="round" strokeWidth="4.3">
						<path d="M12 29 19 17M20 31l9-15M29 30l6-10" />
					</g>
				</>
			) }
		</svg>
	);
}
