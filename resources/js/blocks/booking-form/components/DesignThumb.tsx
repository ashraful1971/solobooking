import type { FormDesign } from '@/lib/formDesigns';

// Simplified pictures of the three visitor designs. The admin tokens are not loaded in the
// editor, so the colours are fixed here.
const Coast = () => (
	<>
		<rect width="140" height="96" rx="8" fill="#eef4f1" />
		{ [ 0, 1, 2 ].map( step => (
			<circle
				key={ step }
				cx={ 22 + step * 16 }
				cy="16"
				r="4"
				fill={ step ? '#c7d8d1' : '#1f4d45' }
			/>
		) ) }
		{ [ 0, 1, 2 ].map( row => (
			<rect key={ row } x="14" y={ 30 + row * 18 } width="112" height="12" rx="4" fill="#ffffff" />
		) ) }
		<rect x="86" y="84" width="40" height="6" rx="3" fill="#1f4d45" />
	</>
);

const Bloom = () => (
	<>
		<rect width="140" height="96" rx="8" fill="#fbf1f3" />
		{ [ 0, 1, 2, 3 ].map( card => (
			<rect
				key={ card }
				x={ 14 + ( card % 2 ) * 58 }
				y={ 14 + Math.floor( card / 2 ) * 36 }
				width="54"
				height="30"
				rx="6"
				fill={ card ? '#ffffff' : '#f4d2dc' }
				stroke={ card ? 'none' : '#c0567a' }
			/>
		) ) }
		<rect x="14" y="84" width="112" height="6" rx="3" fill="#c0567a" />
	</>
);

const Tempo = () => (
	<>
		<rect width="140" height="96" rx="8" fill="#f1f2fb" />
		<rect x="14" y="12" width="112" height="16" rx="4" fill="#ffffff" />
		{ [ 0, 1, 2, 3, 4, 5 ].map( chip => (
			<rect
				key={ chip }
				x={ 14 + ( chip % 3 ) * 38 }
				y={ 38 + Math.floor( chip / 3 ) * 20 }
				width="34"
				height="14"
				rx="7"
				fill={ chip === 1 ? '#3f4ab8' : '#dfe2f6' }
			/>
		) ) }
		<rect x="86" y="84" width="40" height="6" rx="3" fill="#3f4ab8" />
	</>
);

const PICTURES: Record< FormDesign, () => JSX.Element > = {
	coast: Coast,
	bloom: Bloom,
	tempo: Tempo,
};

const DesignThumb = ( { design }: { design: FormDesign } ) => {
	const Picture = PICTURES[ design ];
	return (
		<svg
			className="sb-block-preview__thumb"
			viewBox="0 0 140 96"
			aria-hidden="true"
			focusable="false"
			data-design={ design }
		>
			<Picture />
		</svg>
	);
};

export default DesignThumb;
