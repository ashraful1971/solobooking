import type { ReactNode } from 'react';

/**
 * The step heading; focus moves here on every step change.
 * @param root0
 * @param root0.children
 */
export default function Heading( { children }: { children: ReactNode } ) {
	return (
		<h2 tabIndex={ -1 } data-step-heading="">
			{ children }
		</h2>
	);
}
