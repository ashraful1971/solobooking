import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse } from '@/types/api';
import type { CheckResult, StripeKeyField } from './lib/stripeStatus';

const useInvalidateStripe = () => {
	const queryClient = useQueryClient();
	return () =>
		Promise.all(
			[ queryKeys.options, queryKeys.setup, queryKeys.dashboard ].map( queryKey =>
				queryClient.invalidateQueries( { queryKey } ),
			),
		);
};

/**
 * Saves only the keys typed in the dialog, outside the settings draft. `gcTime: 0` drops the
 * finished mutation (and its variables, the keys) from the cache; the dialog also resets it on close.
 */
export const useSaveStripeKeys = () => {
	const invalidate = useInvalidateStripe();
	return useMutation( {
		mutationFn: ( keys: Partial< Record< StripeKeyField, string > > ) =>
			api.post( 'options', keys ),
		meta: { inlineError: true },
		gcTime: 0,
		onSuccess: invalidate,
	} );
};

/** Checks the saved secret key; the result lives in the dialog, never in the query cache. */
export const useStripeCheck = () =>
	useMutation( {
		mutationFn: async () =>
			( await api.post< ApiResponse< CheckResult > >( 'stripe/check' ) ).data as CheckResult,
		meta: { inlineError: true },
		gcTime: 0,
	} );

export const useDisconnectStripe = () => {
	const invalidate = useInvalidateStripe();
	return useMutation( {
		mutationFn: () => api.delete( 'stripe/connection' ),
		meta: { inlineError: true },
		gcTime: 0,
		onSuccess: invalidate,
	} );
};
