import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Spinner from './Spinner';

type Variant = 'primary' | 'back' | 'danger' | 'square' | 'more' | 'change' | 'plain';

interface Props extends ButtonHTMLAttributes< HTMLButtonElement > {
	variant?: Variant;
	busy?: boolean;
	children: ReactNode;
}

export default function Button( {
	variant = 'plain',
	busy = false,
	className = '',
	disabled,
	children,
	type = 'button',
	...rest
}: Props ) {
	const classes = [ variant === 'plain' ? '' : variant, className ].filter( Boolean ).join( ' ' );
	return (
		<button
			// eslint-disable-next-line react/button-has-type
			type={ type }
			className={ classes || undefined }
			disabled={ disabled || busy }
			aria-busy={ busy || undefined }
			{ ...rest }
		>
			{ busy && <Spinner /> }
			{ children }
		</button>
	);
}
