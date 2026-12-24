import type { ComponentType, ReactNode } from 'react';
import type { FormDesign } from '@/lib/formDesigns';
import type { VisitorConfig } from '../config';

export interface ShellProps {
	config: VisitorConfig;
	/** Side panel content for Coast (intro, live summary); ignored by the other designs. */
	side?: ReactNode;
	steps?: ReactNode;
	compact?: ReactNode;
	children: ReactNode;
}

export interface DesignSpec {
	id: FormDesign;
	Shell: ComponentType< ShellProps >;
	opensOnFirstService: boolean;
	schedule: 'month' | 'week';
	showSteps: boolean;
	servicesHeading: () => string;
	timeHeading: () => string;
	markStyle: 'geometric' | 'botanical';
	serviceArrow: 'next' | 'arrow';
	/** Accent colour handed to Stripe's iframe, which cannot read the shadow root's tokens. */
	accent: string;
}
