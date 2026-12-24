import { cn } from '@/lib/utils';
import Icon from '@/components/atoms/Icon';

interface SearchFieldProps {
	value: string;
	onChange: ( value: string ) => void;
	label: string;
	placeholder?: string;
	className?: string;
}

// Reference: design-concepts/coast-v8/services.css (.search).
const SearchField = ( { value, onChange, label, placeholder, className }: SearchFieldProps ) => (
	<div className={ cn( 'relative flex items-center text-muted', className ) }>
		<Icon name="search" size={ 15 } className="pointer-events-none absolute start-[11px]" />
		<input
			type="search"
			value={ value }
			onChange={ event => onChange( event.target.value ) }
			aria-label={ label }
			placeholder={ placeholder ?? label }
			className="h-[35px] w-[clamp(158px,14vw,215px)] rounded-field border border-line-search bg-surface ps-[33px] pe-[10px] text-ui font-[450] tracking-[-0.012em] text-ink shadow-field placeholder:text-placeholder focus:border-field-focus focus:shadow-focus-ring focus:outline-none max-wp:w-full"
		/>
	</div>
);

export default SearchField;
