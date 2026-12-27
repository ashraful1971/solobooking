import Icon from '../atoms/Icon';

export default function InfoNotice( { text, alert = false }: { text: string; alert?: boolean } ) {
	return (
		<div className={ `info${ alert ? ' alert' : '' }` } role={ alert ? 'alert' : 'status' }>
			<Icon name={ alert ? 'alert' : 'info' } />
			<span>{ text }</span>
		</div>
	);
}
