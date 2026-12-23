<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\WordPress;

defined( 'ABSPATH' ) || exit;

/** Sends HTML email in the site's name. */
class Mailer {

	/**
	 * Send an email. The From address and name are overridden for this send only, so the plugin
	 * never changes the sender of the site's other email.
	 *
	 * @param string[] $attachments Paths of files to attach.
	 */
	public function send( string $to, string $subject, string $body, string $replyTo = '', array $attachments = [] ): void {
		$headers = [ 'Content-Type: text/html; charset=UTF-8' ];
		if ( '' !== $replyTo ) {
			$headers[] = "Reply-To: {$replyTo}";
		}

		$fromAddress = static fn () => get_option( 'admin_email' );
		$fromName    = static fn () => get_bloginfo( 'name' );

		add_filter( 'wp_mail_from', $fromAddress );
		add_filter( 'wp_mail_from_name', $fromName );

		wp_mail( $to, $subject, $body, $headers, $attachments );

		remove_filter( 'wp_mail_from', $fromAddress );
		remove_filter( 'wp_mail_from_name', $fromName );
	}
}
