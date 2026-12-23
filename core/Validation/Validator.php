<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Validation;

use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Support\WallClock;

defined( 'ABSPATH' ) || exit;

class Validator {

	private bool $isValid = true;
	private string $error = '';
	private array $data;
	private array $options;
	private array $labels;

	public function __construct( array $data, array $options, array $labels = array() ) {
		$this->data    = $data;
		$this->options = $options;
		$this->labels  = $labels;
	}

	/** @param array<string,string> $labels Human field names for messages, keyed by field. */
	public static function make( array $data, array $options, array $labels = array() ): self {
		$instance = new self( $data, $options, $labels );
		$instance->preprocessData();
		$instance->validate();

		return $instance;
	}

	public function failed(): bool {
		return ! $this->isValid;
	}

	public function getMessage(): string {
		return $this->error;
	}

	public function validatedData(): array {
		$validated = array_intersect_key( $this->data, $this->options );

		foreach ( $validated as $key => $value ) {
			if ( ! is_string( $value ) ) {
				continue;
			}

			$validated[ $key ] = in_array( 'email', $this->options[ $key ], true )
				? sanitize_email( $value )
				: sanitize_text_field( $value );
		}

		return $validated;
	}

	// ── Core ────────────────────────────────────────────────────────────────

	private function validate(): bool {
		foreach ( $this->options as $key => $rules ) {
			// If the field is nullable and absent/empty, skip all its rules
			$nullable = in_array( 'nullable', $rules, true );
			$missing  = ! isset( $this->data[ $key ] )
				|| $this->data[ $key ] === ''
				|| $this->data[ $key ] === null;

			if ( $nullable && $missing ) {
				continue;
			}

			foreach ( $rules as $rule ) {
				if ( $rule === 'nullable' ) {
					continue;
				}

				$this->checkValidationRule( $key, $rule );

				if ( $this->failed() ) {
					return false;
				}
			}
		}

		return true;
	}

	private function checkValidationRule( string $key, string $rule ): void {
		// Split parametric rules like "min:5" or "in:a,b,c"
		[$name, $param] = array_pad( explode( ':', $rule, 2 ), 2, null );

		switch ( $name ) {
			case 'required':
				$this->isRequired( $key );
				break;
			case 'email':
				$this->isEmail( $key );
				break;
			case 'integer':
				$this->isInteger( $key );
				break;
			case 'numeric':
				$this->isNumeric( $key );
				break;
			case 'date':
				$this->isDate( $key );
				break;
			case 'time_range':
				$this->isTimeRange( $key );
				break;
			case 'slot_start':
				$this->isSlotStart( $key );
				break;
			case 'timezone':
				$this->isTimezone( $key );
				break;
			case 'min':
				$this->hasMin( $key, (int) $param );
				break;
			case 'max':
				$this->hasMax( $key, (int) $param );
				break;
			case 'in':
				$this->isIn( $key, explode( ',', $param ?? '' ) );
				break;
			case 'exists':
				[$table, $column] = array_pad( explode( ',', $param ?? '', 2 ), 2, 'id' );
				$this->existsInTable( $key, $table, $column );
				break;
			case 'active':
				$this->isActiveInTable( $key, $param ?? '' );
				break;
		}
	}

	private function preprocessData(): void {
		foreach ( $this->data as $key => $value ) {
			if ( is_string( $value ) ) {
				$this->data[ $key ] = trim( $value );
			}
		}
	}

	// ── Rules ────────────────────────────────────────────────────────────────

	private function isRequired( string $key ): void {
		if ( empty( $this->data[ $key ] ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s is required.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function isEmail( string $key ): void {
		if ( ! filter_var( $this->data[ $key ] ?? '', FILTER_VALIDATE_EMAIL ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s must be a valid email address.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function isInteger( string $key ): void {
		if ( isset( $this->data[ $key ] ) && filter_var( $this->data[ $key ], FILTER_VALIDATE_INT ) === false ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s must be an integer.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function isNumeric( string $key ): void {
		if ( isset( $this->data[ $key ] ) && ! is_numeric( $this->data[ $key ] ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s must be a number.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function isDate( string $key ): void {
		$value = $this->data[ $key ] ?? '';
		if ( ! preg_match( '/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/', $value ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s must be a valid date in YYYY-MM-DD format.', 'solo-booking' ),
					$this->label( $key )
				)
			);
			return;
		}
		if ( ! checkdate( (int) substr( $value, 5, 2 ), (int) substr( $value, 8, 2 ), (int) substr( $value, 0, 4 ) ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s is not a valid calendar date.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function isTimeRange( string $key ): void {
		$value = $this->data[ $key ] ?? '';
		if ( ! preg_match( '/^\d{2}:\d{2}:\d{2}-\d{2}:\d{2}:\d{2}$/', $value ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s must be in HH:MM:SS-HH:MM:SS format.', 'solo-booking' ),
					$this->label( $key )
				)
			);
			return;
		}
		[ $start, $end ] = explode( '-', $value, 2 );
		// A slot ending at midnight reads "23:30:00-00:00:00"; that end is the day's minute 1440.
		$from = WallClock::minutes( $start );
		$to   = '00:00:00' === $end ? WallClock::MIDNIGHT : WallClock::minutes( $end );
		if ( null === $from || null === $to || $from >= $to ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s start time must be before end time.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	/** A slot's start: "HH:MM", "HH:MM:SS", or a "HH:MM:SS-HH:MM:SS" range. */
	private function isSlotStart( string $key ): void {
		$value = $this->data[ $key ] ?? '';
		if ( preg_match( '/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $value ) ) {
			return;
		}

		$this->isTimeRange( $key );
	}

	private function isTimezone( string $key ): void {
		$value = $this->data[ $key ] ?? '';
		if ( $value !== '' && ! in_array( $value, timezone_identifiers_list(), true ) ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s must be a valid IANA timezone.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function hasMin( string $key, int $min ): void {
		$value = $this->data[ $key ] ?? null;
		if ( $value === null ) {
			return;
		}
		if ( $this->measure( $key, $value ) < $min ) {
			$this->fail(
				sprintf(
					/* translators: 1: field name, 2: minimum value. */
					__( '%1$s must be at least %2$s.', 'solo-booking' ),
					$this->label( $key ),
					$min
				)
			);
		}
	}

	private function hasMax( string $key, int $max ): void {
		$value = $this->data[ $key ] ?? null;
		if ( $value === null ) {
			return;
		}
		if ( $this->measure( $key, $value ) > $max ) {
			$this->fail(
				sprintf(
					/* translators: 1: field name, 2: maximum value. */
					__( '%1$s must not exceed %2$s.', 'solo-booking' ),
					$this->label( $key ),
					$max
				)
			);
		}
	}

	/**
	 * What min:/max: compare against: the numeric value for fields declared
	 * `integer`/`numeric`, otherwise the string length. Keyed off the field's
	 * declared rules, not the value's shape — an all-digit phone number is
	 * still a string whose max: is a length limit.
	 *
	 * @param mixed $value
	 * @return float|int
	 */
	private function measure( string $key, $value ) {
		$rules     = $this->options[ $key ] ?? array();
		$isNumeric = in_array( 'integer', $rules, true ) || in_array( 'numeric', $rules, true );

		return $isNumeric ? (float) $value : mb_strlen( (string) $value );
	}

	private function isIn( string $key, array $allowed ): void {
		if ( isset( $this->data[ $key ] ) && ! in_array( (string) $this->data[ $key ], $allowed, true ) ) {
			$this->fail(
				sprintf(
					/* translators: 1: field name, 2: allowed values. */
					__( '%1$s must be one of: %2$s.', 'solo-booking' ),
					$this->label( $key ),
					implode( ', ', $allowed )
				)
			);
		}
	}

	/**
	 * "exists:table,column" — the field's value must match a row in $table's $column.
	 * $table is the unprefixed table name (e.g. "sb_booking_types"), always supplied by
	 * the rule definition in code, never by request input.
	 */
	private function existsInTable( string $key, string $table, string $column ): void {
		$value = $this->data[ $key ] ?? null;
		if ( $value === null ) {
			return;
		}

		if ( ! QueryBuilder::query()->table( $table )->where( $column, $value )->exists() ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s does not exist.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	/**
	 * "active:table" — the field's value must reference a row in $table (unprefixed name)
	 * whose `active` column is truthy. Assumes $table has an `active` tinyint(1) column.
	 */
	private function isActiveInTable( string $key, string $table ): void {
		$value = $this->data[ $key ] ?? null;
		if ( $value === null ) {
			return;
		}

		if ( ! QueryBuilder::query()->table( $table )->where( 'id', $value )->where( 'active', 1 )->exists() ) {
			$this->fail(
				sprintf(
					/* translators: %s: field name. */
					__( '%s is not currently available.', 'solo-booking' ),
					$this->label( $key )
				)
			);
		}
	}

	private function label( string $key ): string {
		return $this->labels[ $key ] ?? ucfirst( str_replace( '_', ' ', $key ) );
	}

	private function fail( string $message ): void {
		$this->isValid = false;
		$this->error   = $message;
	}
}
