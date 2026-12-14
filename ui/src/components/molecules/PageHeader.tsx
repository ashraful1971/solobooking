import type { ReactNode } from 'react';

interface PageHeaderProps {
	eyebrow?: string;
	title: string;
	actions?: ReactNode;
}

const PageHeader = ( { eyebrow, title, actions }: PageHeaderProps ) => (
	<div className="sb-page-header">
		<div>
			{ eyebrow && (
				<div
					style={ {
						fontSize: 12,
						color: 'var(--sb-muted)',
						marginBottom: 4,
						fontWeight: 500,
						textTransform: 'uppercase',
						letterSpacing: '0.04em',
					} }
				>
					{ eyebrow }
				</div>
			) }
			<h1
				style={ {
					fontSize: 22,
					fontWeight: 600,
					letterSpacing: '-0.02em',
					margin: 0,
					color: 'var(--sb-text)',
					lineHeight: 1.2,
				} }
			>
				{ title }
			</h1>
		</div>
		{ actions && (
			<div style={ { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' } }>
				{ actions }
			</div>
		) }
	</div>
);

export default PageHeader;
