import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import { useAnimatedClose } from '@/hooks/useAnimatedClose';

interface SideDrawerProps {
	title: string;
	ariaLabel?: string;
	headerActions?: ReactNode;
	onClose: () => void;
	children: ( close: () => void ) => ReactNode;
}

const CLOSE_MS = 200;

const SideDrawer = ( { title, ariaLabel, headerActions, onClose, children }: SideDrawerProps ) => {
	const { isClosing, close } = useAnimatedClose( onClose, CLOSE_MS );

	return (
		<>
			<button
				type="button"
				tabIndex={ -1 }
				aria-label={ __( 'Close', 'solo-booking' ) }
				className={ isClosing ? 'sb-overlay-exit' : 'sb-overlay-enter' }
				style={ {
					position: 'fixed',
					inset: 0,
					background: 'rgba(0,0,0,0.2)',
					border: 'none',
					cursor: 'default',
					zIndex: 50,
				} }
				onClick={ close }
			/>

			<div
				role="dialog"
				aria-modal="true"
				aria-label={ ariaLabel ?? title }
				className={ `sb-drawer ${ isClosing ? 'sb-drawer-exit' : 'sb-drawer-enter' }` }
				style={ {
					position: 'fixed',
					top: 'var(--wp-admin--admin-bar--height, 0px)',
					right: 0,
					bottom: 0,
					width: 400,
					maxWidth: '100vw',
					background: 'var(--sb-card)',
					boxShadow: '-4px 0 32px rgba(0,0,0,0.12)',
					overflow: 'auto',
					display: 'flex',
					flexDirection: 'column',
					zIndex: 51,
				} }
			>
				<div
					style={ {
						padding: '22px 24px',
						borderBottom: '1px solid var(--sb-border)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						flexShrink: 0,
					} }
				>
					<span style={ { fontWeight: 700, fontSize: 16 } }>{ title }</span>
					<div style={ { display: 'flex', gap: 8, alignItems: 'center' } }>
						{ headerActions }
						<button
							type="button"
							aria-label={ __( 'Close', 'solo-booking' ) }
							className="sb-icon-btn"
							onClick={ close }
							style={ {
								background: 'none',
								border: 'none',
								color: 'var(--sb-muted)',
								padding: 4,
								cursor: 'pointer',
								display: 'flex',
							} }
						>
							<Icon name="x" size={ 18 } />
						</button>
					</div>
				</div>

				{ children( close ) }
			</div>
		</>
	);
};

export default SideDrawer;
