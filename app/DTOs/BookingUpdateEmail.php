<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * An email about a change to a booking, rendered with the `booking_update` view.
 *
 * @since 1.0.0
 */
final class BookingUpdateEmail {

	/**
	 * Recipient.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $to;

	/**
	 * Subject.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $subject;

	/**
	 * Title above the text.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $heading;

	/**
	 * Paragraphs above the booking's details.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	public array $intro;

	/**
	 * Address replies go to.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $replyTo;

	/**
	 * Paragraph below the details.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $outro = '';

	/**
	 * Details shown below the service and time: label => value.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	public array $rows = [];

	/**
	 * Link shown below the details, null for none.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $linkUrl = null;

	/**
	 * Text in front of the link, null for the "manage or cancel" text.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $linkLabel = null;

	/**
	 * Paths of files to attach.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	public array $attachments = [];

	/**
	 * Constructor. The optional parts are set as properties.
	 *
	 * @since 1.0.0
	 *
	 * @param string   $to      Recipient.
	 * @param string   $subject Subject.
	 * @param string   $heading Title above the text.
	 * @param string[] $intro   Paragraphs above the booking's details.
	 * @param string   $replyTo Address replies go to, '' for none.
	 */
	public function __construct( string $to, string $subject, string $heading, array $intro, string $replyTo ) {
		$this->to      = $to;
		$this->subject = $subject;
		$this->heading = $heading;
		$this->intro   = $intro;
		$this->replyTo = $replyTo;
	}
}
