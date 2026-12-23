<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Database\DB;
use WP_Post;

/**
 * The public page that carries the booking form block or the [solo-booking] shortcode.
 *
 * @since 1.0.0
 */
class BookingPage {

	/**
	 * Name of the booking form block.
	 *
	 * @since 1.0.0
	 */
	public const BLOCK = 'solo-booking/booking-form';

	/**
	 * The recorded page if it is still published, else a published page that already holds the block or shortcode.
	 *
	 * @since 1.0.0
	 *
	 * @return WP_Post|null
	 */
	public function current(): ?WP_Post {
		$page = $this->recorded();

		if ( null !== $page ) {
			return $page;
		}

		$found = get_posts(
			[
				'post_type'   => 'page',
				'post_status' => 'publish',
				's'           => 'solo-booking',
				'numberposts' => 5,
			]
		);

		foreach ( $found as $post ) {
			if ( has_block( self::BLOCK, $post ) || has_shortcode( $post->post_content, 'solo-booking' ) ) {
				$this->record( (int) $post->ID );

				return $post;
			}
		}

		return null;
	}

	/**
	 * Get the page's address, the home page when there is none.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function url(): string {
		$page = $this->recorded();

		return null !== $page ? (string) get_permalink( $page ) : home_url( '/' );
	}

	/**
	 * Remember the page the form is rendered on, unless a published one is already recorded.
	 *
	 * @since 1.0.0
	 *
	 * @param int $postId Id of the page.
	 * @return void
	 */
	public function recordIfMissing( int $postId ): void {
		if ( $postId > 0 && null === $this->recorded() ) {
			$this->record( $postId );
		}
	}

	/**
	 * Get what the admin shows about the page.
	 *
	 * @since 1.0.0
	 *
	 * @param WP_Post|null $page The page, null when there is none.
	 * @return array{id: int, title: string, url: string, edit_url: ?string}|null
	 */
	public function summary( ?WP_Post $page ): ?array {
		if ( null === $page ) {
			return null;
		}

		$edit = current_user_can( 'edit_post', $page->ID ) ? get_edit_post_link( $page->ID, 'raw' ) : null;

		return [
			'id'       => (int) $page->ID,
			'title'    => html_entity_decode( get_the_title( $page ), ENT_QUOTES, 'UTF-8' ),
			'url'      => (string) get_permalink( $page ),
			'edit_url' => $edit ? (string) $edit : null,
		];
	}

	/**
	 * Reuse the booking page or publish one; `created` says which. Serialised so two tabs make one page.
	 *
	 * @since 1.0.0
	 *
	 * @return array{created: bool, id: int, title: string, url: string, edit_url: ?string}
	 */
	public function ensure(): array {
		return DB::withLock(
			'booking_page',
			5,
			function () {
				$page    = $this->current();
				$created = null === $page;

				if ( $created ) {
					$id = wp_insert_post(
						[
							'post_type'    => 'page',
							'post_status'  => 'publish',
							'post_title'   => __( 'Book an appointment', 'solo-booking' ),
							'post_content' => '<!-- wp:' . self::BLOCK . ' /-->',
						],
						true
					);

					if ( is_wp_error( $id ) ) {
						throw new \Exception( esc_html( $id->get_error_message() ), 500 );
					}

					$this->record( (int) $id );
					$page = get_post( (int) $id );
				}

				return [ 'created' => $created ] + $this->summary( $page );
			}
		);
	}

	/**
	 * Get the recorded page if it is still published.
	 *
	 * @since 1.0.0
	 *
	 * @return WP_Post|null
	 */
	private function recorded(): ?WP_Post {
		$id = (int) ( Option::get( OptionName::BOOKING_PAGE ) ?? 0 );

		if ( $id <= 0 ) {
			return null;
		}

		$post = get_post( $id );

		return $post && 'publish' === $post->post_status ? $post : null;
	}

	/**
	 * Remember a page.
	 *
	 * @since 1.0.0
	 *
	 * @param int $postId Id of the page.
	 * @return void
	 */
	private function record( int $postId ): void {
		Option::set( OptionName::BOOKING_PAGE, (string) $postId );
	}
}
