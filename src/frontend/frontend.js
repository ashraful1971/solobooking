// src/index.js
import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready'
import '../input.css'
import BookingForm from './components/BookingForm';
import { Toaster } from '@/components/ui/toaster';

domReady(() => {
    const container = document.getElementById('solo-booking');
    const shadowRoot = container.attachShadow({ mode: 'open' });
    const shadowWrapper = document.createElement('div');
    shadowRoot.appendChild(shadowWrapper);
    window.siteShadowRoot = shadowRoot
    
    // Inject Tailwind build CSS into shadow root
    const link = document.createElement("link");
    link.setAttribute("rel", "stylesheet");
    link.setAttribute(
      "href",
      `${window.soloBooking?.plugin_url ?? ""}build/frontend.css`
    );
    shadowRoot.appendChild(link);

    const root = createRoot(shadowWrapper);
    root.render(
        <>
            <BookingForm />
            <Toaster />
        </>
    );
})
