// src/index.js
import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready'
import Dashboard from './pages/Dashboard'

const App = () => {

    return <Dashboard />;
};


domReady(() => {
    const root = createRoot(
        document.getElementById('solo-booking')
    );

    root.render(<App />);
})
