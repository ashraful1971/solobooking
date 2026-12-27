import { __ } from '@wordpress/i18n';
import type { FormDesign } from '@/lib/formDesigns';
import type { DesignSpec } from './types';
import CoastShell from './coast/CoastShell';
import BloomShell from './bloom/BloomShell';
import TempoShell from './tempo/TempoShell';

const chooseService = () => __( 'Choose a service', 'solo-booking' );
const chooseTime = () => __( 'Choose a date & time', 'solo-booking' );

export const DESIGNS: Record< FormDesign, DesignSpec > = {
	coast: {
		id: 'coast',
		Shell: CoastShell,
		opensOnFirstService: false,
		schedule: 'month',
		showSteps: true,
		servicesHeading: chooseService,
		timeHeading: chooseTime,
		markStyle: 'geometric',
		serviceArrow: 'next',
		accent: '#195848',
	},
	bloom: {
		id: 'bloom',
		Shell: BloomShell,
		opensOnFirstService: false,
		schedule: 'month',
		showSteps: false,
		servicesHeading: () => __( 'Book a session', 'solo-booking' ),
		timeHeading: chooseTime,
		markStyle: 'botanical',
		serviceArrow: 'arrow',
		accent: '#843958',
	},
	tempo: {
		id: 'tempo',
		Shell: TempoShell,
		opensOnFirstService: true,
		schedule: 'week',
		showSteps: false,
		servicesHeading: chooseService,
		timeHeading: () => __( 'Book a time', 'solo-booking' ),
		markStyle: 'geometric',
		serviceArrow: 'next',
		accent: '#4645c5',
	},
};
