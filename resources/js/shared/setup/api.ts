import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse } from '@/types/api';
import type { PublishResult, SetupStatus } from './types';

/**
 * The one source of setup truth. Refetches on focus: the page may be edited or trashed in another tab.
 */
export const useSetup = () =>
	useQuery( {
		queryKey: queryKeys.setup,
		queryFn: async () => ( await api.get< ApiResponse< SetupStatus > >( 'setup' ) ).data,
		staleTime: 15_000,
		refetchOnWindowFocus: true,
	} );

/** Mutations that change service, hours, payments, profile, page or the first booking call this. */
export const useInvalidateSetup = () => {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries( { queryKey: queryKeys.setup } );
};

export const usePublishBookingPage = () => {
	const invalidate = useInvalidateSetup();
	return useMutation( {
		mutationFn: async () =>
			( await api.post< ApiResponse< PublishResult > >( 'setup/booking_page' ) ).data,
		meta: { inlineError: true },
		onSuccess: invalidate,
	} );
};
