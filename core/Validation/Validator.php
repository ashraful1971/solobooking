<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Validation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * Checks input against rules and stops at the first one that fails.
 *
 * Rules: nullable, required, array, boolean, email, integer, numeric, date (Y-m-d),
 * time_range (HH:MM:SS-HH:MM:SS), slot_start (a time or a time_range), timezone (IANA name),
 * min:n and max:n (value for integer/numeric fields, else length), in:a,b,c,
 * exists:table,column and active:table (unprefixed table names).
 *
 * @since 1.0.0
 */
class Validator {

	/**
	 * Input to check.
	 *
	 * @since 1.0.0
	 * @var array<string,mixed>
	 */
	private array $data;

	/**
	 * Rules per field.
	 *
	 * @since 1.0.0
	 * @var array<string,string[]>
	 */
	private array $rules;

	/**
	 * Translated field names for messages.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	private array $labels;

	/**
	 * The first failure's message, or null while everything passes.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	private ?string $message = null;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed>    $data   Input to check.
	 * @param array<string,string[]> $rules  Rules per field.
	 * @param array<string,string>   $labels Translated field names for messages.
	 */
	public function __construct( array $data, array $rules, array $labels = [] ) {
		$this->data   = $data;
		$this->rules  = $rules;
		$this->labels = $labels;
	}

	/**
	 * Create a validator and run it.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed>    $data   Input to check.
	 * @param array<string,string[]> $rules  Rules per field.
	 * @param array<string,string>   $labels Translated field names for messages.
	 * @return self
	 */
	public static function make( array $data, array $rules, array $labels = [] ): self {
		$validator = new self( $data, $rules, $labels );
		$validator->validate();

		return $validator;
	}

	/**
	 * Tell whether a rule failed.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function failed(): bool {
		return null !== $this->message;
	}

	/**
	 * Get the first failure's translated message.
	 *
	 * @since 1.0.0
	 *
	 * @return string Empty when everything passed.
	 */
	public function message(): string {
		return (string) $this->message;
	}

	/**
	 * Check every field until a rule fails.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	private function validate(): void {
		foreach ( $this->rules as $field => $rules ) {
			$value   = $this->data[ $field ] ?? null;
			$missing = null === $value || '' === $value;

			if ( $missing && in_array( 'nullable', $rules, true ) ) {
				continue;
			}

			if ( null !== $value && is_array( $value ) !== in_array( 'array', $rules, true ) ) {
				/* translators: %s: field name. */
				$this->fail( __( '%s is not valid.', 'solo-booking' ), $field );
				return;
			}

			foreach ( $rules as $rule ) {
				$this->check( $field, $value, $rule );

				if ( $this->failed() ) {
					return;
				}
			}
		}
	}

	/**
	 * Check one field against one rule.
	 *
	 * @since 1.0.0
	 *
	 * @param string $field Field name.
	 * @param mixed  $value Field value; a scalar unless the field has the `array` rule.
	 * @param string $rule  Rule with optional parameters, e.g. `max:100`.
	 * @return void
	 */
	private function check( string $field, $value, string $rule ): void {
		[ $name, $parameter ] = array_pad( explode( ':', $rule, 2 ), 2, '' );

		if ( 'required' === $name ) {
			if ( empty( $value ) ) {
				/* translators: %s: field name. */
				$this->fail( __( '%s is required.', 'solo-booking' ), $field );
			}
			return;
		}

		if ( null === $value ) {
			return;
		}

		switch ( $name ) {
			case 'boolean':
				if ( null === filter_var( $value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE ) ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s must be true or false.', 'solo-booking' ), $field );
				}
				break;
			case 'email':
				if ( ! filter_var( $value, FILTER_VALIDATE_EMAIL ) || sanitize_email( $value ) !== $value ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s must be a valid email address.', 'solo-booking' ), $field );
				}
				break;
			case 'integer':
				if ( false === filter_var( $value, FILTER_VALIDATE_INT ) ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s must be an integer.', 'solo-booking' ), $field );
				}
				break;
			case 'numeric':
				if ( ! is_numeric( $value ) ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s must be a number.', 'solo-booking' ), $field );
				}
				break;
			case 'date':
				$this->checkDate( $field, (string) $value );
				break;
			case 'time_range':
				$this->checkTimeRange( $field, (string) $value );
				break;
			case 'slot_start':
				if ( ! preg_match( '/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', (string) $value ) ) {
					$this->checkTimeRange( $field, (string) $value );
				}
				break;
			case 'timezone':
				if ( ! in_array( $value, timezone_identifiers_list(), true ) ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s must be a valid IANA timezone.', 'solo-booking' ), $field );
				}
				break;
			case 'min':
				if ( $this->measure( $field, $value ) < (int) $parameter ) {
					/* translators: 1: field name, 2: minimum value. */
					$this->fail( __( '%1$s must be at least %2$s.', 'solo-booking' ), $field, $parameter );
				}
				break;
			case 'max':
				if ( $this->measure( $field, $value ) > (int) $parameter ) {
					/* translators: 1: field name, 2: maximum value. */
					$this->fail( __( '%1$s must not exceed %2$s.', 'solo-booking' ), $field, $parameter );
				}
				break;
			case 'in':
				if ( ! in_array( (string) $value, explode( ',', $parameter ), true ) ) {
					/* translators: 1: field name, 2: allowed values. */
					$this->fail( __( '%1$s must be one of: %2$s.', 'solo-booking' ), $field, str_replace( ',', ', ', $parameter ) );
				}
				break;
			case 'exists':
				[ $table, $column ] = array_pad( explode( ',', $parameter, 2 ), 2, 'id' );
				if ( ! QueryBuilder::query()->table( $table )->where( $column, $value )->exists() ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s does not exist.', 'solo-booking' ), $field );
				}
				break;
			case 'active':
				if ( ! QueryBuilder::query()->table( $parameter )->where( 'id', $value )->where( 'active', 1 )->exists() ) {
					/* translators: %s: field name. */
					$this->fail( __( '%s is not currently available.', 'solo-booking' ), $field );
				}
				break;
		}
	}

	/**
	 * Check for a Y-m-d date that exists in the calendar.
	 *
	 * @since 1.0.0
	 *
	 * @param string $field Field name.
	 * @param string $value Field value.
	 * @return void
	 */
	private function checkDate( string $field, string $value ): void {
		if ( ! preg_match( '/^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/', $value, $parts ) ) {
			/* translators: %s: field name. */
			$this->fail( __( '%s must be a valid date in YYYY-MM-DD format.', 'solo-booking' ), $field );
			return;
		}

		if ( ! checkdate( (int) $parts[2], (int) $parts[3], (int) $parts[1] ) ) {
			/* translators: %s: field name. */
			$this->fail( __( '%s is not a valid calendar date.', 'solo-booking' ), $field );
		}
	}

	/**
	 * Check for a HH:MM:SS-HH:MM:SS range that ends after it starts.
	 *
	 * @since 1.0.0
	 *
	 * @param string $field Field name.
	 * @param string $value Field value.
	 * @return void
	 */
	private function checkTimeRange( string $field, string $value ): void {
		if ( ! preg_match( '/^(\d{2}:\d{2}:\d{2})-(\d{2}:\d{2}:\d{2})$/', $value, $parts ) ) {
			/* translators: %s: field name. */
			$this->fail( __( '%s must be in HH:MM:SS-HH:MM:SS format.', 'solo-booking' ), $field );
			return;
		}

		// A slot ending at midnight reads "23:30:00-00:00:00"; that end is the day's minute 1440.
		$start = WallClock::minutes( $parts[1] );
		$end   = '00:00:00' === $parts[2] ? WallClock::MIDNIGHT : WallClock::minutes( $parts[2] );

		if ( null === $start || null === $end || $start >= $end ) {
			/* translators: %s: field name. */
			$this->fail( __( '%s start time must be before end time.', 'solo-booking' ), $field );
		}
	}

	/**
	 * Get what min and max compare against: the value of an integer or numeric field, else the
	 * length. An all-digit phone number is still text, so the rules decide, not the value.
	 *
	 * @since 1.0.0
	 *
	 * @param string $field Field name.
	 * @param mixed  $value Field value.
	 * @return float|int
	 */
	private function measure( string $field, $value ) {
		if ( array_intersect( [ 'integer', 'numeric' ], $this->rules[ $field ] ) ) {
			return (float) $value;
		}

		return mb_strlen( (string) $value );
	}

	/**
	 * Record the failure.
	 *
	 * @since 1.0.0
	 *
	 * @param string $template  Translated message with a placeholder for the field name.
	 * @param string $field     Field name.
	 * @param string $parameter Value for the message's second placeholder.
	 * @return void
	 */
	private function fail( string $template, string $field, string $parameter = '' ): void {
		$label = $this->labels[ $field ] ?? ucfirst( str_replace( '_', ' ', $field ) );

		$this->message = sprintf( $template, $label, $parameter );
	}
}
