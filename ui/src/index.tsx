import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import { AppContextProvider } from './context/AppContext';
import { Toaster } from '@/components/ui/toaster';
import './input.css';
import { HashRouter, Route, Routes } from 'react-router';
import { routes } from './config/routes';

const App = () => (
  <Routes>
    {routes.map(route => (
      <Route key={route.path} path={route.path} element={<route.component />} />
    ))}
  </Routes>
);

domReady(() => {
  const el = document.getElementById('solo-booking');
  if (!el) return;

  const root = createRoot(el);
  root.render(
    <HashRouter>
      <AppContextProvider>
        <App />
        <Toaster />
      </AppContextProvider>
    </HashRouter>,
  );
});
