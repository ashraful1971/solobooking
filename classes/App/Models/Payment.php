<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\QueryBuilder;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\Enums\PaymentStatus;
use Techimium\SoloBooking\Support\Period;

/**
 * @method static QueryBuilder cashPending()
 * @method static QueryBuilder receivedIn( Period $period )
 */
class Payment extends Model {

	protected static $table_name = 'sb_payments';

	protected static $timestamps = true;

	protected static $fillable = array( 'amount', 'method', 'transaction_id', 'status', 'data' );

	protected static $casts = array(
		'id'     => 'int',
		'amount' => 'int',
		'data'   => 'json',
	);

	/** Cash the owner has not yet confirmed as collected. */
	public static function scopeCashPending( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'method', PaymentMethod::CASH )->where( 'status', PaymentStatus::PENDING );
	}

	/**
	 * Completed payments that may have been received inside the period. A later refund bumps
	 * `updated_at` past the period end, so only the lower bound is applied; callers bucket by
	 * completedAt() (Series::byDay ignores anything outside the period).
	 */
	public static function scopeReceivedIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->where( 'status', PaymentStatus::COMPLETED )->where( 'updated_at', '>=', $period->startUtc() );
	}

	/** UTC timestamp the payment was completed: `data.paid_at`, else the last update. */
	public function completedAt(): string {
		$data = is_array( $this->data ) ? $this->data : array();

		return (string) ( $data['paid_at'] ?? $this->updated_at );
	}

	/** Amount kept after partial refunds, in minor units. */
	public function keptAmount(): int {
		$data = is_array( $this->data ) ? $this->data : array();

		return $this->amount - (int) ( $data['amount_refunded'] ?? 0 );
	}
}
