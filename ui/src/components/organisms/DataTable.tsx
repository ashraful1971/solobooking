import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import Panel from '@/components/atoms/Panel';

interface DataTableProps {
	columns: string[];
	template: string;
	minWidth: number;
	footer?: ReactNode;
	children: ReactNode;
}

// Reference: design-concepts/coast-v8 (.labels, row grids). The grid itself lives in
// design-system/legacy.css (.sb-table*) because screens still place cells with .sb-cell-*.
export const DataTable = ( { columns, template, minWidth, footer, children }: DataTableProps ) => {
	const grid = { '--sb-cols': template, '--sb-min': `${ minWidth }px` } as CSSProperties;
	return (
		<Panel padded={ false }>
			<div className="sb-table-scroll">
				{ /* eslint-disable-next-line react/forbid-dom-props -- dynamic column template */ }
				<div className="sb-table" style={ grid }>
					<div className="sb-table-head">
						{ columns.map( ( column, i ) => (
							<span key={ i }>{ column }</span>
						) ) }
					</div>
					{ children }
				</div>
			</div>
			{ footer }
		</Panel>
	);
};

interface DataRowProps {
	onClick?: () => void;
	children: ReactNode;
}

// Mouse-only shortcut for the whole row; keyboard users reach the same action
// through the button inside the row.
export const DataRow = ( { onClick, children }: DataRowProps ) => (
	<div
		role="presentation"
		className={ cn(
			'sb-table-row transition-colors duration-[120ms] last:border-b-0',
			onClick && 'cursor-pointer hover:bg-surface-hover',
		) }
		onClick={ onClick }
	>
		{ children }
	</div>
);
