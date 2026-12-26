import type { InputHTMLAttributes, ReactNode } from 'react';

interface Props extends InputHTMLAttributes< HTMLInputElement > {
	name: string;
	label: ReactNode;
	error?: string;
	wide?: boolean;
	multiline?: boolean;
	onValue: ( value: string ) => void;
}

export default function Field( {
	name,
	label,
	error,
	wide = false,
	multiline = false,
	onValue,
	value,
	...rest
}: Props ) {
	const described = error
		? { 'aria-invalid': true as const, 'aria-describedby': `err-${ name }` }
		: {};
	return (
		<label className={ `field${ wide ? ' wide' : '' }` } htmlFor={ `sb-${ name }` }>
			{ label }
			{ multiline ? (
				<textarea
					id={ `sb-${ name }` }
					name={ name }
					rows={ 2 }
					maxLength={ rest.maxLength }
					value={ value }
					onChange={ event => onValue( event.target.value ) }
					{ ...described }
				/>
			) : (
				<input
					id={ `sb-${ name }` }
					name={ name }
					value={ value }
					onChange={ event => onValue( event.target.value ) }
					{ ...described }
					{ ...rest }
				/>
			) }
			{ error && (
				<small className="error" id={ `err-${ name }` }>
					{ error }
				</small>
			) }
		</label>
	);
}
