import type { ReactNode } from 'react';
import Icon, { type IconName } from '../atoms/Icon';
import Heading from './Heading';

interface Props {
	title: string;
	text: string;
	icon?: IconName;
	asHeading?: boolean;
	children?: ReactNode;
}

export default function MessageState( {
	title,
	text,
	icon = 'calendar',
	asHeading = false,
	children,
}: Props ) {
	return (
		<div className="message">
			<Icon name={ icon } />
			{ asHeading ? <Heading>{ title }</Heading> : <h3>{ title }</h3> }
			<p>{ text }</p>
			{ children }
		</div>
	);
}
