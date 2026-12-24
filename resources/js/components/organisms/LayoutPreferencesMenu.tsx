import * as Popover from '@radix-ui/react-popover';
import { portalContainer } from '@/lib/portal';
import IconButton from '@/components/atoms/IconButton';
import Switch from '@/components/atoms/Switch';

export interface PreferenceRow< K extends string = string > {
	key: K;
	label: string;
	checked: boolean;
}

interface LayoutPreferencesMenuProps< K extends string > {
	title: string;
	rows: PreferenceRow< K >[];
	onChange: ( key: K, value: boolean ) => void;
}

// Reference: design-concepts/coast-v8/style.css (.preferences, .switcher, #settings).
const LayoutPreferencesMenu = < K extends string >( {
	title,
	rows,
	onChange,
}: LayoutPreferencesMenuProps< K > ) => (
	<Popover.Root>
		<Popover.Trigger asChild>
			<IconButton icon="sliders" label={ title } variant="ghost" className="text-icon" />
		</Popover.Trigger>
		<Popover.Portal container={ portalContainer() }>
			<Popover.Content
				align="end"
				sideOffset={ 9 }
				collisionPadding={ 8 }
				aria-label={ title }
				className="z-[var(--sb-z-popover)] w-[239px] max-w-[calc(100vw-16px)] rounded-popover border border-line bg-surface px-[17px] pt-4 pb-[10px] shadow-popover animate-[sb-enter_var(--sb-duration-fast)_ease-out] focus:outline-none"
			>
				<h2 className="mb-[7px] text-copy font-[640] tracking-[-0.03em]">{ title }</h2>
				{ rows.map( row => (
					<Switch
						key={ row.key }
						size="sm"
						label={ row.label }
						checked={ row.checked }
						onCheckedChange={ value => onChange( row.key, value ) }
					/>
				) ) }
			</Popover.Content>
		</Popover.Portal>
	</Popover.Root>
);

export default LayoutPreferencesMenu;
