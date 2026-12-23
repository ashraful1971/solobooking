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
	 * @since 1.0.0
	 */
	public function __construct() {
		// Make the application itself resolvable from the container
		$this->instance( self::class, $this );
		$this->instance( Container::class, $this );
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
	public function boot(): void {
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
	public function activate(): void {
		$this->runMigrations();
		$this->runActions( $this->activationActions );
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
	public function maybeUpgrade(): void {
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
	public function deactivate(): void {
		$this->runActions( $this->deactivationActions );
	}

	/**
	 * Set the migrations
	 *
	 * @param string[] $migrations
	 * @return self
	 */
	public function withMigrations( array $migrations ): self {
		$this->migrations = $migrations;

		return $this;
	}

	/**
	 * Set the activation actions
	 *
	 * @param string[] $activationActions
	 * @return self
	 */
	public function withActivationActions( array $activationActions ): self {
		$this->activationActions = $activationActions;

		return $this;
	}

	/**
	 * Set the deactivation actions
	 *
	 * @param string[] $deactivationActions
	 * @return self
	 */
	public function withDeactivationActions( array $deactivationActions ): self {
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
	public function withHooks( array $hookSubscribers ): self {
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
	public function withShortcodes( array $shortcodes ): self {
		$this->shortcodes = $shortcodes;

		return $this;
	}

	/**
	 * Create or update every table.
	 *
	 * @throws Exception When a listed class is not a migration.
	 */
	protected function runMigrations(): void {
		foreach ( $this->migrations as $migration ) {
			$this->resolve( $migration, Migration::class )->up();
		}
	}

	/**
	 * Run actions in order.
	 *
	 * @param string[] $actions Class names.
	 * @throws Exception When a listed class is not an action.
	 */
	protected function runActions( array $actions ): void {
		foreach ( $actions as $action ) {
			$this->resolve( $action, Action::class )->handle();
		}
	}

	/**
	 * Add the shortcodes to WordPress.
	 *
	 * @throws Exception When a listed class is not a shortcode.
	 */
	protected function registerShortcodes(): void {
		foreach ( $this->shortcodes as $shortcode ) {
			$instance = $this->resolve( $shortcode, Shortcode::class );

			add_shortcode( $instance->getName(), [ $instance, 'callback' ] );
		}
	}

	/**
	 * Subscribe the hooks to WordPress.
	 *
	 * @throws Exception When a listed class is not a hook.
	 */
	protected function registerHooks(): void {
		foreach ( $this->hooks as $hook ) {
			$instance = $this->resolve( $hook, Hook::class );
			$register = Hook::FILTER === $instance->getType() ? 'add_filter' : 'add_action';

			$register( $instance->getName(), [ $instance, 'handle' ], $instance->getPriority(), $instance->getArgsCount() );
		}
	}

	/**
	 * Create a class listed in bootstrap/app.php.
	 *
	 * @param string $class Class name.
	 * @param string $type  Class or interface it must be.
	 * @return mixed An instance of $type.
	 * @throws Exception When the class is not a $type.
	 */
	private function resolve( string $class, string $type ) {
		if ( ! is_subclass_of( $class, $type ) ) {
			throw new Exception( esc_html( sprintf( '%1$s must be a %2$s.', $class, $type ) ) );
		}

		return $this->make( $class );
	}
}
