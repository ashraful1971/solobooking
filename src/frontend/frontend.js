// src/index.js
import { createRoot } from '@wordpress/element';
import domReady from '@wordpress/dom-ready'
import '../input.css'
import BookingForm from './components/BookingForm';
import { Toaster } from '@/components/ui/toaster';

domReady(() => {
    const root = createRoot(
        document.getElementById('solo-booking')
    );

    root.render(
        <>
            <BookingForm />
            <Toaster />
        </>
    );
})
