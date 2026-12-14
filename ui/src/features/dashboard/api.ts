import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, DashboardData } from '@/types/api';

export function useDashboard() {
	return useQuery( {
		queryKey: queryKeys.dashboard,
		queryFn: async () => ( await api.get< ApiResponse< DashboardData > >( 'dashboard' ) ).data,
	} );
}

export function useCreateBookingPage() {
	const queryClient = useQueryClient();
	return useMutation( {
		mutationFn: async () =>
			( await api.post< ApiResponse< { url: string; edit_url: string } > >( 'setup/booking_page' ) )
				.data,
		onSuccess: () => queryClient.invalidateQueries( { queryKey: queryKeys.dashboard } ),
	} );
}
