import { __ } from '@wordpress/i18n';
import Icon from '../atoms/Icon';

interface Props {
	earlier?: string;
	later?: string;
	onPick: ( date: string ) => void;
}

export default function DateNav( { earlier, later, onPick }: Props ) {
	return (
		<div className="nav">
			<button
				type="button"
				className="square"
				aria-label={ __( 'Earlier dates', 'solo-booking' ) }
				title={ __( 'Earlier dates', 'solo-booking' ) }
				disabled={ ! earlier }
				onClick={ () => earlier && onPick( earlier ) }
			>
				<Icon name="prev" />
			</button>
			<button
				type="button"
				className="square"
				aria-label={ __( 'Later dates', 'solo-booking' ) }
				title={ __( 'Later dates', 'solo-booking' ) }
				disabled={ ! later }
				onClick={ () => later && onPick( later ) }
			>
				<Icon name="next" />
			</button>
		</div>
	);
}
