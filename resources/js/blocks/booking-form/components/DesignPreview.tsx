import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { blockTitle } from '@/lib/embed';
import { designLabel, type FormDesign } from '@/lib/formDesigns';
import DesignThumb from './DesignThumb';

interface DesignPreviewProps {
	design: FormDesign;
	pinned: boolean;
	settingsUrl: string;
}

// Reference: design-concepts/coast-v8/block-editor.png. A representation, not the live form:
// the editor makes no public API calls.
const DesignPreview = ( { design, pinned, settingsUrl }: DesignPreviewProps ) => (
	<section className="sb-block-preview" aria-label={ blockTitle() }>
		<DesignThumb design={ design } />
		<div className="sb-block-preview__body">
			<b className="sb-block-preview__title">
				<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
					<rect
						x="3.5"
						y="5"
						width="17"
						height="15.5"
						rx="2.5"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.8"
					/>
					<path
						d="M3.5 10h17M8 3v4M16 3v4"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.8"
						strokeLinecap="round"
					/>
				</svg>
				{ blockTitle() }
			</b>
			<p className="sb-block-preview__text">
				{ __(
					'Clients will see your booking form on the published page. Change services and availability in Solo Booking.',
					'solo-booking',
				) }
			</p>
			<p className="sb-block-preview__design" aria-live="polite">
				{ sprintf(
					/* translators: %s: form design name, e.g. Bloom */
					__( '%s design', 'solo-booking' ),
					designLabel( design ),
				) }
				<span className="sb-block-preview__source">
					{ pinned
						? __( 'Set on this block', 'solo-booking' )
						: __( 'Site setting', 'solo-booking' ) }
				</span>
			</p>
			<Button
				variant="secondary"
				icon={
					<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						<path
							d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.8"
							strokeLinecap="round"
						/>
					</svg>
				}
				href={ settingsUrl }
				target="_blank"
				rel="noopener noreferrer"
			>
				{ __( 'Open settings', 'solo-booking' ) }
			</Button>
		</div>
	</section>
);

export default DesignPreview;
