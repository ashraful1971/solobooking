import { createContext, useCallback, useContext, useMemo, useState } from '@wordpress/element';
import type { ReactNode } from 'react';
import { useOpener } from '@/hooks/useOpener';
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
	const opener = useOpener();

	const open = useCallback(
		( next: DialogView, options?: OpenOptions ) => {
			if ( next !== 'created' && next !== 'publish' ) {
				setResult( null );
			}
			setView( current => {
				if ( current === null ) {
					opener.remember();
				}
				return next;
			} );
			setSelectLink( Boolean( options?.selectLink ) );
		},
		[ opener ],
	);

	const api = useMemo( () => ( { open } ), [ open ] );

	return (
		<DialogsContext.Provider value={ api }>
			{ children }
			<BookingPageDialog
				view={ view }
				selectLink={ selectLink }
				result={ result }
				busy={ busy }
				getOpener={ opener.connected }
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
