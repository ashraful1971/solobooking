import { createContext, useContext } from '@wordpress/element';

/** The page locale, read once at boot (config.ts) and handed to the formatters. */
export const LocaleContext = createContext( 'en-US' );

export const useLocale = () => useContext( LocaleContext );
