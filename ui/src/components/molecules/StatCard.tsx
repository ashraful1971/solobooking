import Icon, { type IconName } from '@/components/atoms/Icon';
import Sparkline from './Sparkline';

interface StatCardProps {
	icon: IconName;
	label: string;
	value: string | number;
	sub?: string;
	subUp?: boolean;
	sparkData?: number[];
	color: string;
}

const StatCard = ( { icon, label, value, sub, subUp, sparkData, color }: StatCardProps ) => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			padding: '20px 22px',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
			display: 'flex',
			flexDirection: 'column',
			gap: 12,
		} }
	>
		<div style={ { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' } }>
			<div style={ { display: 'flex', flexDirection: 'column', gap: 4 } }>
				<span
					style={ {
						fontSize: 12,
						color: 'var(--sb-muted)',
						fontWeight: 500,
						letterSpacing: '0.03em',
						textTransform: 'uppercase',
					} }
				>
					{ label }
				</span>
				<span
					style={ {
						fontSize: 28,
						fontWeight: 600,
						letterSpacing: '-0.02em',
						lineHeight: 1,
						color: 'var(--sb-text)',
					} }
				>
					{ value }
				</span>
			</div>
			<div
				style={ {
					background: `color-mix(in oklch, ${ color } 14%, transparent)`,
					color,
					borderRadius: 10,
					padding: 9,
					display: 'flex',
				} }
			>
				<Icon name={ icon } size={ 17 } />
			</div>
		</div>
		<div style={ { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' } }>
			{ sub && (
				<span style={ { fontSize: 12, color: subUp ? 'var(--sb-green)' : 'var(--sb-muted)' } }>
					{ subUp !== undefined && <span style={ { marginRight: 3 } }>{ subUp ? '↑' : '↓' }</span> }
					{ sub }
				</span>
			) }
			{ sparkData && <Sparkline data={ sparkData } color={ color } /> }
		</div>
	</div>
);

export default StatCard;
