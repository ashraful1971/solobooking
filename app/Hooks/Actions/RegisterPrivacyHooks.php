<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\WordPress\Hook;

/**
 * Integrates Solo Booking with WordPress's built-in personal-data export/erasure
 * framework (Tools → Export/Erase Personal Data) and suggested privacy-policy
 * content (Settings → Privacy), for the customer data stored on bookings.
 */
class RegisterPrivacyHooks extends Hook {

	private const EXPORTER_ERASER_ID = 'solo-booking-bookings';
	private const PER_PAGE           = 20;

	public function getName(): string {
		return 'admin_init';
	}

	public function getType(): string {
		return self::ACTION;
	}

	public function handle( ...$args ) {
		add_filter( 'wp_privacy_personal_data_exporters', [ $this, 'registerExporter' ] );
		add_filter( 'wp_privacy_personal_data_erasers', [ $this, 'registerEraser' ] );

		wp_add_privacy_policy_content(
			__( 'Solo Booking', 'solo-booking' ),
			$this->policyContent(),
		);
	}

	/**
	 * @param array $exporters
	 * @return array
	 */
	public function registerExporter( $exporters ) {
		$exporters[ self::EXPORTER_ERASER_ID ] = [
			'exporter_friendly_name' => __( 'Solo Booking', 'solo-booking' ),
			'callback'               => [ $this, 'exportData' ],
		];

		return $exporters;
	}

	/**
	 * @param array $erasers
	 * @return array
	 */
	public function registerEraser( $erasers ) {
		$erasers[ self::EXPORTER_ERASER_ID ] = [
			'eraser_friendly_name' => __( 'Solo Booking', 'solo-booking' ),
			'callback'             => [ $this, 'eraseData' ],
		];

		return $erasers;
	}

	/**
	 * @return array{data: array, done: bool}
	 */
	public function exportData( string $email, int $page = 1 ): array {
		$bookings = Booking::findByEmail( $email, $page, self::PER_PAGE );

		$data = [];
		foreach ( $bookings as $booking ) {
			$data[] = [
				'group_id'    => self::EXPORTER_ERASER_ID,
				'group_label' => __( 'Solo Booking Bookings', 'solo-booking' ),
				'item_id'     => 'solo-booking-booking-' . $booking->id,
				'data'        => [
					[
						'name'  => __( 'Service', 'solo-booking' ),
						'value' => (string) ( $booking->bookingType ? $booking->bookingType->name : '' ),
					],
					[
						'name'  => __( 'Date', 'solo-booking' ),
						'value' => substr( (string) $booking->start_local, 0, 10 ),
					],
					[
						'name'  => __( 'Time', 'solo-booking' ),
						'value' => substr( (string) $booking->start_local, 11 ),
					],
					[
						'name'  => __( 'Status', 'solo-booking' ),
						'value' => (string) $booking->status,
					],
					[
						'name'  => __( 'Name', 'solo-booking' ),
						'value' => (string) $booking->name,
					],
					[
						'name'  => __( 'Phone', 'solo-booking' ),
						'value' => (string) $booking->phone,
					],
					[
						'name'  => __( 'Email', 'solo-booking' ),
						'value' => (string) $booking->email,
					],
					[
						'name'  => __( 'Message', 'solo-booking' ),
						'value' => (string) ( $booking->description ?? '' ),
					],
				],
			];
		}

		return [
			'data' => $data,
			'done' => count( $bookings ) < self::PER_PAGE,
		];
	}

	/**
	 * Always re-queries page 1: each erased row stops matching $email, so the
	 * "next page" of remaining matches is always at offset 0. See
	 * Booking::findByEmail()'s docblock.
	 *
	 * @return array{items_removed: bool, items_retained: bool, messages: array, done: bool}
	 */
	public function eraseData( string $email, int $page = 1 ): array {
		$bookings = Booking::findByEmail( $email, 1, self::PER_PAGE );

		foreach ( $bookings as $booking ) {
			Booking::query()->where( 'id', $booking->id )->update(
				[
					'name'        => __( 'Erased customer', 'solo-booking' ),
					'email'       => '',
					'phone'       => '',
					'description' => '',
				]
			);
		}

		return [
			'items_removed'  => count( $bookings ) > 0,
			'items_retained' => false,
			'messages'       => [],
			'done'           => count( $bookings ) < self::PER_PAGE,
		];
	}

	private function policyContent(): string {
		$collection = __(
			'When you book an appointment, we collect your name, phone number, email address, and any message you submit with your booking. This data is used to manage your appointment and to contact you about it.',
			'solo-booking'
		);

		$stripe = __(
			'If you pay by card, your payment details are sent directly to Stripe, our payment processor, to process the transaction. We do not store your card details. See Stripe\'s Privacy Policy at https://stripe.com/privacy for details on how Stripe handles your data.',
			'solo-booking'
		);

		$retention = __(
			'Your booking record is retained as part of our scheduling and financial history. You may request a copy of your data or ask us to erase your personal details using this site\'s Export/Erase Personal Data tools.',
			'solo-booking'
		);

		return wpautop( implode( "\n\n", [ $collection, $stripe, $retention ] ) );
	}
}
