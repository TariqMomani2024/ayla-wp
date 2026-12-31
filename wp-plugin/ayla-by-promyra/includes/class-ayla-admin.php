<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Ayla_Admin {

	const SLUG           = 'ayla-by-promyra';
	const SETTINGS_SLUG  = 'ayla-by-promyra-settings';
	const WIDGET_SLUG    = 'ayla-by-promyra-widget';
	const LEARNING_SLUG  = 'ayla-by-promyra-learning';
	const ACCOUNT_OPTION = 'ayla_account_cache';

	/** route pattern => allowed methods. Anything else is rejected by the proxy. */
	private static function allowed_routes() {
		return array(
			'#^account$#'                        => array( 'GET', 'PUT' ),
			'#^dashboard/stats$#'                => array( 'GET' ),
			'#^leads$#'                          => array( 'GET' ),
			'#^appointments$#'                   => array( 'GET' ),
			'#^appointments/\d+$#'               => array( 'PUT' ),
			'#^appointments/\d+/(confirm|cancel)$#' => array( 'POST' ),
			'#^conversations$#'                  => array( 'GET' ),
			'#^conversations/\d+/messages$#'     => array( 'GET' ),
			'#^conversations/\d+/resume$#'       => array( 'POST' ),
			'#^cases$#'                          => array( 'GET' ),
			'#^cases/agenda$#'                   => array( 'GET' ),
			'#^cases/read-many$#'                => array( 'POST' ),
			'#^cases/\d+$#'                      => array( 'GET' ),
			'#^cases/\d+/read$#'                 => array( 'POST' ),
			'#^cases/\d+/messages/\d+/transcribe$#' => array( 'POST' ),
			'#^cases/\d+/(reply|meeting|note|close|resume|reopen|events)$#' => array( 'POST' ),
			'#^case-events/\d+/status$#'         => array( 'POST' ),
			'#^(doctors|services|faqs)$#'        => array( 'GET', 'POST' ),
			'#^(doctors|services|faqs)/\d+$#'    => array( 'PUT', 'DELETE' ),
			'#^packages$#'                       => array( 'GET', 'POST' ),
			'#^packages/\d+$#'                   => array( 'PUT', 'DELETE' ),
			'#^packages/extract$#'               => array( 'POST' ),
			'#^packages/extract/[A-Za-z0-9]{24}$#' => array( 'GET' ),
			'#^packages/import$#'                => array( 'POST' ),
		);
	}

	public static function register() {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );
		add_filter( 'admin_body_class', array( __CLASS__, 'body_class' ) );
		add_action( 'admin_post_ayla_save_settings', array( __CLASS__, 'save_settings' ) );
		add_action( 'admin_post_ayla_save_widget', array( __CLASS__, 'save_widget' ) );
		add_action( 'wp_ajax_ayla_proxy', array( __CLASS__, 'proxy' ) );
	}

	public static function menu() {
		add_menu_page(
			Ayla_I18n::t( 'brand' ),
			Ayla_I18n::t( 'menu' ),
			'manage_options',
			self::SLUG,
			array( __CLASS__, 'render_page' ),
			'dashicons-format-chat',
			58
		);

		// Only the saved copy of the account is used here: this runs on every admin page, so it must never call the service.
		foreach ( self::pages( self::account_saved() ) as $slug => $page ) {
			add_submenu_page( self::SLUG, $page['label'], $page['label'], 'manage_options', $slug, array( __CLASS__, $page['render'] ) );
		}
	}

	/**
	 * Every page of the plugin. "view" is what the dashboard script draws; settings pages are drawn in PHP.
	 *
	 * @param array|null $account The Ayla account, which decides whether meetings and specialists apply to this business.
	 * @return array<string,array{group:string,view:string,label:string,render:string}>
	 */
	public static function pages( $account ) {
		$modules = is_array( $account ) && isset( $account['category']['wp_modules'] ) && is_array( $account['category']['wp_modules'] ) ? $account['category']['wp_modules'] : array();
		$dash    = static function ( $view, $label ) {
			return array( 'group' => 'dashboard', 'view' => $view, 'label' => $label, 'render' => 'render_page' );
		};

		$pages = array(
			self::SLUG                    => $dash( 'overview', Ayla_I18n::t( 'tab_overview' ) ),
			self::SLUG . '-leads'         => $dash( 'leads', Ayla_I18n::t( 'tab_leads' ) ),
			self::SLUG . '-conversations' => $dash( 'conversations', Ayla_I18n::t( 'tab_conversations' ) ),
		);

		// The agenda belongs to the Growth plan. An account copy from before plans existed has no flag, and keeps the page.
		$features = is_array( $account ) && isset( $account['features'] ) && is_array( $account['features'] ) ? $account['features'] : array();
		if ( ! array_key_exists( 'case_tools', $features ) || $features['case_tools'] ) {
			$pages[ self::SLUG . '-agenda' ] = $dash( 'agenda', Ayla_I18n::t( 'tab_agenda' ) );
		}

		// With the clinic's own booking add-on, appointments are managed there. Without any booking system the customer
		// asks for a meeting and the team confirms it, so this page lists those requests.
		if ( in_array( 'appointments', $modules, true ) && ! Ayla_Bridge::available() ) {
			$pages[ self::SLUG . '-meetings' ] = $dash( 'appointments', Ayla_I18n::t( in_array( 'specialists', $modules, true ) ? 'tab_appointments' : 'tab_requests' ) );
		}
		if ( in_array( 'specialists', $modules, true ) ) {
			$pages[ self::SLUG . '-specialists' ] = $dash( 'doctors', Ayla_I18n::t( 'tab_doctors' ) );
		}

		$pages[ self::SLUG . '-business' ] = $dash( 'business', Ayla_I18n::t( 'tab_business' ) );
		$pages[ self::SLUG . '-services' ] = $dash( 'services', Ayla_I18n::t( 'services_prices' ) );
		$pages[ self::SLUG . '-faqs' ]     = $dash( 'faqs', Ayla_I18n::t( 'faqs' ) );
		$pages[ self::WIDGET_SLUG ]        = array( 'group' => 'dashboard', 'view' => '', 'label' => Ayla_I18n::t( 'widget_title' ), 'render' => 'render_widget_page' );

		$setting = static function ( $render, $label ) {
			return array( 'group' => 'settings', 'view' => '', 'label' => $label, 'render' => $render );
		};
		$pages[ self::SETTINGS_SLUG ]       = $setting( 'render_connection', Ayla_I18n::t( 'connection_details' ) );
		$pages[ self::LEARNING_SLUG ]       = $setting( 'render_learning_page', Ayla_I18n::t( 'site_learning' ) );

		return $pages;
	}

	/** The account as last seen, without any request. */
	public static function account_saved() {
		$saved = get_option( self::ACCOUNT_OPTION, null );

		return is_array( $saved ) ? $saved : null;
	}

	/** The account for drawing a page: refreshed at most every five minutes, and the saved copy is used if the service is unreachable. */
	public static function account() {
		if ( ! Ayla_Settings::is_configured() ) {
			return null;
		}

		$fresh = get_transient( self::ACCOUNT_OPTION );
		if ( is_array( $fresh ) ) {
			return $fresh;
		}

		$res = Ayla_Client::request( 'GET', '/account' );
		if ( $res['ok'] && is_array( $res['data'] ) ) {
			self::remember_account( $res['data'] );

			return $res['data'];
		}

		return self::account_saved();
	}

	public static function remember_account( array $account ) {
		update_option( self::ACCOUNT_OPTION, $account, false );
		set_transient( self::ACCOUNT_OPTION, $account, MINUTE_IN_SECONDS );
	}

	public static function forget_account() {
		delete_option( self::ACCOUNT_OPTION );
		delete_transient( self::ACCOUNT_OPTION );
	}

	public static function assets( $hook ) {
		if ( false === strpos( (string) $hook, self::SLUG ) ) {
			return;
		}

		wp_enqueue_style( 'ayla-admin', AYLA_PLUGIN_URL . 'assets/admin.css', array(), AYLA_VERSION );
		wp_enqueue_script( 'ayla-admin', AYLA_PLUGIN_URL . 'assets/admin.js', array(), AYLA_VERSION, true );

		wp_localize_script(
			'ayla-admin',
			'AylaData',
			array(
				'ajaxUrl'    => admin_url( 'admin-ajax.php' ),
				'nonce'      => wp_create_nonce( 'ayla_proxy' ),
				'configured' => Ayla_Settings::is_configured(),
				'integrated' => Ayla_Bridge::available(),
				'rtl'        => Ayla_I18n::is_rtl(),
				'page'       => isset( $_GET['page'] ) ? sanitize_key( wp_unslash( $_GET['page'] ) ) : '', // phpcs:ignore WordPress.Security.NonceVerification
				'i18n'       => Ayla_I18n::for_js(),
			)
		);
	}

	public static function body_class( $classes ) {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		return $screen && false !== strpos( (string) $screen->id, self::SLUG ) ? $classes . ' ayla-screen' : $classes;
	}

	/** Opens a page: the title, the subscription line and the strip of pages this one belongs to. */
	private static function open_page( $page_slug ) {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html( Ayla_I18n::t( 'forbidden' ) ) );
		}

		$account = self::account();
		$pages   = self::pages( $account );
		$current = isset( $pages[ $page_slug ] ) ? $pages[ $page_slug ] : $pages[ self::SLUG ];
		$dir     = Ayla_I18n::is_rtl() ? 'rtl' : 'ltr';

		echo '<div class="wrap ayla-wrap" dir="' . esc_attr( $dir ) . '">';
		// Keeps WordPress notices above the plugin, instead of moving them into its header.
		echo '<hr class="wp-header-end">';
		echo '<div class="ayla-shell">';
		echo '<header class="ayla-shell__head">';
		echo '<span class="ayla-shell__logo"><img src="' . esc_url( AYLA_PLUGIN_URL . 'assets/ayla-logo.png' ) . '" alt="" width="44" height="44"></span>';
		echo '<div class="ayla-shell__text"><div class="ayla-shell__title" role="heading" aria-level="1">' . esc_html( Ayla_I18n::t( 'brand' ) ) . '</div>';
		if ( is_array( $account ) && ! empty( $account['name'] ) ) {
			echo '<p class="ayla-shell__sub">' . esc_html( $account['name'] );
			if ( ! empty( $account['plan'] ) ) {
				echo ' <span class="ayla-shell__chip">' . esc_html( Ayla_I18n::t( 'plan' ) . ': ' . ( 'basic' === $account['plan'] ? 'Ayla Basic' : 'Ayla Growth' ) ) . '</span>';
			}
			if ( ! empty( $account['expires_at'] ) ) {
				$left = isset( $account['days_left'] ) && null !== $account['days_left'] ? ' (' . (int) $account['days_left'] . ' ' . Ayla_I18n::t( 'days_left' ) . ')' : '';
				echo ' <span class="ayla-shell__chip">' . esc_html( Ayla_I18n::t( 'subscription' ) . ': ' . Ayla_I18n::t( 'expires_on' ) . ' ' . $account['expires_at'] . $left ) . '</span>';
			}
			echo '</p>';
		}
		echo '</div></header>';

		// One strip per group, with a way across to the other group.
		$other = 'dashboard' === $current['group'] ? 'settings' : 'dashboard';
		echo '<nav class="ayla-nav" aria-label="' . esc_attr( Ayla_I18n::t( 'menu' ) ) . '">';
		foreach ( $pages as $slug => $page ) {
			if ( $page['group'] !== $current['group'] ) {
				continue;
			}
			echo '<a class="ayla-nav__item' . ( $slug === $page_slug ? ' is-active' : '' ) . '" href="' . esc_url( admin_url( 'admin.php?page=' . $slug ) ) . '"' . ( $slug === $page_slug ? ' aria-current="page"' : '' ) . '>' . esc_html( $page['label'] ) . '</a>';
		}
		foreach ( $pages as $slug => $page ) {
			if ( $page['group'] === $other ) {
				echo '<a class="ayla-nav__item ayla-nav__item--switch" href="' . esc_url( admin_url( 'admin.php?page=' . $slug ) ) . '">' . esc_html( Ayla_I18n::t( 'settings' === $other ? 'settings' : 'dashboard' ) ) . '</a>';
				break;
			}
		}
		echo '</nav>';
		echo '<div class="ayla-shell__body">';

		return $current;
	}

	/** Closes what open_page opened: the body, the shell and the wrap. */
	private static function close_page() {
		echo '</div></div></div>';
	}

	private static function current_slug() {
		// phpcs:ignore WordPress.Security.NonceVerification
		$slug = isset( $_GET['page'] ) ? sanitize_key( wp_unslash( $_GET['page'] ) ) : self::SLUG;

		return $slug;
	}

	/** Every dashboard page: the script draws the one named by data-page. */
	public static function render_page() {
		$slug    = self::current_slug();
		$current = self::open_page( $slug );

		if ( ! Ayla_Settings::is_configured() ) {
			echo '<div class="notice notice-warning inline"><p>' . esc_html( Ayla_I18n::t( 'not_configured' ) ) . '</p></div>';
			echo '<p><a class="button button-primary" href="' . esc_url( admin_url( 'admin.php?page=' . self::SETTINGS_SLUG ) ) . '">' . esc_html( Ayla_I18n::t( 'connection_details' ) ) . '</a></p>';
		} else {
			echo '<div id="ayla-app"><div id="ayla-view" data-page="' . esc_attr( $current['view'] ) . '"></div></div>';
		}

		self::close_page();
	}

	private static function saved_notice() {
		// phpcs:ignore WordPress.Security.NonceVerification
		if ( isset( $_GET['saved'] ) ) {
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html( Ayla_I18n::t( 'saved' ) ) . '</p></div>';
		}
	}

	public static function render_connection() {
		self::open_page( self::SETTINGS_SLUG );

		$s      = Ayla_Settings::get();
		$domain = '' !== $s['domain'] ? $s['domain'] : Ayla_Settings::default_domain();

		self::saved_notice();

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" class="ayla-card">';
		echo '<input type="hidden" name="action" value="ayla_save_settings">';
		wp_nonce_field( 'ayla_save_settings' );
		echo '<table class="form-table" role="presentation">';

		self::row( 'domain', Ayla_I18n::t( 'domain' ), 'text', $domain, '' );
		self::row( 'username', Ayla_I18n::t( 'username' ), 'text', $s['username'], '' );
		$password_hint = Ayla_I18n::t( 'password_special_chars' );
		if ( '' !== $s['password'] ) {
			$password_hint .= ' ' . Ayla_I18n::t( 'keep_saved' );
		}
		self::row( 'password', Ayla_I18n::t( 'password' ), 'password', '', $password_hint );
		self::row( 'api_key', Ayla_I18n::t( 'api_key' ), 'password', '', '' !== $s['api_key'] ? Ayla_I18n::t( 'keep_saved' ) : '' );

		echo '</table>';
		submit_button( Ayla_I18n::t( 'save' ) );
		echo '</form>';

		echo '<div class="ayla-card">';
		echo '<h3>' . esc_html( Ayla_I18n::t( 'webhook_url' ) ) . '</h3>';
		echo '<p><code>' . esc_html( rest_url( 'ayla/v1/webhook' ) ) . '</code></p>';
		echo '<h3>' . esc_html( Ayla_I18n::t( 'connection_status' ) ) . '</h3>';
		echo '<p id="ayla-status" data-view="status">' . esc_html( Ayla_I18n::t( 'checking' ) ) . '</p>';
		echo '</div>';

		self::close_page();
	}

	public static function render_widget_page() {
		self::open_page( self::WIDGET_SLUG );
		self::saved_notice();
		self::render_widget_settings();
		self::close_page();
	}

	public static function render_learning_page() {
		self::open_page( self::LEARNING_SLUG );
		self::render_site_learning();
		self::close_page();
	}

	private static function render_widget_settings() {
		$w = Ayla_Widget::get();

		// Every option is a tile with a small picture of what it looks like.
		$tiles = static function ( $name, $options, $current ) {
			echo '<div class="ayla-tiles">';
			foreach ( $options as $value => $option ) {
				echo '<label class="ayla-tile"><input type="radio" name="' . esc_attr( $name ) . '" value="' . esc_attr( $value ) . '"' . checked( $current, $value, false ) . '>';
				echo '<span class="ayla-tile__art">' . $option['art'] . '</span>'; // phpcs:ignore WordPress.Security.EscapeOutput -- built here from fixed shapes.
				echo '<span class="ayla-tile__name">' . esc_html( $option['label'] ) . '</span></label>';
			}
			echo '</div>';
		};

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" class="ayla-theme">';
		echo '<input type="hidden" name="action" value="ayla_save_widget">';
		wp_nonce_field( 'ayla_save_widget' );
		echo '<p class="ayla-sub">' . esc_html( Ayla_I18n::t( 'widget_help' ) ) . '</p>';

		echo '<div class="ayla-card"><h3>' . esc_html( Ayla_I18n::t( 'widget_channels' ) ) . '</h3>';
		$tiles( 'mode', array(
			'both'     => array( 'label' => Ayla_I18n::t( 'widget_mode_both' ), 'art' => self::art_channels( 'both' ) ),
			'chat'     => array( 'label' => Ayla_I18n::t( 'widget_mode_chat' ), 'art' => self::art_channels( 'chat' ) ),
			'whatsapp' => array( 'label' => Ayla_I18n::t( 'widget_mode_whatsapp' ), 'art' => self::art_channels( 'whatsapp' ) ),
		), $w['mode'] );
		echo '<p class="description">' . esc_html( Ayla_I18n::t( 'widget_mode_help' ) ) . '</p></div>';

		echo '<div class="ayla-card"><h3>' . esc_html( Ayla_I18n::t( 'widget_style' ) ) . '</h3>';
		$tiles( 'style', array(
			'bubble' => array( 'label' => Ayla_I18n::t( 'widget_style_bubble' ), 'art' => self::art_widget( 'bubble', 'br' ) ),
			'card'   => array( 'label' => Ayla_I18n::t( 'widget_style_card' ), 'art' => self::art_widget( 'card', 'br' ) ),
			'pair'   => array( 'label' => Ayla_I18n::t( 'widget_style_pair' ), 'art' => self::art_widget( 'pair', 'br' ) ),
			'stack'  => array( 'label' => Ayla_I18n::t( 'widget_style_stack' ), 'art' => self::art_widget( 'stack', 'br' ) ),
			'dial'   => array( 'label' => Ayla_I18n::t( 'widget_style_dial' ), 'art' => self::art_widget( 'dial', 'br' ) ),
		), $w['style'] );
		echo '<p class="description">' . esc_html( Ayla_I18n::t( 'widget_style_help' ) ) . '</p></div>';

		echo '<div class="ayla-card"><h3>' . esc_html( Ayla_I18n::t( 'widget_position' ) ) . '</h3>';
		$tiles( 'position', array(
			'tl' => array( 'label' => Ayla_I18n::t( 'widget_pos_tl' ), 'art' => self::art_widget( 'bubble', 'tl' ) ),
			'tr' => array( 'label' => Ayla_I18n::t( 'widget_pos_tr' ), 'art' => self::art_widget( 'bubble', 'tr' ) ),
			'bl' => array( 'label' => Ayla_I18n::t( 'widget_pos_bl' ), 'art' => self::art_widget( 'bubble', 'bl' ) ),
			'br' => array( 'label' => Ayla_I18n::t( 'widget_pos_br' ), 'art' => self::art_widget( 'bubble', 'br' ) ),
		), $w['position'] );

		echo '<table class="form-table" role="presentation">';
		foreach ( array( 'offset_x', 'offset_y' ) as $name ) {
			echo '<tr><th scope="row"><label for="ayla_' . esc_attr( $name ) . '">' . esc_html( Ayla_I18n::t( 'widget_' . $name ) ) . '</label></th><td>';
			echo '<input class="small-text" id="ayla_' . esc_attr( $name ) . '" name="' . esc_attr( $name ) . '" type="number" min="0" max="' . (int) Ayla_Widget::MAX_OFFSET . '" step="1" value="' . esc_attr( $w[ $name ] ) . '" placeholder="auto">';
			echo '</td></tr>';
		}
		echo '</table>';
		echo '<p class="description">' . esc_html( Ayla_I18n::t( 'widget_offset_help' ) ) . '</p></div>';

		submit_button( Ayla_I18n::t( 'save' ) );
		echo '</form>';
	}

	/** A small picture of a website with the widget drawn in one corner. $style: bubble, card, pair, stack or dial. */
	private static function art_widget( $style, $corner ) {
		$navy  = '#1B3A6B';
		$green = '#25D366';
		$flame = '#F1582A';
		$chat  = '<path fill="#F8F3E8" d="M-4.5-4h9a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5H-1L-4 5.2V3h-.5A1.5 1.5 0 0 1-6 1.5v-4A1.5 1.5 0 0 1-4.5-4z"/>';
		$wa    = '<circle r="4.4" fill="none" stroke="#fff" stroke-width="1.6"/>';

		// Drawn for the bottom right corner, then mirrored for the others.
		switch ( $style ) {
			case 'card':
				$shape = '<rect x="96" y="50" width="52" height="40" rx="7" fill="#fff" stroke="#d6d6e2"/>'
					. '<rect x="101" y="55" width="42" height="14" rx="4" fill="' . $navy . '"/><rect x="101" y="72" width="42" height="14" rx="4" fill="' . $green . '"/>'
					. '<g transform="translate(110 62)">' . str_replace( '-4.5', '-4', $chat ) . '</g><g transform="translate(110 79)">' . $wa . '</g>'
					. '<rect x="118" y="60" width="18" height="3" rx="1.5" fill="#F8F3E8"/><rect x="118" y="77" width="18" height="3" rx="1.5" fill="#fff"/>';
				break;
			case 'pair':
				$shape = '<rect x="64" y="76" width="40" height="15" rx="7.5" fill="' . $navy . '"/><rect x="108" y="76" width="40" height="15" rx="7.5" fill="' . $green . '"/>'
					. '<g transform="translate(75 83.5)">' . $chat . '</g><g transform="translate(119 83.5)">' . $wa . '</g>'
					. '<rect x="83" y="82" width="16" height="3" rx="1.5" fill="#F8F3E8"/><rect x="127" y="82" width="16" height="3" rx="1.5" fill="#fff"/>';
				break;
			case 'stack':
				$shape = '<circle cx="134" cy="52" r="12" fill="' . $navy . '"/><circle cx="134" cy="78" r="12" fill="' . $green . '"/>'
					. '<g transform="translate(134 52)">' . $chat . '</g><g transform="translate(134 78) scale(1.1)">' . $wa . '</g>';
				break;
			case 'dial':
				$shape = '<rect x="104" y="40" width="44" height="14" rx="7" fill="' . $navy . '"/><rect x="104" y="58" width="44" height="14" rx="7" fill="' . $green . '"/>'
					. '<rect x="122" y="45.5" width="20" height="3" rx="1.5" fill="#F8F3E8"/><rect x="122" y="63.5" width="20" height="3" rx="1.5" fill="#fff"/>'
					. '<circle cx="136" cy="82" r="11" fill="' . $navy . '"/><circle cx="143" cy="73" r="3" fill="' . $flame . '"/><circle cx="136" cy="82" r="4" fill="#F8F3E8"/>';
				break;
			default:
				$shape = '<circle cx="136" cy="80" r="12" fill="' . $navy . '"/><circle cx="144" cy="70" r="3.4" fill="' . $flame . '"/><g transform="translate(136 80)">' . $chat . '</g>';
		}

		$flip = array(
			'br' => '',
			'bl' => ' transform="translate(160 0) scale(-1 1)"',
			'tr' => ' transform="translate(0 100) scale(1 -1)"',
			'tl' => ' transform="translate(160 100) scale(-1 -1)"',
		);
		// Mirroring would flip the icons too, so the icons are mirrored back inside each group.
		$svg  = '<svg viewBox="0 0 160 100" width="160" height="100" aria-hidden="true" focusable="false">';
		$svg .= '<rect x=".5" y=".5" width="159" height="99" rx="9" fill="#fff" stroke="#d6d6e2"/>';
		$svg .= '<rect x=".5" y=".5" width="159" height="14" rx="9" fill="#E7E7EE"/><rect x=".5" y="8" width="159" height="7" fill="#E7E7EE"/>';
		$svg .= '<circle cx="9" cy="8" r="2" fill="#d6d6e2"/><circle cx="16" cy="8" r="2" fill="#d6d6e2"/><circle cx="23" cy="8" r="2" fill="#d6d6e2"/>';
		$svg .= '<rect x="30" y="26" width="64" height="7" rx="3.5" fill="#E0E9F6"/><rect x="30" y="39" width="100" height="5" rx="2.5" fill="#F1F5FC"/><rect x="30" y="49" width="84" height="5" rx="2.5" fill="#F1F5FC"/>';
		$svg .= '<g' . $flip[ $corner ] . '>' . $shape . '</g></svg>';

		return $svg;
	}

	/** The channels the visitor can use, as icons. */
	private static function art_channels( $mode ) {
		$navy  = '#1B3A6B';
		$green = '#25D366';
		$chat  = '<g><circle r="17" fill="' . $navy . '"/><path fill="#F8F3E8" d="M-7-6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H-1.5L-7 8.5V5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/></g>';
		$wa    = '<g><circle r="17" fill="' . $green . '"/><circle r="7" fill="none" stroke="#fff" stroke-width="2.4"/></g>';
		$svg   = '<svg viewBox="0 0 160 100" width="160" height="100" aria-hidden="true" focusable="false"><rect x=".5" y=".5" width="159" height="99" rx="9" fill="#F8F3E8" stroke="#d6d6e2"/>';
		if ( 'both' === $mode ) {
			$svg .= '<g transform="translate(52 50)">' . $chat . '</g><g transform="translate(108 50)">' . $wa . '</g>';
		} elseif ( 'chat' === $mode ) {
			$svg .= '<g transform="translate(80 50) scale(1.3)">' . $chat . '</g>';
		} else {
			$svg .= '<g transform="translate(80 50) scale(1.3)">' . $wa . '</g>';
		}

		return $svg . '</svg>';
	}

	public static function save_widget() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html( Ayla_I18n::t( 'forbidden' ) ) );
		}

		check_admin_referer( 'ayla_save_widget' );

		Ayla_Widget::save( $_POST ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- sanitised inside save().

		wp_safe_redirect( admin_url( 'admin.php?page=' . self::WIDGET_SLUG . '&saved=1' ) );
		exit;
	}

	private static function render_site_learning() {
		if ( ! Ayla_Settings::is_configured() ) {
			return;
		}

		// phpcs:ignore WordPress.Security.NonceVerification
		if ( isset( $_GET['synced'] ) ) {
			// phpcs:ignore WordPress.Security.NonceVerification
			$ok = '1' === (string) $_GET['synced'];
			echo '<div class="notice ' . ( $ok ? 'notice-success' : 'notice-error' ) . ' is-dismissible"><p>' . esc_html( Ayla_I18n::t( $ok ? 'site_sync_ok' : 'site_sync_failed' ) ) . '</p></div>';
		}

		echo '<div class="ayla-card">';

		$st = Ayla_Site_Sync::status();
		echo '<p>' . esc_html( Ayla_I18n::t( 'site_learning_help' ) ) . '</p>';
		echo '<p><strong>' . esc_html( Ayla_I18n::t( 'site_last_sync' ) ) . ':</strong> ';
		echo $st['at'] ? esc_html( wp_date( 'Y-m-d H:i', $st['at'] ) ) : esc_html( Ayla_I18n::t( 'site_never' ) );
		echo '</p>';

		if ( $st['at'] && ! $st['ok'] && '' !== $st['error'] ) {
			echo '<p class="notice notice-error inline"><span>' . esc_html( $st['error'] ) . '</span></p>';
		} elseif ( $st['at'] && $st['counts'] ) {
			$c = $st['counts'];
			echo '<p>' . esc_html( Ayla_I18n::t( 'site_counts' ) ) . ': ' . (int) $c['branches'] . ' / ' . (int) $c['services'] . ' / ' . (int) $c['doctors'] . ' / ' . (int) $c['faqs'] . ' / ' . (int) $c['knowledge'] . '</p>';
			if ( $st['over_limit'] > 0 ) {
				echo '<p class="notice notice-warning inline"><span>' . esc_html( sprintf( Ayla_I18n::t( 'site_over_limit' ), (int) $st['over_limit'] ) ) . '</span></p>';
			}
		}

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		echo '<input type="hidden" name="action" value="ayla_sync_site">';
		wp_nonce_field( 'ayla_sync_site' );
		submit_button( Ayla_I18n::t( 'site_sync_now' ), 'secondary', 'submit', false );
		echo '</form></div>';
	}

	private static function row( $name, $label, $type, $value, $hint ) {
		echo '<tr><th scope="row"><label for="ayla_' . esc_attr( $name ) . '">' . esc_html( $label ) . '</label></th><td>';
		echo '<input class="regular-text" id="ayla_' . esc_attr( $name ) . '" name="' . esc_attr( $name ) . '" type="' . esc_attr( $type ) . '" value="' . esc_attr( $value ) . '" autocomplete="off"' . ( 'text' === $type ? '' : ' placeholder="••••••••"' ) . '>';
		if ( '' !== $hint ) {
			echo '<p class="description">' . esc_html( $hint ) . '</p>';
		}
		echo '</td></tr>';
	}

	public static function save_settings() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html( Ayla_I18n::t( 'forbidden' ) ) );
		}

		check_admin_referer( 'ayla_save_settings' );

		Ayla_Settings::save( $_POST ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- sanitised inside save().
		self::forget_account();

		wp_safe_redirect( admin_url( 'admin.php?page=' . self::SETTINGS_SLUG . '&saved=1' ) );
		exit;
	}

	/** Same-origin proxy for the dashboard JS. Only allow-listed routes and methods get through. */
	public static function proxy() {
		check_ajax_referer( 'ayla_proxy', 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json( array( 'ok' => false, 'error' => array( 'code' => 'forbidden', 'message' => Ayla_I18n::t( 'forbidden' ) ) ), 403 );
		}

		$route  = isset( $_POST['route'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['route'] ) ), '/' ) : '';
		$method = isset( $_POST['method'] ) ? strtoupper( sanitize_text_field( wp_unslash( $_POST['method'] ) ) ) : 'GET';

		if ( ! self::is_allowed( $route, $method ) ) {
			wp_send_json( array( 'ok' => false, 'error' => array( 'code' => 'forbidden', 'message' => Ayla_I18n::t( 'forbidden' ) ) ), 403 );
		}

		$query = array();
		if ( isset( $_POST['query'] ) ) {
			$decoded = json_decode( wp_unslash( $_POST['query'] ), true ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
			if ( is_array( $decoded ) ) {
				foreach ( $decoded as $key => $value ) {
					if ( is_scalar( $value ) ) {
						$query[ sanitize_key( $key ) ] = sanitize_text_field( (string) $value );
					}
				}
			}
		}

		$payload = null;
		if ( isset( $_POST['payload'] ) && '' !== $_POST['payload'] ) {
			$decoded = json_decode( wp_unslash( $_POST['payload'] ), true ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- validated by the service.
			$payload = is_array( $decoded ) ? $decoded : null;
		}

		// Turning a recording into text can take longer than an ordinary request.
		$timeout = preg_match( '#^cases/\d+/messages/\d+/transcribe$#', $route ) ? 120 : 20;
		$res     = Ayla_Client::request( $method, '/' . $route, $query, in_array( $method, array( 'POST', 'PUT' ), true ) ? ( null === $payload ? array() : $payload ) : null, $timeout );

		// Keeps the page strip and the menu in step with what the owner just saved.
		if ( ! $res['ok'] && isset( $res['error']['code'] ) && 'plan_required' === $res['error']['code'] ) {
			// The plan changed: the next page load reads the account again, so the Growth-only pages leave the menu.
			delete_transient( self::ACCOUNT_OPTION );
		}
		if ( 'account' === $route && $res['ok'] ) {
			if ( 'GET' === $method && is_array( $res['data'] ) ) {
				self::remember_account( $res['data'] );
			} elseif ( 'PUT' === $method ) {
				delete_transient( self::ACCOUNT_OPTION );
			}
		}

		// A conversation was opened: the menu counter follows the number the service reports, not the five minute old one.
		if ( $res['ok'] && 'POST' === $method && preg_match( '#^cases/(\d+/read|read-many)$#', $route ) && is_array( $res['data'] ) && isset( $res['data']['unread'] ) ) {
			Ayla_Unread::remember( (int) $res['data']['unread'] );
		}

		wp_send_json(
			array(
				'ok'    => $res['ok'],
				'data'  => $res['data'],
				'error' => $res['error'],
			)
		);
	}

	private static function is_allowed( $route, $method ) {
		foreach ( self::allowed_routes() as $pattern => $methods ) {
			if ( preg_match( $pattern, $route ) && in_array( $method, $methods, true ) ) {
				return true;
			}
		}

		return false;
	}
}
