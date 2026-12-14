import { useId } from '@wordpress/element';
import type { ReactNode } from 'react';

export const controlClass =
	'block h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20 aria-[invalid=true]:border-red-600 aria-[invalid=true]:ring-red-600/20';

export const labelClass = 'block text-sm font-semibold text-zinc-900';

export const primaryButtonClass =
	'inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 text-base font-semibold text-white transition-colors hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

interface ControlProps {
	id: string;
	'aria-invalid': boolean;
	'aria-describedby': string | undefined;
	'aria-required': boolean;
	'data-sb-field': string;
}

interface FieldProps {
	name: string;
	label: string;
	error?: string;
	hint?: string;
	required?: boolean;
	children: ( control: ControlProps ) => ReactNode;
}

export function Field( { name, label, error, hint, required = false, children }: FieldProps ) {
	const uid = useId();
	const id = `sb-${ name }-${ uid }`;
	const hintId = hint ? `${ id }-hint` : undefined;
	const errorId = error ? `${ id }-error` : undefined;
	const describedBy = [ hintId, errorId ].filter( Boolean ).join( ' ' ) || undefined;

	return (
		<div className="space-y-1.5">
			<label htmlFor={ id } className={ labelClass }>
				{ label }
			</label>
			{ children( {
				id,
				'aria-invalid': !! error,
				'aria-describedby': describedBy,
				'aria-required': required,
				'data-sb-field': name,
			} ) }
			{ hint && (
				<p id={ hintId } className="text-sm text-zinc-600">
					{ hint }
				</p>
			) }
			<FieldError id={ errorId } message={ error } />
		</div>
	);
}

export function FieldError( { id, message }: { id?: string; message?: string } ) {
	return (
		<div aria-live="assertive">
			{ message && (
				<p id={ id } className="text-sm font-medium text-red-700">
					{ message }
				</p>
			) }
		</div>
	);
}
