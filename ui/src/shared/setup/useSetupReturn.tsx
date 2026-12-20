import { useCallback, useState } from '@wordpress/element';
import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from '@/components/ui/use-toast';
import { queryKeys } from '@/lib/queryKeys';
import SetupReturnBar from './components/SetupReturnBar';
import { isStepComplete, parseStep, returnHint } from './lib/returnFlow';
import type { SetupStatus } from './types';
import { useSetup } from './api';

/**
 * Guided return for Services and Settings: when opened with `?step=`, shows the "Back to setup"
 * bar and, after a successful save that completes the step, goes back to the dashboard.
 * Call `onSaved()` only after the save succeeded.
 */
export const useSetupReturn = (): {
	bar: ReactNode;
	step: string | null;
	onSaved: () => Promise< void >;
} => {
	const [ params ] = useSearchParams();
	const step = parseStep( params.get( 'step' ) );
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [ incomplete, setIncomplete ] = useState( false );
	useSetup();

	const onSaved = useCallback( async () => {
		if ( ! step ) {
			return;
		}
		await queryClient.refetchQueries( { queryKey: queryKeys.setup } );
		const setup = queryClient.getQueryData< SetupStatus >( queryKeys.setup );
		if ( setup && isStepComplete( step, setup ) ) {
			navigate( '/dashboard' );
			toast( { title: __( 'Setup updated', 'solo-booking' ) } );
		} else {
			setIncomplete( true );
		}
	}, [ step, queryClient, navigate ] );

	return {
		step,
		bar: step ? <SetupReturnBar hint={ returnHint( step, incomplete ) } /> : null,
		onSaved,
	};
};
