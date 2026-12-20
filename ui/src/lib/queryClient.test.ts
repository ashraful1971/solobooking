// eslint-disable-next-line import/no-extraneous-dependencies
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { toast } from '@/components/ui/use-toast';
import { queryClient } from './queryClient';

jest.mock( '@/components/ui/use-toast', () => ( { toast: jest.fn() } ) );

const fail = ( meta?: Record< string, unknown > ) =>
	queryClient
		.getMutationCache()
		.build( queryClient, {
			mutationFn: () => Promise.reject( new Error( 'nope' ) ),
			meta,
		} )
		.execute( undefined )
		.catch( () => undefined );

describe( 'mutation error toast', () => {
	beforeEach( () => {
		( toast as jest.Mock ).mockClear();
	} );

	it( 'is shown for a failing mutation', async () => {
		await fail();
		expect( toast ).toHaveBeenCalledWith( expect.objectContaining( { description: 'nope' } ) );
	} );

	it( 'is skipped when the mutation reports its own inline error', async () => {
		await fail( { inlineError: true } );
		expect( toast ).not.toHaveBeenCalled();
	} );
} );
