// src/index.js
import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready'
import { AppContextProvider } from './context/AppContext';
import { Toaster } from "@/components/ui/toaster"
import './input.css'
import { HashRouter, Route, Routes } from 'react-router';
import Dashboard from './pages/Dashboard/Dashboard';
import BookingTypes from './pages/BookingTypes/Index';
import { routes } from './config/routes';

const App = () => {
    return (
        <Routes>
            {
                routes.map((route, index) => (
                    <Route key={route.path} path={route.path} element={<route.component />} />
                ))
            }
        </Routes>
    )
};


domReady(() => {
    const root = createRoot(
        document.getElementById('solo-booking')
    );

    root.render(
        <HashRouter>
            <AppContextProvider>
                <App />
                <Toaster />
            </AppContextProvider>
        </HashRouter>
    );
})