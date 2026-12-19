import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/admin.css (.setup-return, .inline-problem, #setup-warning).
const noticeVariants = cva(
	'flex items-center justify-between gap-[14px] rounded-tile px-[18px] py-[14px] text-ui leading-[1.5]',
	{
		variants: {
			tone: {
				info: 'bg-notice-info-bg text-notice-info-fg',
				warning: 'bg-notice-warning-bg text-notice-warning-fg',
				danger: 'bg-danger-bg text-danger-fg',
			},
		},
		defaultVariants: { tone: 'info' },
	},
);

interface NoticeProps extends VariantProps< typeof noticeVariants > {
	children: ReactNode;
	action?: ReactNode;
	live?: 'polite' | 'assertive';
	className?: string;
}

const Notice = ( { tone, children, action, live, className }: NoticeProps ) => (
	<div
		role={ live === 'assertive' ? 'alert' : live && 'status' }
		className={ cn( noticeVariants( { tone } ), className ) }
	>
		<span className="flex-1">{ children }</span>
		{ action }
	</div>
);

export default Notice;
