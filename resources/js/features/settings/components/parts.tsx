import type { ReactNode } from 'react';
import Icon, { type IconName } from '@/components/atoms/Icon';
import { Input, Select, Textarea } from '@/components/atoms/Input';
import Switch from '@/components/atoms/Switch';
import FormField from '@/components/molecules/FormField';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/settings.css (.grouping, .group-title, .option, .pick-one).

export const Grouping = ( {
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
} ) => <div className={ cn( 'sb-settings-grouping', className ) }>{ children }</div>;

export const GroupTitle = ( { icon, children }: { icon: IconName; children: ReactNode } ) => (
	<h3 className="sb-settings-group-title">
		<Icon name={ icon } size={ 18 } />
		{ children }
	</h3>
);

export const FieldPair = ( { children }: { children: ReactNode } ) => (
	<div className="sb-settings-pair">{ children }</div>
);

interface OptionRowProps {
	title: ReactNode;
	hint?: ReactNode;
	children?: ReactNode;
	wrap?: boolean;
	className?: string;
}

/**
 * A setting with its title and hint on one side and the control on the other.
 * @param root0
 * @param root0.title
 * @param root0.hint
 * @param root0.children
 * @param root0.wrap
 * @param root0.className
 */
export const OptionRow = ( { title, hint, children, wrap, className }: OptionRowProps ) => (
	<div className={ cn( 'sb-settings-option sb-settings-target', wrap && 'flex-wrap', className ) }>
		<span className="sb-settings-option-text">
			<b>{ title }</b>
			{ hint && <small>{ hint }</small> }
		</span>
		{ children }
	</div>
);

interface ToggleRowProps {
	id: string;
	title: string;
	hint: string;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
}

export const ToggleRow = ( { id, title, hint, checked, onChange }: ToggleRowProps ) => (
	<div className="sb-settings-option sb-settings-target">
		<label htmlFor={ id } className="sb-settings-option-text cursor-pointer">
			<b>{ title }</b>
			<small>{ hint }</small>
		</label>
		<Switch
			id={ id }
			checked={ checked }
			onCheckedChange={ onChange }
			label={ title }
			labelHidden
		/>
	</div>
);

interface LinkRowProps {
	id?: string;
	icon: IconName;
	title: string;
	hint: string;
	onClick: () => void;
}

/**
 * A row that opens another setting or manager (V8 button.option).
 * @param root0
 * @param root0.id
 * @param root0.icon
 * @param root0.title
 * @param root0.hint
 * @param root0.onClick
 */
export const LinkRow = ( { id, icon, title, hint, onClick }: LinkRowProps ) => (
	<button
		id={ id }
		type="button"
		className="sb-settings-link-row sb-settings-target"
		onClick={ onClick }
	>
		<Icon name={ icon } size={ 18 } />
		<span className="sb-settings-option-text">
			<b>{ title }</b>
			<small>{ hint }</small>
		</span>
		<Icon name="chevronRight" size={ 16 } />
	</button>
);

interface ChoiceButtonsProps< T extends string > {
	label: string;
	value: T;
	options: { value: T; label: string; id?: string }[];
	onChange: ( value: T ) => void;
}

/**
 * V8 `.pick-one`: a labelled group of pressed buttons.
 * @param root0
 * @param root0.label
 * @param root0.value
 * @param root0.options
 * @param root0.onChange
 */
export const ChoiceButtons = < T extends string >( {
	label,
	value,
	options,
	onChange,
}: ChoiceButtonsProps< T > ) => (
	<div role="group" aria-label={ label } className="sb-settings-pick-one">
		{ options.map( option => (
			<button
				key={ option.value }
				id={ option.id }
				type="button"
				aria-pressed={ option.value === value }
				onClick={ () => onChange( option.value ) }
			>
				{ option.label }
			</button>
		) ) }
	</div>
);

interface SelectOption {
	value: string;
	label: string;
}

/**
 * A stored value missing from the list stays selectable.
 * @param options
 * @param value
 * @param label
 */
export const withValue = (
	options: SelectOption[],
	value: string,
	label = value,
): SelectOption[] =>
	options.some( option => option.value === value ) ? options : [ ...options, { value, label } ];

interface SelectFieldProps {
	id: string;
	label: string;
	hint?: string;
	value: string;
	options: SelectOption[];
	onChange: ( value: string ) => void;
	error?: string;
}

export const SelectField = ( {
	id,
	label,
	hint,
	value,
	options,
	onChange,
	error,
}: SelectFieldProps ) => (
	<div className="sb-settings-field sb-settings-target">
		<FormField label={ label } hint={ hint } error={ error }>
			<Select id={ id } value={ value } onChange={ event => onChange( event.target.value ) }>
				{ options.map( option => (
					<option key={ option.value } value={ option.value }>
						{ option.label }
					</option>
				) ) }
			</Select>
		</FormField>
	</div>
);

interface TextFieldProps {
	id: string;
	label: string;
	hint?: string;
	value: string;
	onChange: ( value: string ) => void;
	onBlur?: () => void;
	error?: string;
	multiline?: boolean;
	type?: 'text' | 'email' | 'url';
	placeholder?: string;
	maxLength?: number;
	required?: boolean;
	inputRef?: ( element: HTMLInputElement | HTMLTextAreaElement | null ) => void;
	onFocus?: () => void;
	rows?: number;
}

export const TextField = ( {
	id,
	label,
	hint,
	value,
	onChange,
	onBlur,
	error,
	multiline,
	type = 'text',
	placeholder,
	maxLength,
	required,
	inputRef,
	onFocus,
	rows = 3,
}: TextFieldProps ) => (
	<div className="sb-settings-field sb-settings-target">
		<FormField label={ label } hint={ hint } error={ error }>
			{ multiline ? (
				<Textarea
					id={ id }
					ref={ inputRef }
					value={ value }
					rows={ rows }
					placeholder={ placeholder }
					maxLength={ maxLength }
					onChange={ event => onChange( event.target.value ) }
					onBlur={ onBlur }
					onFocus={ onFocus }
				/>
			) : (
				<Input
					id={ id }
					ref={ inputRef }
					type={ type }
					value={ value }
					placeholder={ placeholder }
					maxLength={ maxLength }
					required={ required }
					spellCheck={ type === 'text' ? undefined : false }
					onChange={ event => onChange( event.target.value ) }
					onBlur={ onBlur }
					onFocus={ onFocus }
				/>
			) }
		</FormField>
	</div>
);
