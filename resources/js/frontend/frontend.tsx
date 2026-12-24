import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import { QueryClientProvider } from '@tanstack/react-query';
import './styles/index.css';
import { createVisitorQueryClient } from './api/queries';
import App from './App';
import { readConfig } from './config';

const REVEAL_AFTER_MS = 3000;

domReady( () => {
	const mount = document.getElementById( 'solo-booking' );
	if ( ! mount ) {
		return;
	}
	const config = readConfig( mount );
	const root = mount.attachShadow( {
		mode: process.env.NODE_ENV === 'development' ? 'open' : 'closed',
	} );

	// The stylesheet comes first and the form stays hidden until it has loaded (no unstyled flash).
	const link = document.createElement( 'link' );
	link.rel = 'stylesheet';
	link.href = config.styleUrl;
	const container = document.createElement( 'div' );
	container.className = 'container';
	container.hidden = true;
	const reveal = () => {
		container.hidden = false;
	};
	link.addEventListener( 'load', reveal );
	link.addEventListener( 'error', reveal );
	setTimeout( reveal, REVEAL_AFTER_MS );
	root.append( link, container );

	createRoot( container ).render(
		<QueryClientProvider client={ createVisitorQueryClient() }>
			<App config={ config } />
		</QueryClientProvider>,
	);
} );
