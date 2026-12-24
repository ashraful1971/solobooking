import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse } from '@/types/api';
import type {
	CalendarData,
	DashboardData,
	DayData,
	StatisticsData,
	StatisticsQuery,
} from './types';

const get = async < T >( endpoint: string ): Promise< T > =>
	( await api.get< ApiResponse< T > >( endpoint ) ).data;

export const useDashboard = () =>
	useQuery( {
		queryKey: queryKeys.dashboardSummary,
		queryFn: () => get< DashboardData >( 'dashboard' ),
	} );

export const useDashboardCalendar = ( from: string, to: string, enabled = true ) =>
	useQuery( {
		queryKey: queryKeys.dashboardCalendar( from, to ),
		queryFn: () => get< CalendarData >( `dashboard/calendar?from=${ from }&to=${ to }` ),
		placeholderData: keepPreviousData,
		enabled,
	} );

export const useDashboardDay = ( date: string, enabled: boolean ) =>
	useQuery( {
		queryKey: queryKeys.dashboardDay( date ),
		queryFn: () => get< DayData >( `dashboard/day?date=${ date }` ),
		enabled,
	} );

export const useDashboardStatistics = ( { range, from, to }: StatisticsQuery, enabled = true ) =>
	useQuery( {
		queryKey: queryKeys.dashboardStatistics( range, from, to ),
		queryFn: () => {
			const params = new URLSearchParams( { range } );
			if ( range === 'custom' && from && to ) {
				params.set( 'from', from );
				params.set( 'to', to );
			}
			return get< StatisticsData >( `dashboard/statistics?${ params.toString() }` );
		},
		placeholderData: keepPreviousData,
		enabled,
	} );
