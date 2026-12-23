import { dayHeading } from '../lib/agenda';

// Reference: design-concepts/coast-v8/bookings.css (.date-heading).
const DateHeading = ( { date, today }: { date: string; today: string } ) => {
	const { title, sub } = dayHeading( date, today );
	return (
		<div className="sb-bk-date">
			<h2>{ title }</h2>
			<span>{ sub }</span>
		</div>
	);
};

export default DateHeading;
