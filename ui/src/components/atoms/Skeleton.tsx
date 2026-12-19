import type { CSSProperties } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8 (.wash, .wash.disk/.art/.heading/.short).
const skeletonVariants = cva(
	'block animate-[sb-shimmer_1.6s_linear_infinite] bg-[linear-gradient(90deg,var(--sb-color-skeleton)_25%,var(--sb-color-skeleton-shine)_50%,var(--sb-color-skeleton)_75%)] bg-size-[200%_100%]',
	{
		variants: {
			shape: {
				line: 'h-[var(--h,12px)] w-[var(--w,100%)] rounded-[var(--r,999px)]',
				heading: 'h-[17px] w-[var(--w,40%)] rounded-full',
				disk: 'size-[var(--w,37px)] shrink-0 rounded-full',
				art: 'h-[54px] w-[51px] shrink-0 rounded-tile',
			},
		},
		defaultVariants: { shape: 'line' },
	},
);

const toLength = ( value: number | string | undefined ) =>
	typeof value === 'number' ? `${ value }px` : value;

interface SkeletonProps extends VariantProps< typeof skeletonVariants > {
	width?: number | string;
	height?: number | string;
	radius?: number | string;
	className?: string;
}

const Skeleton = ( { shape, width, height, radius, className }: SkeletonProps ) => {
	const size = {
		'--w': toLength( width ),
		'--h': toLength( height ),
		'--r': toLength( radius ),
	} as CSSProperties;
	return (
		<span
			aria-hidden="true"
			className={ cn( skeletonVariants( { shape } ), className ) }
			// eslint-disable-next-line react/forbid-dom-props -- dynamic size
			style={ size }
		/>
	);
};

export default Skeleton;
