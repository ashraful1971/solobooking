import type { ReactNode } from 'react';

interface FormFieldProps {
	label: string;
	hint?: string;
	required?: boolean;
	children: ReactNode;
}

const FormField = ( { label, hint, required, children }: FormFieldProps ) => (
	<div style={ { display: 'flex', flexDirection: 'column', gap: 6 } }>
		<label
			style={ {
				fontSize: 12.5,
				fontWeight: 500,
				color: 'var(--sb-muted)',
				display: 'flex',
				gap: 4,
			} }
		>
			{ label }
			{ required && <span style={ { color: 'var(--sb-red)' } }>*</span> }
		</label>
		{ children }
		{ hint && (
			<span style={ { fontSize: 11.5, color: 'var(--sb-subtle)', lineHeight: 1.5 } }>{ hint }</span>
		) }
	</div>
);

export default FormField;
