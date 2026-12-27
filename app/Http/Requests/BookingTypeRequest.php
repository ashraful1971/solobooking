<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\DepositType;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\App\Support\Pricing;
use Techimium\SoloBooking\App\Support\Questions;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;
use function Techimium\SoloBooking\app;

/**
 * A service to create or change.
 *
 * @since 1.0.0
 */
class BookingTypeRequest extends FormRequest {

	/**
	 * Highest price, in minor units.
	 *
	 * @since 1.0.0
	 */
	public const MAX_CENTS = 100000000;

	/**
	 * Get the translated field names.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function labels(): array {
		return [
			'name'           => __( 'Name', 'solo-booking' ),
			'description'    => __( 'Description', 'solo-booking' ),
			'duration'       => __( 'Duration', 'solo-booking' ),
			'price'          => __( 'Price', 'solo-booking' ),
			'deposit_type'   => __( 'Deposit type', 'solo-booking' ),
			'deposit_amount' => __( 'Deposit amount', 'solo-booking' ),
			'buffer_time'    => __( 'Buffer time', 'solo-booking' ),
			'active'         => __( 'Active', 'solo-booking' ),
			'questions'      => __( 'Questions', 'solo-booking' ),
		];
	}

	/**
	 * Get the validation rules.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function rules(): array {
		return [
			'name'           => [ 'required', 'max:255' ],
			'description'    => [ 'nullable', 'max:2000' ],
			'duration'       => [ 'required', 'integer', 'min:1' ],
			'price'          => [ 'nullable', 'integer', 'min:0', 'max:' . self::MAX_CENTS ],
			'deposit_type'   => [ 'nullable', 'in:fixed,percent' ],
			'deposit_amount' => [ 'nullable', 'integer', 'min:0', 'max:' . self::MAX_CENTS ],
			'buffer_time'    => [ 'nullable', 'integer' ],
			'active'         => [ 'nullable', 'integer' ],
			'questions'      => [ 'nullable', 'array' ],
		];
	}

	/**
	 * Check the deposit against the price. Price and fixed deposit are in minor units; a percent
	 * deposit is a whole percentage.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When the deposit is too high, or too low to charge a card, or a question is incomplete.
	 */
	protected function passedValidation(): void {
		if ( array_key_exists( 'questions', $this->input ) ) {
			$this->input['questions'] = Questions::normalise( (array) $this->input['questions'] );
		}

		$type    = $this->string( 'deposit_type', DepositType::FIXED );
		$price   = $this->integer( 'price' );
		$deposit = $this->integer( 'deposit_amount' );

		if ( $type === DepositType::PERCENT && $deposit > 100 ) {
			throw new ValidationException( esc_html__( 'A percentage deposit must be between 0 and 100.', 'solo-booking' ) );
		}

		if ( $type === DepositType::FIXED && $deposit > $price ) {
			throw new ValidationException( esc_html__( 'The deposit cannot be more than the price.', 'solo-booking' ) );
		}

		$payable = Pricing::deposit( $price, $type, $deposit );

		if ( $payable > 0 && $payable < PaymentSettings::MIN_CARD_CHARGE && app( PaymentSettings::class )->acceptsCard() ) {
			/* translators: %s: formatted minimum charge */
			throw new ValidationException( esc_html( sprintf( __( 'Card payments need a deposit of at least %s. Raise the deposit, or set it to zero.', 'solo-booking' ), Money::format( PaymentSettings::MIN_CARD_CHARGE, BusinessProfile::currency() ) ) ) );
		}
	}
}
