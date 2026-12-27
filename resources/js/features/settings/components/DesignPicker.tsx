import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import { formDesigns, type FormDesign } from '@/lib/formDesigns';
import { fieldId } from '../types';

interface DesignPickerProps {
	value: FormDesign;
	onChange: ( value: FormDesign ) => void;
}

// Reference: design-concepts/coast-v8/settings.js (styleView) and settings.css (.designs, .sample-layout).
const DesignPicker = ( { value, onChange }: DesignPickerProps ) => (
	<div
		id={ fieldId( 'form_design' ) }
		role="group"
		tabIndex={ -1 }
		aria-label={ __( 'Form design', 'solo-booking' ) }
		className="sb-settings-designs sb-settings-target"
	>
		{ formDesigns().map( design => (
			<button
				key={ design.value }
				type="button"
				data-form-design={ design.value }
				aria-pressed={ design.value === value }
				onClick={ () => onChange( design.value ) }
			>
				<span className="sb-settings-sample" aria-hidden="true">
					<i />
					<i />
					<i />
					<i />
				</span>
				<span className="sb-settings-style-meta">
					<b>{ design.label }</b>
					<small>{ design.description }</small>
				</span>
				<Icon name="checkCircle" size={ 18 } />
			</button>
		) ) }
	</div>
);

export default DesignPicker;
