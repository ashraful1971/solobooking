import { cn } from '@/lib/utils';

/**
 * Distant coastline art behind the workspace; styled in design-system/shell.css.
 * @param root0
 * @param root0.visible
 */
const CoastalBackdrop = ( { visible }: { visible: boolean } ) => (
	<div aria-hidden="true" className={ cn( 'sb-coastal-backdrop', visible && 'is-visible' ) } />
);

export default CoastalBackdrop;
