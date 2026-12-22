<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Sends Ayla's emails (team alerts, reminders to the team and to customers) from this WordPress site through wp_mail,
 * so no mail server has to be set up on the Ayla service. The service queues the emails; this class fetches them every
 * minute, sends them, and reports the result.
 */
class Ayla_Mailer {

	const HOOK = 'ayla_deliver_mail';
	const LOCK = 'ayla_mail_lock';

	private static $last_error = '';

	public static function register() {
		add_filter( 'cron_schedules', array( __CLASS__, 'schedules' ) );
		add_action( 'init', array( __CLASS__, 'schedule' ) );
		add_action( self::HOOK, array( __CLASS__, 'deliver' ) );
		add_action( 'wp_mail_failed', array( __CLASS__, 'remember_error' ) );
	}

	public static function schedules( $schedules ) {
		$schedules['ayla_minute'] = array(
			'interval' => 60,
			'display'  => 'Every minute (Ayla)',
		);

		return $schedules;
	}

	public static function schedule() {
		if ( Ayla_Settings::is_configured() && ! wp_next_scheduled( self::HOOK ) ) {
			wp_schedule_event( time() + 30, 'ayla_minute', self::HOOK );
		}
	}

	public static function unschedule() {
		wp_clear_scheduled_hook( self::HOOK );
	}

	/** Runs the delivery within a few seconds (used right after the chat produced an alert). */
	public static function kick() {
		if ( ! Ayla_Settings::is_configured() || get_transient( self::LOCK ) ) {
			return;
		}

		wp_schedule_single_event( time() + 2, self::HOOK );
		if ( function_exists( 'spawn_cron' ) ) {
			spawn_cron();
		}
	}

	public static function remember_error( $error ) {
		self::$last_error = is_wp_error( $error ) ? substr( $error->get_error_message(), 0, 280 ) : 'wp_mail failed';
	}

	public static function deliver() {
		if ( ! Ayla_Settings::is_configured() || get_transient( self::LOCK ) ) {
			return;
		}

		// Never two runs at once, so one email is not sent twice.
		set_transient( self::LOCK, 1, 50 );

		$res = Ayla_Client::site( 'GET', '/outbox', array(), null, 10 );
		if ( ! $res['ok'] || empty( $res['data']['emails'] ) || ! is_array( $res['data']['emails'] ) ) {
			delete_transient( self::LOCK );
			return;
		}

		$sent   = array();
		$failed = array();

		// WordPress would send as "WordPress"; the customer should see the business instead.
		$account     = Ayla_Admin::account_saved();
		$sender_name = is_array( $account ) && ! empty( $account['name'] ) ? (string) $account['name'] : wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
		$sender      = static function () use ( $sender_name ) {
			return $sender_name;
		};
		add_filter( 'wp_mail_from_name', $sender, 99 );

		foreach ( $res['data']['emails'] as $email ) {
			$to = isset( $email['to'] ) && is_array( $email['to'] ) ? array_filter( array_map( 'sanitize_email', $email['to'] ), 'is_email' ) : array();
			$id = isset( $email['id'] ) ? (int) $email['id'] : 0;
			if ( ! $id || ! $to ) {
				continue;
			}

			self::$last_error = '';
			$html             = isset( $email['html'] ) ? (string) $email['html'] : '';
			$body             = (string) $email['body'];

			if ( '' !== $html ) {
				// HTML part for the design, plain text as the alternative body for clients that do not render HTML.
				$alt = static function ( $phpmailer ) use ( $body ) {
					$phpmailer->AltBody = $body;
				};
				add_action( 'phpmailer_init', $alt );
			}

			$ok = wp_mail(
				$to,
				wp_strip_all_tags( (string) $email['subject'] ),
				'' !== $html ? $html : $body,
				array( 'Content-Type: ' . ( '' !== $html ? 'text/html' : 'text/plain' ) . '; charset=UTF-8' )
			);

			if ( isset( $alt ) ) {
				remove_action( 'phpmailer_init', $alt );
				unset( $alt );
			}

			if ( $ok ) {
				$sent[] = $id;
			} else {
				$failed[] = array(
					'id'    => $id,
					'error' => '' !== self::$last_error ? self::$last_error : 'wp_mail returned false',
				);
			}
		}

		remove_filter( 'wp_mail_from_name', $sender, 99 );

		if ( $sent || $failed ) {
			Ayla_Client::site( 'POST', '/outbox/report', array(), array( 'sent' => $sent, 'failed' => $failed ), 10 );
		}

		delete_transient( self::LOCK );
	}
}
