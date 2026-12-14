import type { CSSProperties } from 'react';

interface SkeletonProps {
	width?: string | number;
	height?: string | number;
	radius?: number | string;
	className?: string;
	style?: CSSProperties;
}

const Skeleton = ( {
	width = '100%',
	height = 16,
	radius = 6,
	className,
	style,
}: SkeletonProps ) => (
	<div
		className={ className ? `sb-skeleton ${ className }` : 'sb-skeleton' }
		style={ { width, height, borderRadius: radius, ...style } }
	/>
);

export default Skeleton;
