<?php
/**
 * Test-only must-use plugin (copied into wp-content/mu-plugins by admin-qa.spec.ts, removed after).
 * The option `solo_qa_locale` switches it:
 *  - `pseudo`: every solo-booking string (PHP gettext and script translations generated from the
 *    POT) is about 40% longer, with German-like characters; placeholders and tags are kept.
 *  - `rtl`: the site runs right to left.
 * It checks layout under long text; it is not a translation.
 */

defined( 'ABSPATH' ) || exit;

function solo_qa_locale_mode(): string {
	return (string) get_option( 'solo_qa_locale', '' );
}

/** "Settings" → "Śëttïñgś ÄÖÜß": accents on letters outside placeholders and tags, then padding. */
function solo_qa_pseudo( string $text ): string {
	if ( '' === $text ) {
		return $text;
	}
	$map   = array(
		'a' => 'ä',
		'e' => 'ë',
		'i' => 'ï',
		'o' => 'ö',
		'u' => 'ü',
		'n' => 'ñ',
		's' => 'ś',
		'A' => 'Ä',
		'E' => 'Ë',
		'O' => 'Ö',
		'U' => 'Ü',
	);
	$parts = preg_split( '/(%(?:\d+\$)?[sdf%]|<[^>]*>|\{[^}]*\}|&[a-z]+;)/', $text, -1, PREG_SPLIT_DELIM_CAPTURE );
	$out   = '';
	foreach ( $parts as $index => $part ) {
		$out .= 1 === $index % 2 ? $part : strtr( $part, $map );
	}
	$letters = (int) ceil( mb_strlen( wp_strip_all_tags( $text ) ) * 0.4 );
	$pad     = mb_substr( str_repeat( 'ßüöä', 50 ), 0, max( 1, $letters ) );

	return $out . ' ' . $pad;
}

add_action(
	'init',
	static function () {
		if ( 'rtl' === solo_qa_locale_mode() ) {
			$GLOBALS['wp_locale']->text_direction = 'rtl';
		}
	}
);

foreach ( array( 'gettext', 'gettext_with_context' ) as $solo_qa_hook ) {
	add_filter(
		$solo_qa_hook,
		static function ( $translation, $text, $context, $domain = null ) {
			$domain = null === $domain ? $context : $domain;
			return 'solo-booking' === $domain && 'pseudo' === solo_qa_locale_mode() ? solo_qa_pseudo( (string) $translation ) : $translation;
		},
		10,
		4
	);
}

foreach ( array( 'ngettext', 'ngettext_with_context' ) as $solo_qa_hook ) {
	add_filter(
		$solo_qa_hook,
		static function ( $translation, $single, $plural, $number, $context, $domain = null ) {
			$domain = null === $domain ? $context : $domain;
			return 'solo-booking' === $domain && 'pseudo' === solo_qa_locale_mode() ? solo_qa_pseudo( (string) $translation ) : $translation;
		},
		10,
		6
	);
}

/** Jed data for every POT entry, so the React bundles show pseudo strings too. */
add_filter(
	'pre_load_script_translations',
	static function ( $translations, $file, $handle, $domain ) {
		if ( 'solo-booking' !== $domain || 'pseudo' !== solo_qa_locale_mode() ) {
			return $translations;
		}
		$pot      = (string) file_get_contents( WP_PLUGIN_DIR . '/solo-booking/languages/solo-booking.pot' );
		$messages = array(
			'' => array(
				'domain'       => 'messages',
				'lang'         => 'de',
				'plural-forms' => 'nplurals=2; plural=(n != 1);',
			),
		);
		$unquote  = static function ( string $block ): string {
			preg_match_all( '/"((?:[^"\\\\]|\\\\.)*)"/', $block, $m );
			return stripcslashes( implode( '', $m[1] ) );
		};
		foreach ( preg_split( '/\n\s*\n/', $pot ) as $entry ) {
			if ( ! preg_match( '/^msgid ((?:"(?:[^"\\\\]|\\\\.)*"\s*)+)/m', $entry, $id ) ) {
				continue;
			}
			$msgid = $unquote( $id[1] );
			if ( '' === $msgid ) {
				continue;
			}
			$key = preg_match( '/^msgctxt ((?:"(?:[^"\\\\]|\\\\.)*"\s*)+)/m', $entry, $ctx ) ? $unquote( $ctx[1] ) . "\u{0004}" . $msgid : $msgid;
			if ( preg_match( '/^msgid_plural ((?:"(?:[^"\\\\]|\\\\.)*"\s*)+)/m', $entry, $plural ) ) {
				$messages[ $key ] = array( solo_qa_pseudo( $msgid ), solo_qa_pseudo( $unquote( $plural[1] ) ) );
			} else {
				$messages[ $key ] = array( solo_qa_pseudo( $msgid ) );
			}
		}

		return wp_json_encode(
			array(
				'domain'      => 'messages',
				'locale_data' => array( 'messages' => $messages ),
			)
		);
	},
	10,
	4
);
