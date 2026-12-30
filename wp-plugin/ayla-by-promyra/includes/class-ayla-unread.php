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
		add_action( 'admin_head', array( __CLASS__, 'style' ) );
	}

	/** Own colours for the counters, so an admin colour scheme or theme cannot leave the number bare. */
	public static function style() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}

		echo '<style id="ayla-unread-style">#adminmenu .awaiting-mod.ayla-unread-count,#adminmenu .awaiting-mod.ayla-unread-top{display:inline-block!important;box-sizing:border-box;min-width:18px;height:18px;margin:1px 0 0 6px;padding:0 6px;border-radius:9px;background:#d63638!important;color:#fff!important;font-size:11px;font-weight:600;line-height:18px;text-align:center;vertical-align:top}#adminmenu .awaiting-mod.ayla-unread-count .ayla-unread-n{color:#fff!important;background:none!important}</style>';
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
