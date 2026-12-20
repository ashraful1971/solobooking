import { MutationCache, QueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';

export const queryClient = new QueryClient( {
	defaultOptions: {
		queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
	},
	mutationCache: new MutationCache( {
		onError: ( error, _variables, _context, mutation ) => {
			if ( mutation.meta?.inlineError ) {
				return;
			}
			toast( {
				variant: 'destructive',
				title: __( 'Something went wrong', 'solo-booking' ),
				description: error.message,
			} );
		},
	} ),
} );
