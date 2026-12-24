import type { ReactElement, ReactNode } from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { portalContainer } from '@/lib/portal';

interface TooltipProps {
	content: ReactNode;
	side?: 'top' | 'bottom' | 'left' | 'right';
	children: ReactElement;
}

// Reference: design-concepts/coast-v8/style.css (#detail-tip). Opens on hover and focus; Escape closes.
const Tooltip = ( { content, side = 'top', children }: TooltipProps ) => (
	<TooltipPrimitive.Root>
		<TooltipPrimitive.Trigger asChild>{ children }</TooltipPrimitive.Trigger>
		<TooltipPrimitive.Portal container={ portalContainer() }>
			<TooltipPrimitive.Content
				side={ side }
				sideOffset={ 6 }
				collisionPadding={ 8 }
				className="z-[var(--sb-z-toast)] rounded-badge bg-tooltip px-[11px] py-[7px] text-center text-meta leading-[1.6] whitespace-nowrap text-white shadow-tooltip animate-[sb-fade-in_var(--sb-duration-fast)_ease-out]"
			>
				{ content }
			</TooltipPrimitive.Content>
		</TooltipPrimitive.Portal>
	</TooltipPrimitive.Root>
);

export const TooltipProvider = TooltipPrimitive.Provider;

export default Tooltip;
