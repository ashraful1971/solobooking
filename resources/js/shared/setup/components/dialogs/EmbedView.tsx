import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import CopyField from '@/components/molecules/CopyField';
import { toast } from '@/components/ui/use-toast';
import { BLOCK_NAME, ONE_METHOD_NOTE, blockTitle, embedGuidance, shortcode } from '@/lib/embed';
import type { DialogView } from '../../context';
import { Actions, Fine } from './parts';

// Reference: design-concepts/coast-v8/admin.js (embedGuide). Static: no request needed.
const EmbedView = ( {
	onView,
	onClose,
}: {
	onView: ( view: DialogView ) => void;
	onClose: () => void;
} ) => {
	const guidance = embedGuidance();

	return (
		<>
			<h3 className="text-copy font-[620] tracking-[-0.024em]">
				{ __( 'Booking form block', 'solo-booking' ) }
			</h3>
			<p className="text-body leading-[1.55]">{ guidance.block }</p>
			<p className="text-meta text-muted">
				{ blockTitle() } · <code>{ BLOCK_NAME }</code>
			</p>
			<h3 className="text-copy font-[620] tracking-[-0.024em]">
				{ __( 'Shortcode', 'solo-booking' ) }
			</h3>
			<p className="text-body leading-[1.55]">{ guidance.shortcode }</p>
			<CopyField
				value={ shortcode() }
				label={ __( 'Shortcode', 'solo-booking' ) }
				onCopied={ () => toast( { title: __( 'Shortcode copied', 'solo-booking' ) } ) }
			/>
			<Fine>{ ONE_METHOD_NOTE }</Fine>
			<Actions>
				<Button icon="arrowLeft" onClick={ () => onView( 'manage' ) }>
					{ __( 'Booking page', 'solo-booking' ) }
				</Button>
				<Button variant="primary" icon="check" onClick={ onClose }>
					{ __( 'Done', 'solo-booking' ) }
				</Button>
			</Actions>
		</>
	);
};

export default EmbedView;
