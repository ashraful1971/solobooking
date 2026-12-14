import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import '../input.css';
import './frontend.css';
import BookingForm from './components/BookingForm';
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

	createRoot( shadowWrapper ).render( <BookingForm /> );
} );
