import type { ShellProps } from '../types';
import Header from '../Header';

export default function BloomShell( { config, compact, children }: ShellProps ) {
	return (
		<div className="frame">
			<Header design="bloom" name={ config.businessName } />
			<div className="content">
				{ compact }
				{ children }
			</div>
		</div>
	);
}
