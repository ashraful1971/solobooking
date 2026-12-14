import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, PaginatedResponse, Payment } from '@/types/api';

export function usePayments( page: number ) {
	return useQuery( {
		queryKey: [ ...queryKeys.payments, page ],
		queryFn: async () =>
			( await api.get< ApiResponse< PaginatedResponse< Payment > > >( `payments?page=${ page }` ) )
				.data,
		placeholderData: keepPreviousData,
	} );
}
