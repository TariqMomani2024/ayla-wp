<?php
/**
 * How the Ayla launcher looks and where it sits on the site: which channels it offers, its style, its corner and its
 * distance from the edges. This is presentation only; the conversations and everything else live in the Ayla service.
 */
defined( 'ABSPATH' ) || exit;

class Ayla_Widget {

	const OPTION = 'ayla_widget';

	/** What the visitor can choose from: the chat window, WhatsApp, or both. */
	const MODES = array( 'both', 'chat', 'whatsapp' );

	/** bubble: one round button. card: a small container with two buttons. pair: two buttons side by side. stack: two round icons one above the other. dial: a round button that opens the two choices. */
	const STYLES = array( 'bubble', 'card', 'pair', 'stack', 'dial' );

	/** Corners: br bottom right, bl bottom left, tr top right, tl top left. */
	const POSITIONS = array( 'br', 'bl', 'tr', 'tl' );

	const MAX_OFFSET = 600;

	public static function defaults() {
		return array(
			'mode'     => 'both',
			'style'    => 'bubble',
			'position' => 'br',
			// Blank means automatic spacing (which also adapts to small screens).
			'offset_x' => '',
			'offset_y' => '',
		);
	}

	public static function get() {
		$stored = get_option( self::OPTION, array() );

		return self::sanitize( is_array( $stored ) ? $stored : array() );
	}

	public static function sanitize( $input ) {
		$input    = (array) $input;
		$defaults = self::defaults();

		$mode     = isset( $input['mode'] ) ? sanitize_key( (string) $input['mode'] ) : $defaults['mode'];
		$style    = isset( $input['style'] ) ? sanitize_key( (string) $input['style'] ) : $defaults['style'];
		$position = isset( $input['position'] ) ? sanitize_key( (string) $input['position'] ) : $defaults['position'];

		return array(
			'mode'     => in_array( $mode, self::MODES, true ) ? $mode : $defaults['mode'],
			'style'    => in_array( $style, self::STYLES, true ) ? $style : $defaults['style'],
			'position' => in_array( $position, self::POSITIONS, true ) ? $position : $defaults['position'],
			'offset_x' => self::offset( isset( $input['offset_x'] ) ? $input['offset_x'] : '' ),
			'offset_y' => self::offset( isset( $input['offset_y'] ) ? $input['offset_y'] : '' ),
		);
	}

	public static function save( $input ) {
		update_option( self::OPTION, self::sanitize( wp_unslash( (array) $input ) ), false );
	}

	/** What the front-end script needs. */
	public static function for_js() {
		$w = self::get();

		return array(
			'mode'     => $w['mode'],
			'style'    => $w['style'],
			'position' => $w['position'],
			'offsetX'  => '' === $w['offset_x'] ? null : (int) $w['offset_x'],
			'offsetY'  => '' === $w['offset_y'] ? null : (int) $w['offset_y'],
		);
	}

	/** A whole number of pixels between 0 and MAX_OFFSET, or an empty string for "automatic". */
	private static function offset( $value ) {
		$value = is_scalar( $value ) ? trim( (string) $value ) : '';
		if ( '' === $value || ! is_numeric( $value ) ) {
			return '';
		}

		return (string) max( 0, min( self::MAX_OFFSET, (int) round( (float) $value ) ) );
	}
}
