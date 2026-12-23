<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Client;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\Core\Support\Csv;

class ClientExport {

	private const CHUNK = 500;

	private ClientService $clients;

	public function __construct( ClientService $clients ) {
		$this->clients = $clients;
	}

	/**
	 * Every client the directory matches, in its order.
	 *
	 * @param array{search:string, filter:string, sort:string, direction:string} $params
	 * @return array{filename: string, csv: string, count: int}
	 */
	public function csv( array $params ): array {
		$rows = array();

		// One pass over the grouped query (OFFSET paging re-groups the table per chunk), then
		// the newest records' contact details in batches.
		$groups = $this->clients->directory( $params, gmdate( 'Y-m-d H:i:s' ) )->get();

		foreach ( array_chunk( $groups, self::CHUNK ) as $batch ) {
			foreach ( $this->clients->rows( $batch ) as $client ) {
				$rows[] = array(
					$client['name'],
					$client['email'],
					$client['phone'],
					$client['bookings_count'],
					$this->date( $client['last_booking'] ),
					$this->date( $client['next_booking'] ),
					Money::toDecimal( $client['total_paid'] ),
				);
			}
		}

		return array(
			'filename' => 'solo-booking-clients-' . gmdate( 'Y-m-d' ) . '.csv',
			'csv'      => Csv::build( $this->header(), $rows ),
			'count'    => count( $rows ),
		);
	}

	private function date( ?string $local ): string {
		return null === $local ? '' : substr( $local, 0, 16 );
	}

	/** @return string[] */
	private function header(): array {
		return array(
			__( 'Client', 'solo-booking' ),
			__( 'Email', 'solo-booking' ),
			__( 'Phone', 'solo-booking' ),
			__( 'Bookings', 'solo-booking' ),
			__( 'Last booking', 'solo-booking' ),
			__( 'Next booking', 'solo-booking' ),
			/* translators: %s: currency code, e.g. USD */
			sprintf( __( 'Total paid (%s)', 'solo-booking' ), BusinessProfile::currency() ),
		);
	}
}
