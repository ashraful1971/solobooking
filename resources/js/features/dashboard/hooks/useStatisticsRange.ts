import { useCallback, useMemo } from '@wordpress/element';
import { useSearchParams } from 'react-router';
import type { StatisticsQuery } from '../types';
import { paramsFromQuery, queryFromParams } from '../lib/period';

/**
 * The statistics period lives in the URL (`?range=&from=&to=`) so it survives reloads and can be linked.
 * @param today
 */
export const useStatisticsRange = ( today: string ) => {
	const [ params, setParams ] = useSearchParams();
	const query = useMemo( () => queryFromParams( params, today ), [ params, today ] );
	const setQuery = useCallback(
		( next: StatisticsQuery ) => {
			setParams( paramsFromQuery( next ), { replace: true } );
		},
		[ setParams ],
	);
	return [ query, setQuery ] as const;
};
