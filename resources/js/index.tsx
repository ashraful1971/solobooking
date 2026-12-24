import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import { QueryClientProvider } from '@tanstack/react-query';
import './design-system/admin.css';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { legacyRedirects, routes } from './config/routes';
import { queryClient } from './lib/queryClient';
import { PORTAL_ID } from './lib/portal';
import AppShell from './layout/AppShell';
import { BookingPageDialogsProvider } from './shared/setup';

const App = () => (
	<AppShell>
		<BookingPageDialogsProvider>
			<Routes>
				<Route index element={ <Navigate to="/dashboard" replace /> } />
				{ routes.map( route => (
					<Route
						key={ route.path }
						path={ route.match ?? route.path }
						element={ <route.component /> }
					/>
				) ) }
				{ Object.entries( legacyRedirects ).map( ( [ from, to ] ) => (
					<Route key={ from } path={ from } element={ <Navigate to={ to } replace /> } />
				) ) }
				<Route path="*" element={ <Navigate to="/dashboard" replace /> } />
			</Routes>
		</BookingPageDialogsProvider>
	</AppShell>
);

// Overlays render in a body-level host so they stack above the WP admin bar and menu.
const ensurePortalHost = () => {
	if ( ! document.getElementById( PORTAL_ID ) ) {
		const host = document.createElement( 'div' );
		host.id = PORTAL_ID;
		document.body.appendChild( host );
	}
};

domReady( () => {
	const el = document.getElementById( 'solo-booking' );
	if ( ! el ) {
		return;
	}

	ensurePortalHost();
	createRoot( el ).render(
		<QueryClientProvider client={ queryClient }>
			<HashRouter>
				<App />
			</HashRouter>
		</QueryClientProvider>,
	);
} );
