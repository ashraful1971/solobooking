// src/index.js
import { createRoot, useContext, useState } from '@wordpress/element';
import domReady from '@wordpress/dom-ready'
import useGetRoutes from './hooks/useGetRoutes';
import AppContext, { AppContextProvider } from './context/AppContext';
import { Toaster } from "@/components/ui/toaster"
import './input.css'

const App = () => {
    const context = useContext(AppContext)
    const routes = useGetRoutes()

    const page = routes[context.activeRoute].page

    return (
        <>
         {page}
         <Toaster />
        </>
    )
};


domReady(() => {
    const root = createRoot(
        document.getElementById('solo-booking')
    );

    root.render(
        <AppContextProvider>
            <App />
        </AppContextProvider>
    );
})
