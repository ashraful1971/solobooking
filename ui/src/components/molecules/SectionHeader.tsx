interface SectionHeaderProps {
	title: string;
	sub?: string;
}

const SectionHeader = ( { title, sub }: SectionHeaderProps ) => (
	<div style={ { marginBottom: 4 } }>
		<h2
			style={ {
				fontSize: 17,
				fontWeight: 700,
				letterSpacing: '-0.01em',
				margin: '0 0 4px',
				color: 'var(--sb-text)',
			} }
		>
			{ title }
		</h2>
		{ sub && (
			<p style={ { fontSize: 13, color: 'var(--sb-muted)', margin: 0, lineHeight: 1.5 } }>
				{ sub }
			</p>
		) }
	</div>
);

export default SectionHeader;
