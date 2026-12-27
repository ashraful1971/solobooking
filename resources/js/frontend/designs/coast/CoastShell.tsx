import type { ShellProps } from '../types';
import { Brand } from '../Header';

export default function CoastShell( { config, side, steps, compact, children }: ShellProps ) {
	return (
		<div className="frame">
			<aside className="side">
				<Brand design="coast" name={ config.businessName } />
				{ side }
				<div className="land" aria-hidden="true" />
			</aside>
			<div className="content">
				{ steps }
				{ compact }
				{ children }
			</div>
		</div>
	);
}
