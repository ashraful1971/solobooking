<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

defined( 'ABSPATH' ) || exit;

use Exception;
use Techimium\SoloBooking\Core\Contracts\Action;
use Techimium\SoloBooking\Core\Contracts\Migration;
use Techimium\SoloBooking\Core\Contracts\Shortcode;
use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\Core\Log;

class Application extends Container {

	/**
	 * instance
	 *
	 * @var Application
	 */
	protected static $instance;

	/**
	 * Hooks
	 *
	 * @var array<string>
	 */
	protected array $hooks = array();

	/**
	 * Shortcodes
	 *
	 * @var array<string>
	 */
	protected array $shortcodes = array();

	/**
	 * Migrations
	 *
	 * @var array<string>
	 */
	protected array $migrations = array();

	/**
	 * Activation actions
	 *
	 * @var array<string>
	 */
	protected array $activation_actions = array();

	/**
	 * Deactivation actions
	 *
	 * @var array<string>
	 */
	protected array $deactivation_actions = array();

	/**
	 * Uninstall actions
	 *
	 * @var array<string>
	 */
	protected array $uninstall_actions = array();

	/**
	 * Constructor.
	 *
	 * Sets the timezone according to the option in WordPress
	 *
	 * @return void
	 */
	public function __construct() {
		set_exception_handler( array( $this, 'exception_handler' ) );

		// Make the application itself resolvable from the container
		$this->instance( self::class, $this );
	}

	/**
	 * Get the instance of the application
	 *
	 * @return Application The instance of the application
	 */
	public static function getInstance(): Application {
		if ( ! isset( static::$instance ) ) {
			static::$instance = new Application();
		}

		return static::$instance;
	}

	/**
	 * Boot the plugin application.
	 *
	 * @return void
	 */
	public function boot() {
		// activation, deactivation and uninstallation hook
		register_activation_hook( SOLO_BOOKING_PLUGIN_FILE, array( $this, 'activate' ) );
		register_deactivation_hook( SOLO_BOOKING_PLUGIN_FILE, array( $this, 'deactivate' ) );
		register_uninstall_hook( SOLO_BOOKING_PLUGIN_FILE, array( self::class, 'uninstall' ) );

		// Migrations otherwise only run on activation, so a code update that adds a
		// table (e.g. schedule exceptions) would never create it on existing sites.
		add_action( 'plugins_loaded', array( $this, 'maybe_upgrade' ) );

		$this->register_hooks();
		$this->register_shortcodes();
	}

	public function exception_handler( $exception ) {
		Log::error( 'Uncaught exception: ' . $exception->getMessage() . ' in ' . $exception->getFile() . ' on line ' . $exception->getLine() );

		if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
			wp_send_json(
				array(
					'error' => 'An unexpected error occurred.',
					'code'  => 'internal_server_error',
				),
				500
			);
			exit;
		} else {
			echo 'An unexpected error occurred. Please try again later.';
			exit;
		}
	}

	/**
	 * Activate the Solo Booking plugin.
	 *
	 * @return void
	 */
	public function activate() {
		$this->run_migrations();
		$this->run_activation_actions();
		update_option( 'sb_db_version', SOLO_BOOKING_VERSION );
	}

	/**
	 * Run pending migrations after a plugin update. Every migration is idempotent
	 * (CREATE TABLE via dbDelta, guarded ALTERs, column-type-checked data moves),
	 * so re-running the whole set when the stored DB version is behind the code
	 * version is safe and self-healing for sites that updated without reactivating.
	 *
	 * @return void
	 */
	public function maybe_upgrade() {
		if ( get_option( 'sb_db_version' ) === SOLO_BOOKING_VERSION ) {
			return;
		}

		try {
			$this->run_migrations();
			update_option( 'sb_db_version', SOLO_BOOKING_VERSION );
		} catch ( \Throwable $e ) {
			Log::error( 'Solo Booking upgrade failed: ' . $e->getMessage() );
		}
	}

	/**
	 * Deactivate the Solo Booking plugin.
	 *
	 * @return void
	 */
	public function deactivate() {
		$this->run_deactivation_actions();
	}

	/**
	 * Uninstall the Solo Booking plugin and clean up the database.
	 *
	 * @return void
	 */
	public static function uninstall() {
		$instance = static::getInstance();

		$instance->undo_migrations();

		$instance->run_uninstall_actions();
	}

	/**
	 * Set the migrations
	 *
	 * @param string[] $migrations
	 * @return self
	 */
	public function with_migrations( $migrations ) {
		$this->migrations = $migrations;

		return $this;
	}

	/**
	 * Set the activation actions
	 *
	 * @param string[] $activation_actions
	 * @return self
	 */
	public function with_activation_actions( array $activation_actions ) {
		$this->activation_actions = $activation_actions;

		return $this;
	}

	/**
	 * Set the deactivation actions
	 *
	 * @param string[] $deactivation_actions
	 * @return self
	 */
	public function with_deactivation_actions( array $deactivation_actions ) {
		$this->deactivation_actions = $deactivation_actions;

		return $this;
	}

	/**
	 * Set the uninstall actions
	 *
	 * @param string[] $uninstall_actions
	 * @return self
	 */
	public function with_uninstall_actions( array $uninstall_actions ) {
		$this->uninstall_actions = $uninstall_actions;

		return $this;
	}

	/**
	 * Set hooks
	 *
	 * @param array $hook_subscribers
	 * @return self
	 * @since 3.0.0
	 */
	public function with_hooks( array $hook_subscribers ) {
		$this->hooks = $hook_subscribers;

		return $this;
	}

	/**
	 * Set shortcodes
	 *
	 * @param array $shortcodes
	 * @return self
	 * @since 3.0.0
	 */
	public function with_shortcodes( array $shortcodes ) {
		$this->shortcodes = $shortcodes;

		return $this;
	}

	/**
	 * Run the migrations.
	 *
	 * Iterates over the migrations array and runs the `up` method on each
	 * migration class. If the class does not exist or does not implement the
	 * Migration interface, an exception is thrown.
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function run_migrations() {
		foreach ( $this->migrations as $migration ) {
			if ( ! class_exists( $migration ) ) {
				/* translators: %s = migration class name */
				throw new Exception( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $migration ) );
			}

			$instance = new $migration();

			if ( ! $instance instanceof Migration ) {
				throw new Exception( __( 'Class must implement Migration interface.', 'solo-booking' ) );
			}

			$instance->up();
		}
	}

	/**
	 * Reverse the migrations.
	 *
	 * Iterates over the migrations array and runs the `down` method on each
	 * migration class. If the class does not exist or does not implement the
	 * Migration interface, an exception is thrown.
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function undo_migrations() {
		foreach ( array_reverse( $this->migrations ) as $migration ) {
			if ( ! class_exists( $migration ) ) {
				/* translators: %s = migration class name */
				throw new Exception( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $migration ) );
			}

			$instance = new $migration();

			if ( ! $instance instanceof Migration ) {
				throw new Exception( __( 'Class must implement Migration interface.', 'solo-booking' ) );
			}

			$instance->down();
		}
	}

	/**
	 * Runs the given actions.
	 *
	 * Iterates over the given $actions array and runs the `handle` method on each
	 * action class. If the class does not exist or does not implement the
	 * Action interface, an exception is thrown.
	 *
	 * @param string[] $actions The list of action class names to run
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function run_actions( array $actions ) {
		if ( empty( $actions ) ) {
			return;
		}

		foreach ( $actions as $action ) {
			if ( ! class_exists( $action ) ) {
				/* translators: %s = action class name */
				throw new Exception( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $action ) );
			}

			$instance = new $action();

			if ( ! $instance instanceof Action ) {
				throw new Exception( __( 'Class must implement Action interface.', 'solo-booking' ) );
			}

			$instance->handle();
		}
	}

	/**
	 * Runs the activation actions.
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function run_activation_actions() {
		$this->run_actions( $this->activation_actions );
	}

	/**
	 * Runs the deactivation actions.
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function run_deactivation_actions() {
		$this->run_actions( $this->deactivation_actions );
	}

	/**
	 * Runs the uninstall actions.
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function run_uninstall_actions() {
		$this->run_actions( $this->uninstall_actions );
	}

	/**
	 * Register shortcodes.
	 *
	 * @return $this
	 * @throws Exception
	 */
	public function register_shortcodes() {
		foreach ( $this->shortcodes as $shortcode ) {
			if ( ! class_exists( $shortcode ) ) {
				/* translators: %s = shortcode class name */
				throw new Exception( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $shortcode ) );
			}

			$instance = new $shortcode();

			if ( ! $instance instanceof Shortcode ) {
				throw new Exception( __( 'Class must implement Shortcode interface.', 'solo-booking' ) );
			}

			add_shortcode( $instance->get_name(), array( $instance, 'callback' ) );
		}

		return $this;
	}

	public function register_hooks() {
		foreach ( $this->hooks as $hook ) {
			if ( ! class_exists( $hook ) ) {
				/* translators: %s = hook class name */
				throw new Exception( sprintf( __( 'Hook class %s not found', 'solo-booking' ), $hook ) );
			}

			$hook_instance = new $hook();

			if ( ! $hook_instance instanceof BaseHook ) {
				/* translators: 1: hook class name, 2: base hook class name */
				throw new Exception( sprintf( __( 'Hook class %1$s must extend %2$s', 'solo-booking' ), $hook, BaseHook::class ) );
			}

			switch ( $hook_instance->get_type() ) {
				case BaseHook::ACTION:
					add_action(
						$hook_instance->get_name(),
						array( $hook_instance, 'handle' ),
						$hook_instance->get_priority(),
						$hook_instance->get_args_count(),
					);
					break;
				case BaseHook::FILTER:
					add_filter(
						$hook_instance->get_name(),
						array( $hook_instance, 'handle' ),
						$hook_instance->get_priority(),
						$hook_instance->get_args_count(),
					);
					break;
				default:
					break;
			}
		}
	}
}
