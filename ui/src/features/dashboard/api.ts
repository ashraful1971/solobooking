import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, DashboardData } from '@/types/api';

export function useDashboard() {
	return useQuery( {
		queryKey: queryKeys.dashboard,
		queryFn: async () => ( await api.get< ApiResponse< DashboardData > >( 'dashboard' ) ).data,
	} );
}
