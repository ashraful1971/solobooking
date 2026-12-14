import { useState } from '@wordpress/element';
import type { CSSProperties, ReactNode } from 'react';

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
			<div
				className="sb-table"
				style={ { '--sb-cols': template, '--sb-min': `${ minWidth }px` } as CSSProperties }
			>
				<div className="sb-table-head">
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
	onClick?: () => void;
	children: ReactNode;
}

// Mouse-only shortcut for the whole row; keyboard users reach the same action
// through the button inside the row.
export const DataRow = ( { onClick, children }: DataRowProps ) => {
	const [ hovered, setHovered ] = useState( false );
	return (
		<div
			role="presentation"
			className="sb-table-row"
			onClick={ onClick }
			onMouseEnter={ () => setHovered( true ) }
			onMouseLeave={ () => setHovered( false ) }
			style={ {
				cursor: onClick ? 'pointer' : 'default',
				background: hovered ? 'rgba(0,0,0,0.015)' : undefined,
				transition: 'background 0.12s',
			} }
		>
			{ children }
		</div>
	);
};
