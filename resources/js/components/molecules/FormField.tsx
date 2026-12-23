import { Children, cloneElement, isValidElement, useId } from '@wordpress/element';
import type { ReactElement, ReactNode } from 'react';
import { Input, Select, Textarea } from '@/components/atoms/Input';

interface FormFieldProps {
	label: ReactNode;
	hint?: string;
	required?: boolean;
	error?: string;
	children: ReactNode;
}

const CONTROLS: unknown[] = [ 'input', 'select', 'textarea', Input, Select, Textarea ];

interface ControlProps {
	id?: string;
	'aria-describedby'?: string;
	'aria-invalid'?: boolean;
}

// Reference: design-concepts/coast-v8 (.field, .field > span, .inline-problem).
// A lone control is tied to its label, hint and error by id; anything composite
// (chip groups, pickers) gets a plain caption instead.
const FormField = ( { label, hint, required, error, children }: FormFieldProps ) => {
	const generatedId = useId();
	const only = Children.count( children ) === 1 ? Children.toArray( children )[ 0 ] : null;
	const control =
		isValidElement( only ) && CONTROLS.includes( only.type )
			? ( only as ReactElement< ControlProps > )
			: null;
	const controlId = control?.props.id ?? generatedId;
	const hintId = `${ controlId }-hint`;
	const errorId = `${ controlId }-error`;
	const describedBy =
		[ error && errorId, hint && hintId ].filter( Boolean ).join( ' ' ) || undefined;

	const caption = (
		<>
			{ label }
			{ required && (
				<span aria-hidden="true" className="text-danger-fg">
					*
				</span>
			) }
		</>
	);
	const captionClasses = 'flex gap-1 text-small font-[530] text-ink-soft';

	return (
		<div className="flex flex-col gap-[6px]">
			{ control ? (
				<label htmlFor={ controlId } className={ captionClasses }>
					{ caption }
				</label>
			) : (
				<span className={ captionClasses }>{ caption }</span>
			) }
			{ control
				? cloneElement( control, {
						id: controlId,
						'aria-describedby': describedBy,
						'aria-invalid': error ? true : control.props[ 'aria-invalid' ],
				  } )
				: children }
			{ error && (
				<span id={ errorId } role="alert" className="text-meta text-danger-fg">
					{ error }
				</span>
			) }
			{ hint && (
				<span id={ hintId } className="text-caption leading-[1.5] text-muted">
					{ hint }
				</span>
			) }
		</div>
	);
};

export default FormField;
