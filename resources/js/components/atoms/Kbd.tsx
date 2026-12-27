import type { ReactNode } from 'react';

// Reference: design-concepts/coast-v8 (.key-hint kbd).
const Kbd = ( { children }: { children: ReactNode } ) => (
	<kbd className="inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[5px] border border-line-strong bg-surface px-[5px] font-sans text-caption leading-none text-muted shadow-key">
		{ children }
	</kbd>
);

export default Kbd;
