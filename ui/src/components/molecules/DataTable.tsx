import { useState } from '@wordpress/element';
import type { ReactNode } from 'react';

interface DataTableProps {
	columns: string[];
	template: string;
	minWidth: number;
	footer?: ReactNode;
	children: ReactNode;
}

const cardStyle = {
	background: 'var(--sb-card)',
	borderRadius: 'var(--sb-radius)',
	boxShadow: 'var(--sb-shadow-sm)',
	border: '1px solid var(--sb-border)',
	overflow: 'hidden',
} as const;

export const DataTable = ( { columns, template, minWidth, footer, children }: DataTableProps ) => (
	<div style={ cardStyle }>
		<div className="sb-table-scroll">
			<div style={ { minWidth } }>
				<div
					style={ {
						display: 'grid',
						gridTemplateColumns: template,
						padding: '11px 20px',
						borderBottom: '1px solid var(--sb-border)',
						background: 'rgba(0,0,0,0.02)',
					} }
				>
					{ columns.map( ( column, i ) => (
						<span
							key={ i }
							style={ {
								fontSize: 11.5,
								fontWeight: 600,
								color: 'var(--sb-muted)',
								textTransform: 'uppercase',
								letterSpacing: '0.04em',
							} }
						>
							{ column }
						</span>
					) ) }
				</div>
				{ children }
			</div>
		</div>
		{ footer }
	</div>
);

interface DataRowProps {
	template: string;
	onClick?: () => void;
	children: ReactNode;
}

// Mouse-only shortcut for the whole row; keyboard users reach the same action
// through the button inside the row.
export const DataRow = ( { template, onClick, children }: DataRowProps ) => {
	const [ hovered, setHovered ] = useState( false );
	return (
		<div
			role="presentation"
			onClick={ onClick }
			onMouseEnter={ () => setHovered( true ) }
			onMouseLeave={ () => setHovered( false ) }
			style={ {
				display: 'grid',
				gridTemplateColumns: template,
				padding: '14px 20px',
				borderBottom: '1px solid var(--sb-border)',
				alignItems: 'center',
				cursor: onClick ? 'pointer' : 'default',
				background: hovered ? 'rgba(0,0,0,0.015)' : undefined,
				transition: 'background 0.12s',
			} }
		>
			{ children }
		</div>
	);
};
