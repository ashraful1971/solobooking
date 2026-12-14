import { registerBlockType } from '@wordpress/blocks';
import { useBlockProps } from '@wordpress/block-editor';
import { Button, Placeholder } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import metadata from './block.json';

const Edit = () => (
	<div { ...useBlockProps() }>
		<Placeholder
			label={ __( 'Booking form', 'solo-booking' ) }
			instructions={ __(
				'Your booking form shows here on the live page. Set it up in Solo Booking settings.',
				'solo-booking',
			) }
		>
			<Button
				variant="secondary"
				href="admin.php?page=solo-booking#/settings"
				target="_blank"
				rel="noopener noreferrer"
			>
				{ __( 'Open settings', 'solo-booking' ) }
			</Button>
		</Placeholder>
	</div>
);

registerBlockType( metadata.name, { edit: Edit, save: () => null } );
