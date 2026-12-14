import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import '../input.css';
import './frontend.css';
import BookingForm from './components/BookingForm';
import ManageBooking from './components/ManageBooking';
import { manageTokenFromSearch } from './lib/manage';
import { getConfig } from './types';

domReady( () => {
	const container = document.getElementById( 'solo-booking' );
	if ( ! container ) {
		return;
	}

	const shadowRoot = container.attachShadow( {
		mode: process.env.NODE_ENV === 'development' ? 'open' : 'closed',
	} );
	const shadowWrapper = document.createElement( 'div' );
	shadowRoot.appendChild( shadowWrapper );

	const link = document.createElement( 'link' );
	link.setAttribute( 'rel', 'stylesheet' );
	link.setAttribute( 'href', `${ getConfig().plugin_url ?? '' }build/frontend.css` );
	shadowRoot.appendChild( link );

	const token = manageTokenFromSearch( window.location.search );
	createRoot( shadowWrapper ).render(
		<div className="mx-auto w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-sm sm:p-6">
			{ token ? <ManageBooking token={ token } /> : <BookingForm /> }
		</div>,
	);
} );
