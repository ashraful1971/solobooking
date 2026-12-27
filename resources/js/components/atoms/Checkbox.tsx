import { forwardRef, useId } from '@wordpress/element';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CheckboxProps extends Omit< InputHTMLAttributes< HTMLInputElement >, 'type' > {
	label: ReactNode;
	invalid?: boolean;
}

// No V8 mock-up: a native checkbox in the primary colour, sized to the field text.
const Checkbox = forwardRef< HTMLInputElement, CheckboxProps >(
	( { label, invalid, className, id, ...props }, ref ) => {
		const generatedId = useId();
		const inputId = id ?? generatedId;
		return (
			<label
				htmlFor={ inputId }
				className={ cn(
					'flex cursor-pointer items-start gap-[10px] text-copy leading-[1.45] text-ink [overflow-wrap:anywhere]',
					className,
				) }
			>
				<input
					ref={ ref }
					id={ inputId }
					type="checkbox"
					aria-invalid={ invalid || undefined }
					className="mt-[2px] size-[17px] flex-none cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
					{ ...props }
				/>
				<span>{ label }</span>
			</label>
		);
	},
);

export default Checkbox;
