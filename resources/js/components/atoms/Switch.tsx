import { useId } from '@wordpress/element';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

interface SwitchProps {
	checked: boolean;
	onCheckedChange: ( checked: boolean ) => void;
	label: string;
	/** Keep the label for assistive tech only. */
	labelHidden?: boolean;
	size?: 'md' | 'sm';
	disabled?: boolean;
	className?: string;
	id?: string;
}

// Reference: design-concepts/coast-v8/style.css ([role=switch], #settings input).
const Switch = ( {
	checked,
	onCheckedChange,
	label,
	labelHidden,
	size = 'md',
	disabled,
	className,
	id,
}: SwitchProps ) => {
	const generatedId = useId();
	const switchId = id ?? generatedId;
	const small = size === 'sm';

	const control = (
		<SwitchPrimitive.Root
			id={ switchId }
			checked={ checked }
			onCheckedChange={ onCheckedChange }
			disabled={ disabled }
			aria-label={ labelHidden ? label : undefined }
			className={ cn(
				'inline-flex shrink-0 cursor-pointer items-center rounded-full bg-switch-off transition-colors duration-[150ms] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-switch-on',
				small ? 'h-[19px] w-[32px]' : 'h-[21px] w-[36px]',
				labelHidden && className,
			) }
		>
			<SwitchPrimitive.Thumb
				className={ cn(
					'ms-[2px] block rounded-full bg-white shadow-thumb transition-transform duration-[150ms]',
					small
						? 'size-[15px] data-[state=checked]:translate-x-[13px] rtl:data-[state=checked]:-translate-x-[13px]'
						: 'size-[17px] data-[state=checked]:translate-x-[15px] rtl:data-[state=checked]:-translate-x-[15px]',
				) }
			/>
		</SwitchPrimitive.Root>
	);

	if ( labelHidden ) {
		return control;
	}

	return (
		<div className={ cn( 'flex min-h-[37px] items-center justify-between gap-3', className ) }>
			<label htmlFor={ switchId } className="cursor-pointer text-ui">
				{ label }
			</label>
			{ control }
		</div>
	);
};

export default Switch;
