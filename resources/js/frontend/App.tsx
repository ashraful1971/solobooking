import { useState } from '@wordpress/element';
import type { VisitorConfig } from './config';
import FinishedShell from './designs/FinishedShell';
import { defaultHour12 } from './flow/zones';
import { LocaleContext } from './components/locale';
import { manageTokenFromSearch } from './lib/manage';
import { displayTimeZone } from './lib/timezone';
import BookingForm from './views/BookingForm';
import ManageBooking from './views/ManageBooking';

export default function App( { config }: { config: VisitorConfig } ) {
	const [ token ] = useState( () => manageTokenFromSearch( window.location.search ) );
	const hour12 = defaultHour12( config.locale );

	return (
		<LocaleContext.Provider value={ config.locale }>
			{ token ? (
				<div className={ `app ${ config.design } finished` } data-step="manage">
					<FinishedShell config={ config }>
						<div className="view">
							<ManageBooking token={ token } hour12={ hour12 } />
						</div>
					</FinishedShell>
				</div>
			) : (
				<BookingForm config={ config } zone={ displayTimeZone() } hour12={ hour12 } />
			) }
		</LocaleContext.Provider>
	);
}
