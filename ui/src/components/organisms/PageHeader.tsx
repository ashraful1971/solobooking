import type { ReactNode } from 'react';

interface PageHeaderProps {
	title: string;
	tile: ReactNode;
	summary?: ReactNode;
	actions?: ReactNode;
	tools?: ReactNode;
}

// Reference: design-concepts/coast-v8/style.css (header, .paper, h1, #summary, .actions).
const PageHeader = ( { title, tile, summary, actions, tools }: PageHeaderProps ) => (
	<header className="mb-[var(--sb-header-gap)] flex items-center gap-4 max-tablet:flex-wrap">
		{ tile }
		<div className="min-w-0">
			<h1 className="text-title leading-[1.23] font-[640] tracking-[-0.045em]">{ title }</h1>
			<p aria-live="polite" className="mt-[5px] text-body text-muted empty:hidden">
				{ summary }
			</p>
		</div>
		{ ( actions || tools ) && (
			<div className="ms-auto flex flex-wrap items-center gap-[10px] max-tablet:ms-0 max-tablet:w-full">
				{ actions }
				{ tools }
			</div>
		) }
	</header>
);

export default PageHeader;
