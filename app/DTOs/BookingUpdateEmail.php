<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/** An email about a change to a booking, rendered with the `booking_update` view. */
final class BookingUpdateEmail {

	/** Recipient. */
	public string $to;

	/** Subject. */
	public string $subject;

	/** Title above the text. */
	public string $heading;

	/**
	 * Paragraphs above the booking's details.
	 *
	 * @var string[]
	 */
	public array $intro;

	/** Address replies go to. */
	public string $replyTo;

	/** Paragraph below the details. */
	public string $outro = '';

	/**
	 * Details shown below the service and time: label => value.
	 *
	 * @var array<string,string>
	 */
	public array $rows = [];

	/** Link shown below the details, null for none. */
	public ?string $linkUrl = null;

	/** Text in front of the link, null for the "manage or cancel" text. */
	public ?string $linkLabel = null;

	/**
	 * Paths of files to attach.
	 *
	 * @var string[]
	 */
	public array $attachments = [];

	/**
	 * Constructor. The optional parts are set as properties.
	 *
	 * @param string[] $intro Paragraphs above the booking's details.
	 */
	public function __construct( string $to, string $subject, string $heading, array $intro, string $replyTo ) {
		$this->to      = $to;
		$this->subject = $subject;
		$this->heading = $heading;
		$this->intro   = $intro;
		$this->replyTo = $replyTo;
	}
}
