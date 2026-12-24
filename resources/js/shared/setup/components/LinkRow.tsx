import type { ButtonHTMLAttributes } from 'react';
import Icon, { type IconName } from '@/components/atoms/Icon';

interface LinkRowProps extends Omit< ButtonHTMLAttributes< HTMLButtonElement >, 'title' > {
	icon: IconName;
	title: string;
	description: string;
}

// Reference: design-concepts/coast-v8/admin.css (.go-row).
const LinkRow = ( { icon, title, description, type = 'button', ...props }: LinkRowProps ) => (
	<button
		type={ type }
		className="group flex w-full cursor-pointer items-center gap-[13px] border-t border-line pt-[17px] pb-[3px] text-start text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
		{ ...props }
	>
		<Icon name={ icon } size={ 18 } className="text-accent" />
		<span className="flex-1">
			<b className="text-body font-[615] group-hover:text-accent group-hover:underline">
				{ title }
			</b>
			<small className="mt-1 block text-meta leading-[1.5] text-muted">{ description }</small>
		</span>
		<Icon name="chevronRight" size={ 18 } className="text-accent" />
	</button>
);

export default LinkRow;
