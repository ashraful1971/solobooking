import type { FormDesign } from '@/lib/formDesigns';
import BrandMark from '../components/atoms/BrandMark';

export function Brand( { design, name }: { design: FormDesign; name: string } ) {
	return (
		<div className="brand">
			<BrandMark design={ design } />
			<b>{ name }</b>
		</div>
	);
}

export default function Header( {
	design,
	name,
	owner,
}: {
	design: FormDesign;
	name: string;
	owner?: string;
} ) {
	return (
		<header>
			<Brand design={ design } name={ name } />
			{ owner && <span>{ owner }</span> }
		</header>
	);
}
