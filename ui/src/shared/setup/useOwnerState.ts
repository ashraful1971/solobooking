import { useMemo } from '@wordpress/element';
import { deriveOwnerState, firstRunHeader } from './lib/ownerState';
import { useSetup } from './api';

/**
 * The owner's position in setup. `status` stays `pending` until the first setup response so
 * nothing downstream flashes the wrong view.
 */
export const useOwnerState = () => {
	const query = useSetup();
	const setup = query.data;

	return useMemo( () => {
		let status: 'pending' | 'error' | 'ready' = 'pending';
		if ( setup ) {
			status = 'ready';
		} else if ( query.isError ) {
			status = 'error';
		}
		const state = setup ? deriveOwnerState( setup ) : null;
		return {
			status,
			setup,
			state,
			kind: state?.kind,
			firstRun: state?.firstRun ?? false,
			header: state ? firstRunHeader( state.kind, setup?.profile.owner_name ?? '' ) : null,
			refetch: query.refetch,
		};
	}, [ setup, query.isError, query.refetch ] );
};
