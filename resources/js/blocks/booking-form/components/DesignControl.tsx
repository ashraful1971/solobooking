import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, RadioControl } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { designLabel, formDesigns, type FormDesign } from '@/lib/formDesigns';

interface DesignControlProps {
	pinned?: FormDesign;
	site: FormDesign;
	onChange: ( design?: FormDesign ) => void;
}

const SITE = '';

const DesignControl = ( { pinned, site, onChange }: DesignControlProps ) => (
	<InspectorControls>
		<PanelBody title={ __( 'Design', 'solo-booking' ) }>
			<RadioControl
				label={ __( 'Form design', 'solo-booking' ) }
				help={ __(
					'Pick a design for this page, or follow the design chosen in Solo Booking settings.',
					'solo-booking',
				) }
				selected={ pinned ?? SITE }
				options={ [
					{
						/* translators: %s: name of the form design chosen in settings, e.g. Coast */
						label: sprintf( __( 'Use site setting (%s)', 'solo-booking' ), designLabel( site ) ),
						value: SITE,
					},
					...formDesigns().map( design => ( {
						label: `${ design.label } — ${ design.description }`,
						value: design.value,
					} ) ),
				] }
				onChange={ value => onChange( value === SITE ? undefined : ( value as FormDesign ) ) }
			/>
		</PanelBody>
	</InspectorControls>
);

export default DesignControl;
