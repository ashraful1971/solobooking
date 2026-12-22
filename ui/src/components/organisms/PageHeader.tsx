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
	<div
		data-page-header
		className="mb-[var(--sb-header-gap)] flex items-center gap-4 max-tablet:flex-wrap"
	>
		{ tile }
		{ /* Shrinks beside the tile instead of wrapping under it when the header wraps. */ }
		<div className="min-w-0 max-tablet:flex-[1_1_0]">
			<h1
				tabIndex={ -1 }
				className="text-title focus:outline-none leading-[1.23] font-[640] tracking-[-0.045em]"
			>
				{ title }
			</h1>
			<p aria-live="polite" className="mt-[5px] text-body text-muted empty:hidden">
				{ summary }
			</p>
		</div>
		{ ( actions || tools ) && (
			<div
				// V8 (#tools ≤600px): header buttons get 12px text and text buttons 9px padding, so one row fits a phone.
				className={ `ms-auto flex flex-wrap items-center gap-[10px] max-tablet:ms-0 max-phone:[&_button.whitespace-nowrap]:px-[9px] max-phone:[&_button]:text-[12px] ${
					actions ? 'max-tablet:w-full' : ''
				}` }
			>
				{ tools }
				{ actions }
			</div>
		) }
	</div>
);

export default PageHeader;
