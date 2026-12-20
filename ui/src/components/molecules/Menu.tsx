import type { ReactElement } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';
import { portalContainer } from '@/lib/portal';
import Icon from '@/components/atoms/Icon';

export interface MenuItem {
	label: string;
	onSelect: () => void;
	checked?: boolean;
	tone?: 'default' | 'danger';
}

interface MenuProps {
	trigger: ReactElement;
	items: MenuItem[];
	label: string;
	align?: 'start' | 'end';
}

// Reference: design-concepts/coast-v8/style.css (#ranges, #period-menu, .more). Arrow keys,
// typeahead, Escape and focus return come from Radix.
const Menu = ( { trigger, items, label, align = 'start' }: MenuProps ) => (
	<DropdownMenu.Root modal={ false }>
		<DropdownMenu.Trigger asChild>{ trigger }</DropdownMenu.Trigger>
		<DropdownMenu.Portal container={ portalContainer() }>
			<DropdownMenu.Content
				aria-label={ label }
				align={ align }
				sideOffset={ 9 }
				collisionPadding={ 8 }
				className="z-[var(--sb-z-popover)] min-w-[192px] rounded-[13px] border border-line-menu bg-surface p-[6px] shadow-menu animate-[sb-enter_var(--sb-duration-fast)_ease-out]"
			>
				{ items.map( item => (
					<DropdownMenu.Item
						key={ item.label }
						onSelect={ item.onSelect }
						className={ cn(
							'flex h-9 cursor-pointer items-center justify-between gap-3 rounded-badge px-[11px] text-ui font-[480] outline-none select-none data-[highlighted]:bg-surface-highlight',
							item.checked &&
								'bg-surface-selected font-[600] text-selected data-[highlighted]:bg-surface-selected',
							item.tone === 'danger' && 'text-danger-fg',
						) }
					>
						{ item.label }
						{ item.checked && <Icon name="check" size={ 15 } /> }
					</DropdownMenu.Item>
				) ) }
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>
);

export default Menu;
