<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\QuestionType;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * Checks a service's questions and turns a client's answers into the snapshot a booking keeps.
 *
 * @since 1.0.0
 */
final class Questions {

	/**
	 * Clean the questions the owner sent: keep or give each an id, trim text, keep options for dropdowns only.
	 *
	 * @since 1.0.0
	 *
	 * @param array $questions Questions as sent.
	 * @return array<int,array{id:string,type:string,label:string,required:bool,options:string[]}>
	 * @throws ValidationException When a question has no label, an unknown type or a dropdown has no options.
	 */
	public static function normalise( array $questions ): array {
		$clean  = [];
		$ids    = [];
		$errors = [];

		foreach ( array_values( $questions ) as $index => $question ) {
			$question = is_array( $question ) ? $question : [];
			$type     = (string) ( $question['type'] ?? '' );
			$label    = trim( (string) ( $question['label'] ?? '' ) );
			$options  = $type === QuestionType::SELECT ? self::options( $question['options'] ?? [] ) : [];
			$id       = (string) ( $question['id'] ?? '' );

			if ( ! preg_match( '/^[a-z0-9]{6,12}$/', $id ) || isset( $ids[ $id ] ) ) {
				$id = self::newId( $ids );
			}
			$ids[ $id ] = true;

			if ( ! in_array( $type, QuestionType::ALL, true ) ) {
				$errors[ "questions.$index" ] = __( 'Choose a question type.', 'solo-booking' );
			} elseif ( $label === '' ) {
				$errors[ "questions.$index" ] = __( 'Enter the question.', 'solo-booking' );
			} elseif ( $type === QuestionType::SELECT && $options === [] ) {
				$errors[ "questions.$index" ] = __( 'Add at least one option.', 'solo-booking' );
			}

			$clean[] = [
				'id'       => $id,
				'type'     => $type,
				'label'    => $label,
				'required' => filter_var( $question['required'] ?? false, FILTER_VALIDATE_BOOLEAN ),
				'options'  => $options,
			];
		}

		self::throwIf( $errors );

		return $clean;
	}

	/**
	 * Check the answers against the service's questions and build the booking's snapshot, in question order.
	 * Answers to questions the service no longer asks are kept from $previous, so an edit never loses them.
	 *
	 * @since 1.0.0
	 *
	 * @param array $questions The service's questions.
	 * @param array $input     Answers sent, keyed by question id.
	 * @param array $previous  The booking's stored answers, when editing.
	 * @return array<int,array{id:string,type:string,label:string,value:string}>
	 * @throws ValidationException When a required answer is missing or an answer is not allowed.
	 */
	public static function answer( array $questions, array $input, array $previous = [] ): array {
		$answers = [];
		$asked   = [];
		$errors  = [];

		foreach ( $questions as $question ) {
			$id           = (string) $question['id'];
			$type         = (string) $question['type'];
			$asked[ $id ] = true;
			$value        = self::value( $type, $input[ $id ] ?? '' );
			$key          = "answers.$id";

			if ( $value === '' ) {
				if ( ! empty( $question['required'] ) ) {
					$errors[ $key ] = __( 'This field is required.', 'solo-booking' );
				}
				continue;
			}

			if ( $type === QuestionType::SELECT && ! in_array( $value, (array) $question['options'], true ) ) {
				$errors[ $key ] = __( 'Choose one of the options.', 'solo-booking' );
			} elseif ( mb_strlen( $value ) > ( QuestionType::MAX_LENGTH[ $type ] ?? 0 ) ) {
				/* translators: %d: maximum number of characters. */
				$errors[ $key ] = sprintf( __( 'Use at most %d characters.', 'solo-booking' ), QuestionType::MAX_LENGTH[ $type ] ?? 0 );
			}

			$answers[] = [
				'id'    => $id,
				'type'  => $type,
				'label' => (string) $question['label'],
				'value' => $value,
			];
		}

		self::throwIf( $errors );

		foreach ( $previous as $answer ) {
			if ( is_array( $answer ) && ! isset( $asked[ (string) ( $answer['id'] ?? '' ) ] ) ) {
				$answers[] = $answer;
			}
		}

		return $answers;
	}

	/**
	 * Sanitize answers as they arrive: keep text answers' line breaks, drop anything that is not an id => scalar.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $answers Answers as sent.
	 * @return mixed The cleaned array, or the value unchanged when it is not one (validation then refuses it).
	 */
	public static function sanitizeAnswers( $answers ) {
		if ( ! is_array( $answers ) ) {
			return $answers;
		}

		$clean = [];

		foreach ( $answers as $id => $value ) {
			if ( is_string( $id ) && preg_match( '/^[a-z0-9]{6,12}$/', $id ) && is_scalar( $value ) ) {
				$clean[ $id ] = is_bool( $value ) ? ( $value ? QuestionType::CHECKED : '' ) : sanitize_textarea_field( (string) $value );
			}
		}

		return $clean;
	}

	/**
	 * Get an answer as the owner reads it.
	 *
	 * @since 1.0.0
	 *
	 * @param array $answer One stored answer.
	 * @return string
	 */
	public static function display( array $answer ): string {
		if ( ( $answer['type'] ?? '' ) === QuestionType::CHECKBOX ) {
			return __( 'Yes', 'solo-booking' );
		}

		return (string) ( $answer['value'] ?? '' );
	}

	/**
	 * Get a booking's answers on one line, `Label: value; Label: value`.
	 *
	 * @since 1.0.0
	 *
	 * @param array|null $answers Stored answers.
	 * @return string
	 */
	public static function summary( ?array $answers ): string {
		return implode(
			'; ',
			array_map(
				static fn ( array $answer ): string => $answer['label'] . ': ' . preg_replace( '/\s*\R\s*/', ' ', self::display( $answer ) ),
				$answers ?? []
			)
		);
	}

	/**
	 * Get an answer as text: trimmed, a checkbox as CHECKED or empty.
	 *
	 * @since 1.0.0
	 *
	 * @param string $type  Question type.
	 * @param mixed  $value Value sent.
	 * @return string
	 */
	private static function value( string $type, $value ): string {
		$value = is_scalar( $value ) ? trim( (string) $value ) : '';

		if ( $type === QuestionType::CHECKBOX ) {
			return in_array( strtolower( $value ), [ QuestionType::CHECKED, '1', 'true', 'on' ], true ) ? QuestionType::CHECKED : '';
		}

		return $value;
	}

	/**
	 * Get a dropdown's options: trimmed, without blanks or repeats.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $options Options as sent.
	 * @return string[]
	 */
	private static function options( $options ): array {
		$options = array_map( static fn ( $option ) => is_scalar( $option ) ? trim( (string) $option ) : '', (array) $options );

		return array_values( array_unique( array_filter( $options, static fn ( string $option ) => $option !== '' ) ) );
	}

	/**
	 * Make an id no other question of the list has.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,bool> $taken Ids in use.
	 * @return string
	 */
	private static function newId( array $taken ): string {
		do {
			$id = bin2hex( random_bytes( 4 ) );
		} while ( isset( $taken[ $id ] ) );

		return $id;
	}

	/**
	 * Throw the errors found, with the first as the message.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,string> $errors Errors by field.
	 * @return void
	 * @throws ValidationException When there is any.
	 */
	private static function throwIf( array $errors ): void {
		if ( $errors !== [] ) {
			// phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- the field map is JSON for the REST client, never HTML.
			throw new ValidationException( esc_html( (string) reset( $errors ) ), $errors );
		}
	}
}
