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
			if ( null !== $value ) {
				$values[] = $value;
			}
		}

		return $this->write( 'UPDATE ' . $this->table . ' SET ' . implode( ', ', $assignments ), $values );
	}

	/**
	 * @return int|false Rows deleted.
	 * @throws Exception
	 */
	public function delete() {
		$this->assertScoped( 'delete' );

		return $this->write( 'DELETE FROM ' . $this->table );
	}

	/** An update/delete with no condition would hit every row. */
	protected function assertScoped( string $action ): void {
		if ( empty( $this->wheres ) && empty( $this->orWheres ) && empty( $this->betweens ) ) {
			/* translators: %s = "update" or "delete" */
			throw new Exception( esc_html( sprintf( __( 'Refusing to %s without a WHERE condition.', 'solo-booking' ), $action ) ) );
		}
	}

	/** @return int|false */
	private function write( string $head, array $values = [] ) {
		$sql      = $this->compile( $head );
		$bindings = array_merge( $values, $this->bindings );

		$result = $this->db->query( empty( $bindings ) ? $sql : $this->db->prepare( $sql, $bindings ) );

		$this->checkError();
		$this->written();

		return $result;
	}

	private function writable( array $data, bool $creating = false ): array {
		return $this->model ? $this->model::forStorage( $data, $creating ) : $data;
	}

	private function written(): void {
		if ( $this->model ) {
			$this->model::written();
		}
	}
}
