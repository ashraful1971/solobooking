import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import type { ReactNode } from 'react';
import BookingPageDialog from './components/dialogs/BookingPageDialog';
import type { PublishResult } from './types';

export type DialogView = 'manage' | 'preview' | 'publish' | 'created' | 'embed';

interface OpenOptions {
	/** Open with the link selected (the clipboard was unavailable elsewhere). */
	selectLink?: boolean;
}

interface DialogsApi {
	open: ( view: DialogView, options?: OpenOptions ) => void;
}

const DialogsContext = createContext< DialogsApi | null >( null );

export const useBookingPageDialogs = (): DialogsApi => {
	const api = useContext( DialogsContext );
	if ( ! api ) {
		throw new Error( 'useBookingPageDialogs needs <BookingPageDialogsProvider>.' );
	}
	return api;
};

/**
 * Owns the one booking-page dialog so any screen can open it; hosts never render dialogs.
 * @param root0
 * @param root0.children
 */
export const BookingPageDialogsProvider = ( { children }: { children: ReactNode } ) => {
	const [ view, setView ] = useState< DialogView | null >( null );
	const [ selectLink, setSelectLink ] = useState( false );
	const [ result, setResult ] = useState< PublishResult | null >( null );
	const [ busy, setBusy ] = useState( false );
	const opener = useRef< Element | null >( null );

	const open = useCallback( ( next: DialogView, options?: OpenOptions ) => {
		if ( next !== 'created' && next !== 'publish' ) {
			setResult( null );
		}
		setView( current => {
			if ( current === null ) {
				// eslint-disable-next-line @wordpress/no-global-active-element -- whatever opened the dialog gets focus back
				opener.current = document.activeElement;
			}
			return next;
		} );
		setSelectLink( Boolean( options?.selectLink ) );
	}, [] );

	const api = useMemo( () => ( { open } ), [ open ] );

	return (
		<DialogsContext.Provider value={ api }>
			{ children }
			<BookingPageDialog
				view={ view }
				selectLink={ selectLink }
				result={ result }
				busy={ busy }
				opener={ opener }
				onView={ setView }
				onBusy={ setBusy }
				onPublished={ published => {
					setResult( published );
					setView( 'created' );
				} }
				onClose={ () => setView( null ) }
			/>
		</DialogsContext.Provider>
	);
};
