import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready';
import { Toaster } from '@/components/ui/toaster';
import './input.css';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { routes } from './config/routes';
import AppLayout from './layout/AppLayout';

const App = () => (
  <AppLayout>
    <Routes>
      <Route index element={<Navigate to="/dashboard" replace />} />
      {routes.map(route => (
        <Route key={route.path} path={route.path} element={<route.component />} />
      ))}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </AppLayout>
);

domReady(() => {
  const el = document.getElementById('solo-booking');
  if (!el) return;

  const root = createRoot(el);
  root.render(
    <HashRouter>
      <App />
      <Toaster />
    </HashRouter>,
  );
});
