<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Foundation;

defined( 'ABSPATH' ) || exit;

use Exception;
use Techimium\SoloBooking\Core\Contracts\Action;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Support\Log;
use Techimium\SoloBooking\Core\WordPress\Hook;
use Techimium\SoloBooking\Core\WordPress\Shortcode;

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
	protected array $hooks = [];

	/**
	 * Shortcodes
	 *
	 * @var array<string>
	 */
	protected array $shortcodes = [];

	/**
	 * Migrations
	 *
	 * @var array<string>
	 */
	protected array $migrations = [];

	/**
	 * Activation actions
	 *
	 * @var array<string>
	 */
	protected array $activationActions = [];

	/**
	 * Deactivation actions
	 *
	 * @var array<string>
	 */
	protected array $deactivationActions = [];

	/**
	 * Constructor.
	 *
	 * Sets the timezone according to the option in WordPress
	 *
	 * @return void
	 */
	public function __construct() {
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
		// Uninstall is handled by uninstall.php, which runs without booting the plugin.
		register_activation_hook( SOLO_BOOKING_PLUGIN_FILE, [ $this, 'activate' ] );
		register_deactivation_hook( SOLO_BOOKING_PLUGIN_FILE, [ $this, 'deactivate' ] );

		// Migrations otherwise only run on activation, so a code update that adds a
		// table (e.g. schedule exceptions) would never create it on existing sites.
		add_action( 'plugins_loaded', [ $this, 'maybeUpgrade' ] );

		$this->registerHooks();
		$this->registerShortcodes();
	}

	/**
	 * Activate the Solo Booking plugin.
	 *
	 * @return void
	 */
	public function activate() {
		$this->runMigrations();
		$this->runActivationActions();
		update_option( 'sb_db_version', SOLO_BOOKING_VERSION );
	}

	/**
	 * Run pending migrations after a plugin update. Every migration is idempotent
	 * (CREATE TABLE via dbDelta, guarded foreign keys),
	 * so re-running the whole set when the stored DB version is behind the code
	 * version is safe and self-healing for sites that updated without reactivating.
	 *
	 * @return void
	 */
	public function maybeUpgrade() {
		if ( get_option( 'sb_db_version' ) === SOLO_BOOKING_VERSION ) {
			return;
		}

		try {
			$this->runMigrations();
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
		$this->runDeactivationActions();
	}

	/**
	 * Set the migrations
	 *
	 * @param string[] $migrations
	 * @return self
	 */
	public function withMigrations( $migrations ) {
		$this->migrations = $migrations;

		return $this;
	}

	/**
	 * Set the activation actions
	 *
	 * @param string[] $activationActions
	 * @return self
	 */
	public function withActivationActions( array $activationActions ) {
		$this->activationActions = $activationActions;

		return $this;
	}

	/**
	 * Set the deactivation actions
	 *
	 * @param string[] $deactivationActions
	 * @return self
	 */
	public function withDeactivationActions( array $deactivationActions ) {
		$this->deactivationActions = $deactivationActions;

		return $this;
	}

	/**
	 * Set hooks
	 *
	 * @param array $hookSubscribers
	 * @return self
	 * @since 3.0.0
	 */
	public function withHooks( array $hookSubscribers ) {
		$this->hooks = $hookSubscribers;

		return $this;
	}

	/**
	 * Set shortcodes
	 *
	 * @param array $shortcodes
	 * @return self
	 * @since 3.0.0
	 */
	public function withShortcodes( array $shortcodes ) {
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
	protected function runMigrations() {
		foreach ( $this->migrations as $migration ) {
			if ( ! class_exists( $migration ) ) {
				/* translators: %s = migration class name */
				throw new Exception( esc_html( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $migration ) ) );
			}

			$instance = new $migration();

			if ( ! $instance instanceof Migration ) {
				throw new Exception( esc_html__( 'Class must extend Migration.', 'solo-booking' ) );
			}

			$instance->up();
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
	protected function runActions( array $actions ) {
		if ( empty( $actions ) ) {
			return;
		}

		foreach ( $actions as $action ) {
			if ( ! class_exists( $action ) ) {
				/* translators: %s = action class name */
				throw new Exception( esc_html( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $action ) ) );
			}

			$instance = new $action();

			if ( ! $instance instanceof Action ) {
				throw new Exception( esc_html__( 'Class must implement Action interface.', 'solo-booking' ) );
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
	protected function runActivationActions() {
		$this->runActions( $this->activationActions );
	}

	/**
	 * Runs the deactivation actions.
	 *
	 * @return void
	 * @throws Exception
	 */
	protected function runDeactivationActions() {
		$this->runActions( $this->deactivationActions );
	}

	/**
	 * Register shortcodes.
	 *
	 * @return $this
	 * @throws Exception
	 */
	public function registerShortcodes() {
		foreach ( $this->shortcodes as $shortcode ) {
			if ( ! class_exists( $shortcode ) ) {
				/* translators: %s = shortcode class name */
				throw new Exception( esc_html( sprintf( __( 'Class "%s" does not exist.', 'solo-booking' ), $shortcode ) ) );
			}

			$instance = new $shortcode();

			if ( ! $instance instanceof Shortcode ) {
				throw new Exception( esc_html__( 'Class must extend Shortcode.', 'solo-booking' ) );
			}

			add_shortcode( $instance->getName(), [ $instance, 'callback' ] );
		}

		return $this;
	}

	public function registerHooks() {
		foreach ( $this->hooks as $hook ) {
			if ( ! class_exists( $hook ) ) {
				/* translators: %s = hook class name */
				throw new Exception( esc_html( sprintf( __( 'Hook class %s not found', 'solo-booking' ), $hook ) ) );
			}

			$hookInstance = new $hook();

			if ( ! $hookInstance instanceof Hook ) {
				/* translators: 1: hook class name, 2: base hook class name */
				throw new Exception( esc_html( sprintf( __( 'Hook class %1$s must extend %2$s', 'solo-booking' ), $hook, Hook::class ) ) );
			}

			switch ( $hookInstance->getType() ) {
				case Hook::ACTION:
					add_action(
						$hookInstance->getName(),
						[ $hookInstance, 'handle' ],
						$hookInstance->getPriority(),
						$hookInstance->getArgsCount(),
					);
					break;
				case Hook::FILTER:
					add_filter(
						$hookInstance->getName(),
						[ $hookInstance, 'handle' ],
						$hookInstance->getPriority(),
						$hookInstance->getArgsCount(),
					);
					break;
				default:
					break;
			}
		}
	}
}
