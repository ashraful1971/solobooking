import * as React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';

import { cn } from '@/lib/utils';
import { portalContainer } from '@/lib/portal';

const Popover = PopoverPrimitive.Root;

const PopoverTrigger = PopoverPrimitive.Trigger;

const PopoverAnchor = PopoverPrimitive.Anchor;

const PopoverContent = React.forwardRef<
	React.ElementRef< typeof PopoverPrimitive.Content >,
	React.ComponentPropsWithoutRef< typeof PopoverPrimitive.Content >
>( ( { className, align = 'center', sideOffset = 4, ...props }, ref ) => (
	<PopoverPrimitive.Portal container={ portalContainer() }>
		<PopoverPrimitive.Content
			ref={ ref }
			align={ align }
			sideOffset={ sideOffset }
			className={ cn(
				'z-[var(--sb-z-popover)] w-72 rounded-popover border border-line bg-surface p-4 text-ink shadow-popover outline-none animate-[sb-enter_var(--sb-duration-fast)_ease-out]',
				className,
			) }
			{ ...props }
		/>
	</PopoverPrimitive.Portal>
) );
PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
