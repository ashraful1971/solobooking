import { forwardRef } from '@wordpress/element';
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import Icon from './Icon';

// Reference: design-concepts/coast-v8/style.css (.field :is(input, textarea, select)).
export const fieldClasses =
	'w-full min-h-[39px] rounded-field border border-line-field bg-surface px-[11px] py-2 text-copy text-ink transition-[border-color,box-shadow] duration-[140ms] placeholder:text-faint focus:border-field-focus focus:shadow-focus-ring focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-muted aria-invalid:border-danger-dot aria-invalid:focus:shadow-danger-ring';

interface FieldProps {
	invalid?: boolean;
}

export const Input = forwardRef<
	HTMLInputElement,
	InputHTMLAttributes< HTMLInputElement > & FieldProps
>( ( { invalid, className, ...props }, ref ) => (
	<input
		ref={ ref }
		aria-invalid={ invalid || undefined }
		className={ cn( fieldClasses, className ) }
		{ ...props }
	/>
) );

export const Textarea = forwardRef<
	HTMLTextAreaElement,
	TextareaHTMLAttributes< HTMLTextAreaElement > & FieldProps
>( ( { invalid, className, ...props }, ref ) => (
	<textarea
		ref={ ref }
		aria-invalid={ invalid || undefined }
		className={ cn( fieldClasses, 'min-h-[84px] leading-[1.5]', className ) }
		{ ...props }
	/>
) );

export const Select = forwardRef<
	HTMLSelectElement,
	SelectHTMLAttributes< HTMLSelectElement > & FieldProps
>( ( { invalid, className, children, ...props }, ref ) => (
	<span className="relative block">
		<select
			ref={ ref }
			aria-invalid={ invalid || undefined }
			className={ cn( fieldClasses, 'cursor-pointer appearance-none pe-[34px]', className ) }
			{ ...props }
		>
			{ children }
		</select>
		<Icon
			name="chevronDown"
			size={ 15 }
			className="pointer-events-none absolute end-[11px] top-1/2 -translate-y-1/2 text-muted"
		/>
	</span>
) );
