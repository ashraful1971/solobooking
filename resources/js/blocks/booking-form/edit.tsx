import { useBlockProps } from '@wordpress/block-editor';
import { DEFAULT_FORM_DESIGN, isFormDesign, type FormDesign } from '@/lib/formDesigns';
import DesignControl from './components/DesignControl';
import DesignPreview from './components/DesignPreview';

export interface BlockAttributes extends Record< string, unknown > {
	design?: FormDesign;
}

const FALLBACK_SETTINGS = 'admin.php?page=solo-booking#/settings/booking-form';

const Edit = ( {
	attributes,
	setAttributes,
}: {
	attributes: BlockAttributes;
	setAttributes: ( attributes: Partial< BlockAttributes > ) => void;
} ) => {
	const config = window.soloBookingBlock ?? {};
	const site = isFormDesign( config.siteDesign ) ? config.siteDesign : DEFAULT_FORM_DESIGN;
	const pinned = isFormDesign( attributes.design ) ? attributes.design : undefined;

	return (
		<div { ...useBlockProps() }>
			<DesignControl
				pinned={ pinned }
				site={ site }
				// Undefined removes the attribute, so the saved block follows the site setting.
				onChange={ design => setAttributes( { design } ) }
			/>
			<DesignPreview
				design={ pinned ?? site }
				pinned={ Boolean( pinned ) }
				settingsUrl={ config.settingsUrl ?? FALLBACK_SETTINGS }
			/>
		</div>
	);
};

export default Edit;
