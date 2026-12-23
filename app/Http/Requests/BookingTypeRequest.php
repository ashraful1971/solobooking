<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\DepositType;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\App\Support\Pricing;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;

class BookingTypeRequest extends FormRequest {

	public const MAX_CENTS = 100000000;

	public function labels(): array {
		return array(
			'name'           => __( 'Name', 'solo-booking' ),
			'description'    => __( 'Description', 'solo-booking' ),
			'duration'       => __( 'Duration', 'solo-booking' ),
			'price'          => __( 'Price', 'solo-booking' ),
			'deposit_type'   => __( 'Deposit type', 'solo-booking' ),
			'deposit_amount' => __( 'Deposit amount', 'solo-booking' ),
			'buffer_time'    => __( 'Buffer time', 'solo-booking' ),
			'active'         => __( 'Active', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'name'           => array( 'required', 'max:255' ),
			'description'    => array( 'nullable', 'max:2000' ),
			'duration'       => array( 'required', 'integer', 'min:1' ),
			'price'          => array( 'nullable', 'integer', 'min:0', 'max:' . self::MAX_CENTS ),
			'deposit_type'   => array( 'nullable', 'in:fixed,percent' ),
			'deposit_amount' => array( 'nullable', 'integer', 'min:0', 'max:' . self::MAX_CENTS ),
			'buffer_time'    => array( 'nullable', 'integer' ),
			'active'         => array( 'nullable', 'integer' ),
		);
	}

	/**
	 * Price and fixed deposit are integer cents; a percent deposit is a whole
	 * percentage. The cross-field limits can't be expressed as single-field rules.
	 *
	 * @throws ValidationException
	 */
	public function validate( array $data ): array {
		$validated = parent::validate( $data );

		$type    = $validated['deposit_type'] ?? DepositType::FIXED;
		$deposit = (int) ( $validated['deposit_amount'] ?? 0 );

		if ( DepositType::PERCENT === $type && $deposit > 100 ) {
			throw new ValidationException( esc_html__( 'A percentage deposit must be between 0 and 100.', 'solo-booking' ) );
		}

		if ( DepositType::FIXED === $type && $deposit > (int) ( $validated['price'] ?? 0 ) ) {
			throw new ValidationException( esc_html__( 'The deposit cannot be more than the price.', 'solo-booking' ) );
		}

		$payable = Pricing::deposit( (int) ( $validated['price'] ?? 0 ), (string) $type, $deposit );

		if ( $payable > 0 && $payable < PaymentSettings::MIN_CARD_CHARGE && ( new PaymentSettings() )->acceptsCard() ) {
			/* translators: %s: formatted minimum charge */
			throw new ValidationException( esc_html( sprintf( __( 'Card payments need a deposit of at least %s. Raise the deposit, or set it to zero.', 'solo-booking' ), Money::format( PaymentSettings::MIN_CARD_CHARGE, BusinessProfile::currency() ) ) ) );
		}

		return $validated;
	}
}
