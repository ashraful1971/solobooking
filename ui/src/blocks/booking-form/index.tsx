import { registerBlockType } from '@wordpress/blocks';
import { useBlockProps } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';
import metadata from './block.json';

const Edit = () => (
	<div
		{ ...useBlockProps( {
			style: { padding: '24px', border: '1px dashed #949494', textAlign: 'center' },
		} ) }
	>
		<strong>{ __( 'Your booking form appears here', 'solo-booking' ) }</strong>
		<p>
			<a href="admin.php?page=solo-booking#/settings">
				{ __( 'Open Solo Booking settings', 'solo-booking' ) }
			</a>
		</p>
	</div>
);

registerBlockType( metadata.name, { edit: Edit, save: () => null } );
