<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Concerns;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Inserts, updates and deletes rows.
 *
 * @since 1.0.0
 */
trait WritesRows {

	/**
	 * Insert a row.
	 *
	 * @since 1.0.0
	 *
	 * @param array $data Values by column.
	 * @return int|false The new row's id.
	 * @throws Exception
	 */
	public function create( array $data ) {
		$data    = $this->writable( $data, true );
		$formats = array_map( [ $this, 'placeholderFor' ], array_values( $data ) );

		$id = $this->db->insert( $this->table, $data, $formats ) ? $this->db->insert_id : false;

		$this->checkError();
		$this->written();

		return $id;
	}

	/**
	 * Change every matching row.
	 *
	 * @since 1.0.0
	 *
	 * @param array $data Values by column.
	 * @return int|false Rows affected.
	 * @throws Exception
	 */
	public function update( array $data ) {
		$this->assertScoped( 'update' );

		$data = $this->writable( $data );
		if ( empty( $data ) ) {
			return 0;
		}

		$assignments = [];
		$values      = [];
		foreach ( $data as $column => $value ) {
			$this->assertIdentifier( (string) $column );
			$assignments[] = '`' . $column . '` = ' . $this->placeholderFor( $value );
			if ( $value !== null ) {
				$values[] = $value;
			}
		}

		return $this->write( 'UPDATE ' . $this->table . ' SET ' . implode( ', ', $assignments ), $values );
	}

	/**
	 * Delete every matching row.
	 *
	 * @since 1.0.0
	 *
	 * @return int|false Rows deleted.
	 * @throws Exception
	 */
	public function delete() {
		$this->assertScoped( 'delete' );

		return $this->write( 'DELETE FROM ' . $this->table );
	}

	/**
	 * An update/delete with no condition would hit every row.
	 *
	 * @since 1.0.0
	 *
	 * @param string $action What is being done, for the message.
	 * @return void
	 */
	protected function assertScoped( string $action ): void {
		if ( empty( $this->wheres ) && empty( $this->orWheres ) && empty( $this->betweens ) ) {
			/* translators: %s = "update" or "delete" */
			throw new Exception( esc_html( sprintf( __( 'Refusing to %s without a WHERE condition.', 'solo-booking' ), $action ) ) );
		}
	}

	/**
	 * Run an UPDATE or DELETE.
	 *
	 * @since 1.0.0
	 *
	 * @param string $head   Statement up to its conditions.
	 * @param array  $values Values for placeholders in the head.
	 * @return int|false
	 */
	private function write( string $head, array $values = [] ) {
		$sql      = $this->compile( $head );
		$bindings = array_merge( $values, $this->bindings );

		$result = $this->db->query( empty( $bindings ) ? $sql : $this->db->prepare( $sql, $bindings ) );

		$this->checkError();
		$this->written();

		return $result;
	}

	/**
	 * Keep the columns the model allows.
	 *
	 * @since 1.0.0
	 *
	 * @param array $data     Values by column.
	 * @param bool  $creating Whether a new row is written.
	 * @return array
	 */
	private function writable( array $data, bool $creating = false ): array {
		return $this->model ? $this->model::forStorage( $data, $creating ) : $data;
	}

	/**
	 * Tell the model its table changed.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	private function written(): void {
		if ( $this->model ) {
			$this->model::written();
		}
	}
}
