import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Badge from '@/components/atoms/Badge';
import Button, { type ButtonProps } from '@/components/atoms/Button';
import ArtBanner from '@/components/molecules/ArtBanner';

/**
 * Warm banner with the page title (and an optional status badge).
 * @param root0
 * @param root0.title
 * @param root0.published
 * @param root0.subtitle
 */
export const PageBanner = ( {
	title,
	published,
	subtitle,
}: {
	title: string;
	published?: boolean;
	subtitle?: string;
} ) => (
	<ArtBanner size="sm">
		{ published !== undefined && (
			<Badge tone={ published ? 'success' : 'neutral' }>
				{ published ? __( 'Published', 'solo-booking' ) : __( 'Not published', 'solo-booking' ) }
			</Badge>
		) }
		<h3 className="mt-2 font-editorial text-[21px] leading-[1.3] font-medium tracking-[-0.04em] text-hero-title">
			{ title }
		</h3>
		{ subtitle && <p className="mt-1 text-body text-muted">{ subtitle }</p> }
	</ArtBanner>
);

export const Actions = ( { children }: { children: ReactNode } ) => (
	<div className="flex flex-wrap justify-end gap-[10px] [&>*]:flex-auto max-[761px]:[&>*]:px-[10px] max-[761px]:[&>*]:text-small">
		{ children }
	</div>
);

export const Fine = ( { children }: { children: ReactNode } ) => (
	<small className="text-small leading-[1.5] text-muted">{ children }</small>
);

interface NewTabLinkProps extends Pick< ButtonProps, 'icon' | 'variant' | 'trailingIcon' > {
	href: string;
	children: ReactNode;
}

/**
 * A link styled as a button that opens in a new tab and says so to screen readers.
 * @param root0
 * @param root0.href
 * @param root0.children
 */
export const NewTabLink = ( { href, children, ...button }: NewTabLinkProps ) => (
	<Button asChild { ...button }>
		<a href={ href } target="_blank" rel="noopener noreferrer">
			{ children }
			<span className="sr-only">{ __( '(opens in a new tab)', 'solo-booking' ) }</span>
		</a>
	</Button>
);
