<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use RuntimeException;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Settings\SelfServiceSettings;
use Techimium\SoloBooking\Core\Database\DB;

/**
 * Emails each customer one reminder, `reminder_hours` before their booking starts.
 */
class ReminderService {

	private SelfServiceSettings $settings;
	private BookingMailer $mailer;

	public function __construct( SelfServiceSettings $settings, BookingMailer $mailer ) {
		$this->settings = $settings;
		$this->mailer   = $mailer;
	}

	/** @return int Reminders sent. */
	public function sendDue(): int {
		$hours = $this->settings->reminderHours();

		if ( 0 === $hours ) {
			return 0;
		}

		try {
			return (int) DB::withLock(
				'reminders',
				0,
				function () use ( $hours ) {
					return $this->sweep( $hours );
				}
			);
		} catch ( RuntimeException $e ) {
			// Another sweep holds the lock; it will send these.
			return 0;
		}
	}

	private function sweep( int $hours ): int {
		$utc    = new DateTimeZone( 'UTC' );
		$now    = new DateTimeImmutable( 'now', $utc );
		$window = $now->modify( "+{$hours} hours" );
		$sent   = 0;

		$due = Booking::query()
			->with( 'bookingType' )
			->where( 'status', BookingStatus::APPROVED )
			->where( 'reminder_sent_at', null )
			->where( 'start_utc', '>', $now->format( 'Y-m-d H:i:s' ) )
			->where( 'start_utc', '<=', $window->format( 'Y-m-d H:i:s' ) )
			->get();

		foreach ( $due as $booking ) {
			// Booked inside the window: the confirmation email already said everything.
			$start = new DateTimeImmutable( (string) $booking->start_utc, $utc );
			if ( new DateTimeImmutable( (string) $booking->created_at, $utc ) > $start->modify( "-{$hours} hours" ) ) {
				continue;
			}

			// Marked before sending, so a crash can never cause a second reminder.
			$booking->update( [ 'reminder_sent_at' => $now->format( 'Y-m-d H:i:s' ) ] );

			$this->mailer->sendReminder( $booking );
			do_action( HookName::REMINDER_SENT, $booking );
			++$sent;
		}

		return $sent;
	}
}
