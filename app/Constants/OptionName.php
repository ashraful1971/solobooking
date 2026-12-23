<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Names of the settings stored in the options table.
 *
 * @since 1.0.0
 */
final class OptionName {

	/**
	 * The owner's name.
	 *
	 * @since 1.0.0
	 */
	public const NAME = 'name';

	/**
	 * The business's name.
	 *
	 * @since 1.0.0
	 */
	public const BUSINESS_NAME = 'business_name';

	/**
	 * The owner's email.
	 *
	 * @since 1.0.0
	 */
	public const ADMIN_EMAIL = 'admin_email';

	/**
	 * Short text about the owner on the booking form.
	 *
	 * @since 1.0.0
	 */
	public const BIO = 'bio';

	/**
	 * IANA name of the timezone the business works in.
	 *
	 * @since 1.0.0
	 */
	public const BUSINESS_TIMEZONE = 'business_timezone';

	/**
	 * Whether visitors see times in the business timezone or their own.
	 *
	 * @since 1.0.0
	 */
	public const TIMEZONE_MODE = 'timezone_mode';

	/**
	 * ISO code of the currency prices are in.
	 *
	 * @since 1.0.0
	 */
	public const CURRENCY = 'currency';

	/**
	 * Hours of notice a visitor must give.
	 *
	 * @since 1.0.0
	 */
	public const MIN_NOTICE = 'min_notice';

	/**
	 * Days ahead a visitor can book.
	 *
	 * @since 1.0.0
	 */
	public const MAX_ADVANCE = 'max_advance';

	/**
	 * Stored and validated, but not used when working out slots.
	 *
	 * @since 1.0.0
	 */
	public const BUFFER_BEFORE = 'buffer_before';

	/**
	 * Minutes kept free after a booking whose service sets no buffer.
	 *
	 * @since 1.0.0
	 */
	public const BUFFER_AFTER = 'buffer_after';

	/**
	 * Weekly hours: weekday => list of ranges, as JSON.
	 *
	 * @since 1.0.0
	 */
	public const AVAILABILITY = 'availability';

	/**
	 * Whether visitors can pay at the appointment.
	 *
	 * @since 1.0.0
	 */
	public const ACCEPT_CASH = 'accept_cash';

	/**
	 * Stripe key used in the browser.
	 *
	 * @since 1.0.0
	 */
	public const STRIPE_PUBLISHABLE_KEY = 'stripe_publishable_key';

	/**
	 * Stripe key used on the server.
	 *
	 * @since 1.0.0
	 */
	public const STRIPE_SECRET_KEY = 'stripe_secret_key';

	/**
	 * Secret Stripe signs webhook calls with.
	 *
	 * @since 1.0.0
	 */
	public const STRIPE_WEBHOOK_SECRET = 'stripe_webhook_secret';

	/**
	 * Email that replies from clients go to.
	 *
	 * @since 1.0.0
	 */
	public const REPLY_TO_EMAIL = 'reply_to_email';

	/**
	 * Text shown after booking.
	 *
	 * @since 1.0.0
	 */
	public const SUCCESS_MESSAGE = 'success_message';

	/**
	 * Page on this site opened after booking.
	 *
	 * @since 1.0.0
	 */
	public const REDIRECT_URL = 'redirect_url';

	/**
	 * Whether clients get a confirmation email.
	 *
	 * @since 1.0.0
	 */
	public const NOTIF_NEW_BOOKING = 'notif_new_booking';

	/**
	 * Hours before a booking its reminder is sent; 0 sends none.
	 *
	 * @since 1.0.0
	 */
	public const REMINDER_HOURS = 'reminder_hours';

	/**
	 * Whether clients can cancel online.
	 *
	 * @since 1.0.0
	 */
	public const ALLOW_CUSTOMER_CANCEL = 'allow_customer_cancel';

	/**
	 * Hours before the start from which clients can no longer cancel online.
	 *
	 * @since 1.0.0
	 */
	public const CANCEL_CUTOFF_HOURS = 'cancel_cutoff_hours';

	/**
	 * The booking form's design.
	 *
	 * @since 1.0.0
	 */
	public const FORM_DESIGN = 'form_design';

	/**
	 * Page the booking form was found on; set by the plugin, not by the owner.
	 *
	 * @since 1.0.0
	 */
	public const BOOKING_PAGE = 'booking_page_id';

	/**
	 * Settings the owner can change.
	 *
	 * @since 1.0.0
	 */
	public const EDITABLE = [
		self::NAME,
		self::BUSINESS_NAME,
		self::ADMIN_EMAIL,
		self::BIO,
		self::BUSINESS_TIMEZONE,
		self::TIMEZONE_MODE,
		self::CURRENCY,
		self::MIN_NOTICE,
		self::MAX_ADVANCE,
		self::BUFFER_BEFORE,
		self::BUFFER_AFTER,
		self::AVAILABILITY,
		self::ACCEPT_CASH,
		self::STRIPE_PUBLISHABLE_KEY,
		self::STRIPE_SECRET_KEY,
		self::STRIPE_WEBHOOK_SECRET,
		self::REPLY_TO_EMAIL,
		self::SUCCESS_MESSAGE,
		self::REDIRECT_URL,
		self::NOTIF_NEW_BOOKING,
		self::REMINDER_HOURS,
		self::ALLOW_CUSTOMER_CANCEL,
		self::CANCEL_CUTOFF_HOURS,
		self::FORM_DESIGN,
	];

	/**
	 * Secrets are write-only: never sent to the browser, never overwritten with an empty value.
	 *
	 * @since 1.0.0
	 */
	public const SECRETS = [ self::STRIPE_SECRET_KEY, self::STRIPE_WEBHOOK_SECRET ];
}
