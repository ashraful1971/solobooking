import type { ShellProps } from '../types';
import Header from '../Header';

export default function TempoShell( { config, compact, children }: ShellProps ) {
	return (
		<div className="frame">
			<Header design="tempo" name={ config.businessName } owner={ config.ownerName } />
			<div className="content">
				{ compact }
				{ children }
			</div>
		</div>
	);
}
