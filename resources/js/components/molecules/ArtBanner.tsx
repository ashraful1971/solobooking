import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/admin.css (.launch-art, .mini-art). The artwork is decorative
// background (design-system/shell.css .sb-art-banner); the content sits on the warm wash.
const bannerVariants = cva( 'sb-art-banner', {
	variants: {
		size: {
			lg: 'min-h-[186px] px-[34px] py-[30px] short:min-h-[158px] short:py-[23px] max-[1181px]:px-[21px] max-[761px]:px-5',
			sm: 'flex min-h-[119px] flex-col items-start justify-center rounded-tile px-[18px] py-[23px]',
		},
	},
	defaultVariants: { size: 'lg' },
} );

interface ArtBannerProps extends VariantProps< typeof bannerVariants > {
	children: ReactNode;
	className?: string;
}

const ArtBanner = ( { size = 'lg', className, children }: ArtBannerProps ) => (
	<div data-size={ size } className={ cn( bannerVariants( { size } ), className ) }>
		{ children }
	</div>
);

export default ArtBanner;
