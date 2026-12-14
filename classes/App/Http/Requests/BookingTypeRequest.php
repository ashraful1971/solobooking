<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\Enums\DepositType;

class BookingTypeRequest extends FormRequest {

	public function rules(): array {
		return array(
			'name'           => array( 'required' ),
			'description'    => array( 'nullable', 'max:2000' ),
			'duration'       => array( 'required', 'integer', 'min:1' ),
			'price'          => array( 'nullable', 'integer', 'min:0' ),
			'deposit_type'   => array( 'nullable', 'in:fixed,percent' ),
			'deposit_amount' => array( 'nullable', 'integer', 'min:0' ),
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
			throw new ValidationException( __( 'A percentage deposit must be between 0 and 100.', 'solo-booking' ) );
		}

		if ( DepositType::FIXED === $type && $deposit > (int) ( $validated['price'] ?? 0 ) ) {
			throw new ValidationException( __( 'The deposit cannot be more than the price.', 'solo-booking' ) );
		}

		return $validated;
	}
}
