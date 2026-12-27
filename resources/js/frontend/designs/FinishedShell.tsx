import type { ShellProps } from './types';
import Header from './Header';

/**
 * Confirmation and manage views: a centred card with the brand header, in every design.
 * @param root0
 * @param root0.config
 * @param root0.children
 */
export default function FinishedShell( { config, children }: ShellProps ) {
	return (
		<div className="frame">
			<Header design={ config.design } name={ config.businessName } />
			<div className="content">{ children }</div>
		</div>
	);
}
