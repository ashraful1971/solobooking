<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Http\Controllers\ScheduleExceptionController;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use function Techimium\SoloBooking\app;

class ScheduleExceptionTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	private function store( array $body ) {
		return app( ScheduleExceptionController::class )->store( $this->request( $body ) );
	}

	public function test_a_date_without_times_blocks_the_whole_local_day(): void {
		$date = $this->futureDate();

		$this->store(
			array(
				'type' => 'block',
				'date' => $date,
			)
		);

		$row = ScheduleException::query()->first();
		$this->assertSame( "$date 00:00:00", $row->start_utc );
		$this->assertSame( gmdate( 'Y-m-d', strtotime( "$date +1 day" ) ) . ' 00:00:00', $row->end_utc );
		$this->assertSame( 'manual', $row->source );
	}

	public function test_times_resolve_to_a_utc_interval_and_are_listed_back_in_local_time(): void {
		$date = $this->futureDate();
		$this->store(
			array(
				'type'       => 'open',
				'date'       => $date,
				'start_time' => '10:00:00',
				'end_time'   => '12:30:00',
				'title'      => 'Saturday clinic',
			)
		);

		$listed = app( ScheduleExceptionController::class )->index( $this->request() )->get_data()['data'][0];

		$this->assertSame( 'open', $listed['type'] );
		$this->assertSame( array( '10:00', '12:30', false ), array( $listed['start'], $listed['end'], $listed['all_day'] ) );
		$this->assertSame( 'Saturday clinic', $listed['title'] );
		$this->assertIsInt( $listed['id'] );
	}

	public function test_an_end_before_the_start_is_rejected(): void {
		$this->expectException( ValidationException::class );
		$this->store(
			array(
				'type'       => 'block',
				'date'       => $this->futureDate(),
				'start_time' => '12:00:00',
				'end_time'   => '10:00:00',
			)
		);
	}

	public function test_delete_removes_the_exception_and_a_missing_one_is_a_404(): void {
		$this->store(
			array(
				'type' => 'block',
				'date' => $this->futureDate(),
			)
		);
		$id = ScheduleException::query()->first()->id;

		app( ScheduleExceptionController::class )->destroy( $this->request( array(), array( 'id' => $id ) ) );
		$this->assertSame( 0, ScheduleException::query()->count() );

		$this->expectException( ModelNotFoundException::class );
		app( ScheduleExceptionController::class )->destroy( $this->request( array(), array( 'id' => $id ) ) );
	}
}
