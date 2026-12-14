import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import './input.css';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { legacyRedirects, routes } from './config/routes';
import { queryClient } from './lib/queryClient';
import AppLayout from './layout/AppLayout';

const App = () => (
	<AppLayout>
		<Routes>
			<Route index element={ <Navigate to="/dashboard" replace /> } />
			{ routes.map( route => (
				<Route key={ route.path } path={ route.path } element={ <route.component /> } />
			) ) }
			{ Object.entries( legacyRedirects ).map( ( [ from, to ] ) => (
				<Route key={ from } path={ from } element={ <Navigate to={ to } replace /> } />
			) ) }
			<Route path="*" element={ <Navigate to="/dashboard" replace /> } />
		</Routes>
	</AppLayout>
);

domReady( () => {
	const el = document.getElementById( 'solo-booking' );
	if ( ! el ) {
		return;
	}

	const root = createRoot( el );
	root.render(
		<QueryClientProvider client={ queryClient }>
			<HashRouter>
				<App />
				<Toaster />
			</HashRouter>
		</QueryClientProvider>,
	);
} );
