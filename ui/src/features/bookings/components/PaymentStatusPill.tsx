import { formatMoney } from '@/lib/money';
import type { BookingPayment } from '@/types/api';
import { paymentDisplay, paymentMethodLabel, type PaymentTone } from '../payment';

const TONES: Record< PaymentTone, { bg: string; color: string } > = {
	paid: { bg: 'var(--sb-green-light)', color: 'var(--sb-green)' },
	unpaid: { bg: 'oklch(0.96 0.04 70)', color: 'oklch(0.62 0.13 70)' },
	neutral: { bg: 'rgba(0,0,0,0.06)', color: 'var(--sb-muted)' },
};

const PaymentStatusPill = ( {
	payment,
	totalCents,
}: {
	payment: BookingPayment | null | undefined;
	totalCents?: number;
} ) => {
	const { label, tone } = paymentDisplay( payment, totalCents );
	const colors = TONES[ tone ];
	return (
		<span
			style={ { display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 } }
		>
			<span
				style={ {
					background: colors.bg,
					color: colors.color,
					borderRadius: 99,
					padding: '2px 10px',
					fontSize: 12,
					fontWeight: 600,
				} }
			>
				{ label }
			</span>
			{ payment && (
				<span style={ { fontSize: 12, color: 'var(--sb-muted)', fontWeight: 400 } }>
					{ paymentMethodLabel( payment.method ) } · { formatMoney( payment.amount ) }
				</span>
			) }
		</span>
	);
};

export default PaymentStatusPill;
