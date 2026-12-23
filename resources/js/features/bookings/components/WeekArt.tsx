const WeekArt = ( { title, total }: { title: string; total: string } ) => (
	<div className="sb-bk-week-art">
		<h2>{ title }</h2>
		<p aria-live="polite">{ total }</p>
	</div>
);

export default WeekArt;
