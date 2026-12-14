import { Children, cloneElement, isValidElement, useId } from '@wordpress/element';
import type { ReactElement, ReactNode } from 'react';

interface FormFieldProps {
	label: string;
	hint?: string;
	required?: boolean;
	error?: string;
	children: ReactNode;
}

const NATIVE_CONTROLS = [ 'input', 'select', 'textarea' ];

const labelStyle = {
	fontSize: 12.5,
	fontWeight: 500,
	color: 'var(--sb-muted)',
	display: 'flex',
	gap: 4,
} as const;

// A lone native control is tied to its label by id; anything composite (chip
// groups, pickers) gets a plain caption instead.
const FormField = ( { label, hint, required, error, children }: FormFieldProps ) => {
	const generatedId = useId();
	const only = Children.count( children ) === 1 ? Children.toArray( children )[ 0 ] : null;
	const control =
		isValidElement( only ) && NATIVE_CONTROLS.includes( String( only.type ) )
			? ( only as ReactElement< { id?: string } > )
			: null;
	const controlId = control?.props.id ?? generatedId;

	const caption = (
		<>
			{ label }
			{ required && <span style={ { color: 'var(--sb-red)' } }>*</span> }
		</>
	);

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
			{ control ? (
				<label htmlFor={ controlId } style={ labelStyle }>
					{ caption }
				</label>
			) : (
				<span style={ labelStyle }>{ caption }</span>
			) }
			{ control ? cloneElement( control, { id: controlId } ) : children }
			{ error && (
				<span role="alert" style={ { fontSize: 12, color: 'var(--sb-red)' } }>
					{ error }
				</span>
			) }
			{ hint && (
				<span style={ { fontSize: 11.5, color: 'var(--sb-subtle)', lineHeight: 1.5 } }>
					{ hint }
				</span>
			) }
		</div>
	);
};

export default FormField;
