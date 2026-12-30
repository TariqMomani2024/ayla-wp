<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The number of new conversations nobody on the team has opened yet, as a red counter next to "Conversations" in the Ayla
 * menu. It is shared by everyone who manages the site: when one person opens a conversation, it is read for all.
 */
class Ayla_Unread {

	const CACHE = 'ayla_unread';

	public static function register() {
		add_action( 'admin_menu', array( __CLASS__, 'badge' ), 999 );
	}

	public static function count() {
		if ( ! current_user_can( 'manage_options' ) || ! Ayla_Settings::is_configured() ) {
			return 0;
		}

		$cached = get_transient( self::CACHE );
		if ( false !== $cached ) {
			return (int) $cached;
		}

		// This runs on every admin page: a short timeout, and a failure is remembered briefly so a slow service cannot slow the site.
		$res   = Ayla_Client::site( 'GET', '/unread', array(), null, 4 );
		$count = $res['ok'] && is_array( $res['data'] ) && isset( $res['data']['unread'] ) ? max( 0, (int) $res['data']['unread'] ) : 0;
		set_transient( self::CACHE, $count, $res['ok'] ? 60 : 300 );

		return $count;
	}

	/** The count the service just reported (after a conversation was opened), so the next page shows it at once. */
	public static function remember( $count ) {
		set_transient( self::CACHE, max( 0, (int) $count ), 60 );
	}

	public static function badge() {
		global $submenu;

		$count = self::count();
		$slug  = Ayla_Admin::SLUG;
		if ( $count < 1 || empty( $submenu[ $slug ] ) || ! is_array( $submenu[ $slug ] ) ) {
			return;
		}

		foreach ( $submenu[ $slug ] as $i => $item ) {
			if ( isset( $item[2] ) && $slug . '-conversations' === $item[2] ) {
				$submenu[ $slug ][ $i ][0] .= ' <span class="awaiting-mod ayla-unread-count"><span class="ayla-unread-n">' . (int) $count . '</span></span>'; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
			}
		}
	}
}
