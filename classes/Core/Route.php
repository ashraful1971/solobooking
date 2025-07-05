<?php

namespace Techimium\SoloBooking\Core;

use Closure;
use Exception;
use Techimium\SoloBooking\Core\ApiExceptionHandler;
use Techimium\SoloBooking\App\Exceptions\InvalidMiddlewareException;
use Techimium\SoloBooking\App\Exceptions\InvalidRoutActionException;
use Techimium\SoloBooking\Core\Request;

/**
 * Handles route registration and middleware for the crowdfunding REST API.
 *
 * @since 3.0.0
 */
class Route
{
    /**
     * REST API namespace.
     *
     * @since 3.0.0
     * @var string
     */
    protected static $namespace = '';

    /**
     * Array of registered routes.
     *
     * @since 3.0.0
     * @var array
     */
    protected static $routes = [];

    /**
     * Group stack to hold the group options.
     *
     * @since 3.0.0
     * @var array
     */
    protected static $group_stack = [];

    /**
     * HTTP method for the route.
     *
     * @since 3.0.0
     * @var string
     */
    protected $method;

    /**
     * The endpoint path for the route.
     *
     * @since 3.0.0
     * @var string
     */
    protected $endpoint;

    /**
     * Controller class and method for handling the route.
     *
     * @since 3.0.0
     * @var array
     */
    protected $action;

    /**
     * Optional middleware class.
     *
     * @since 3.0.0
     * @var string|null
     */
    protected $middleware = null;

    /**
     * Regex patterns.
     *
     * @since 3.0.0
     * @var array
     */
    protected $patterns = [];

    /**
     * Array of class instances.
     *
     * @since 3.0.0
     * @var array
     */
    protected static $instances = [];

    /**
     * Set the API namespace for all registered routes.
     *
     * @since 3.0.0
     *
     * @param string $namespace The namespace for REST API routes.
     * @return void
     */
    public static function set_namespace(string $namespace)
    {
        static::$namespace = $namespace;
    }

    /**
     * Attach middleware to the current route.
     *
     * @since 3.0.0
     *
     * @param string $middleware The fully qualified class name of the middleware.
     * @return $this
     */
    public function middleware(string $middleware)
    {
        $this->middleware = $middleware;

        return $this;
    }

    /**
     * Set a regex pattern for the specific route param.
     *
     * @since 3.0.0
     *
     * @param string $name
     * @param string $regex
     * @return static
     */
    public function where(string $name, string $regex)
    {
        $this->patterns[$name] = $regex;

        return $this;
    }

    /**
     * Get the endpoint in proper format that register_rest_route() expects.
     *
     * @return void
     */
    protected function get_formatted_endpoint()
    {
        return preg_replace_callback('/\{(\w+)\}/', function ($matches) {
            $param = $matches[1];
            $pattern = isset($this->patterns[$param]) ? $this->patterns[$param] : '[^/]+';
            return '(?P<' . $param . '>' . $pattern . ')';
        }, $this->endpoint);
    }

    /**
     * Register a GET route.
     *
     * @since 3.0.0
     *
     * @param string $endpoint The route endpoint.
     * @param array  $action   The controller and method to handle the route.
     * @return static
     */
    public static function get(string $endpoint, array $action)
    {
        $instance = new static();
        $instance->method = 'get';
        $instance->endpoint = $endpoint;
        $instance->action = $action;

        $instance->apply_group_options();

        static::$routes[] = $instance;

        return $instance;
    }

    /**
     * Register a POST route.
     *
     * @since 3.0.0
     *
     * @param string      $endpoint   The route endpoint.
     * @param array       $action     The controller and method to handle the route.
     * @param string|null $middleware Optional middleware.
     * @return static
     */
    public static function post(string $endpoint, array $action, $middleware = null)
    {
        $instance = new static();
        $instance->method = 'post';
        $instance->endpoint = $endpoint;
        $instance->action = $action;

        $instance->apply_group_options();

        static::$routes[] = $instance;

        return $instance;
    }

    /**
     * Register a PUT route.
     *
     * @since 3.0.0
     *
     * @param string      $endpoint   The route endpoint.
     * @param array       $action     The controller and method to handle the route.
     * @param string|null $middleware Optional middleware.
     * @return static
     */
    public static function put(string $endpoint, array $action, $middleware = null)
    {
        $instance = new static();
        $instance->method = 'put';
        $instance->endpoint = $endpoint;
        $instance->action = $action;

        $instance->apply_group_options();

        static::$routes[] = $instance;

        return $instance;
    }

    /**
     * Register a PATCH route.
     *
     * @since 3.0.0
     *
     * @param string      $endpoint   The route endpoint.
     * @param array       $action     The controller and method to handle the route.
     * @param string|null $middleware Optional middleware.
     * @return static
     */
    public static function patch(string $endpoint, array $action, $middleware = null)
    {
        $instance = new static();
        $instance->method = 'patch';
        $instance->endpoint = $endpoint;
        $instance->action = $action;

        $instance->apply_group_options();

        static::$routes[] = $instance;

        return $instance;
    }

    /**
     * Register a DELETE route.
     *
     * @since 3.0.0
     *
     * @param string      $endpoint   The route endpoint.
     * @param array       $action     The controller and method to handle the route.
     * @param string|null $middleware Optional middleware.
     * @return static
     */
    public static function delete(string $endpoint, array $action, $middleware = null)
    {
        $instance = new static();
        $instance->method = 'delete';
        $instance->endpoint = $endpoint;
        $instance->action = $action;

        $instance->apply_group_options();

        static::$routes[] = $instance;

        return $instance;
    }

    /**
     * Register a RESTful resource controller with optional middleware.
     *
     * @since 3.0.0
     *
     * @param string $name The base URI for the resource (e.g., 'bookings').
     * @param string $controller The controller class.
     * @param string $middleware Optional middleware.
     * @return void
     */
    public static function resource(string $name, string $controller, string $middleware)
    {
        // Index - GET /resource
        static::get("/{$name}", [$controller, 'index'])->middleware($middleware);

        // Store - POST /resource
        static::post("/{$name}", [$controller, 'store'])->middleware($middleware);

        // Show - GET /resource/{id}
        static::get("/{$name}/{id}", [$controller, 'show'])
            ->where('id', '\d+')
            ->middleware($middleware);

        // Update - PUT /resource/{id}
        static::put("/{$name}/{id}", [$controller, 'update'])
            ->where('id', '\d+')
            ->middleware($middleware);

        // Destroy - DELETE /resource/{id}
        static::delete("/{$name}/{id}", [$controller, 'destroy'])
            ->where('id', '\d+')
            ->middleware($middleware);
    }


    /**
     * Register a group of routes with shared options.
     *
     * This method allows grouping routes under common configuration options 
     * like middleware, or prefix. The closure receives the context 
     * of the group and defines the routes within it.
     *
     * @since 3.0.0
     *
     * @param array   $options  The shared configuration options for the group.
     * @param \Closure $closure The callback that defines the grouped routes.
     *
     * @return void
     */
    public static function group(array $options, Closure $closure)
    {
        static::$group_stack[] = $options;

        $closure();

        array_pop(static::$group_stack);
    }

    /**
     * Get all registered routes.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public static function get_routes()
    {
        return static::$routes;
    }

    /**
     * Apply route group options like prefix and middleware to the route.
     *
     * This method is typically called when a route is defined within a group,
     * applying any shared prefix or middleware from the group stack.
     * 
     * @since 3.0.0
     *
     * @return void
     */
    public function apply_group_options()
    {
        if (!empty(static::$group_stack)) {
            $group = end(static::$group_stack);

            if (!empty($group['prefix'])) {
                $this->endpoint = rtrim($group['prefix'], '/') . '/' . ltrim($this->endpoint, '/');
            }

            if (!empty($group['middleware'])) {
                $this->middleware($group['middleware']);
            }
        }
    }

    /**
     * Register the route with WordPress.
     *
     * @since 3.0.0
     *
     * @return void
     */
    public function register()
    {
        register_rest_route(static::$namespace, $this->get_formatted_endpoint(), [
            'methods' => strtoupper($this->method),
            'callback' => static::resolve_route(),
            'permission_callback' => static::resolve_middleware()
        ]);
    }

    /**
     * Cache a class instance.
     *
     * @since 3.0.0
     *
     * @param string $abstract The class name to bind
     * @param object $instance The instance of the class
     * @return void
     */
    protected function cache(string $abstract, $instance)
    {
        static::$instances[$abstract] = $instance;
    }

    /**
     * Check if a class instance is cached.
     *
     * @since 3.0.0
     *
     * @param string $abstract The class name to check
     * @return bool
     */
    protected function is_cached(string $abstract)
    {
        return isset(static::$instances[$abstract]);
    }

    /**
     * Get a cached class instance.
     *
     * @since 3.0.0
     *
     * @param string $abstract The class name to get
     * @return object
     */
    protected function get_cached(string $abstract)
    {
        return static::$instances[$abstract];
    }

    /**
     * Resolve a class and its dependencies.
     *
     * @param string $abstract The class name to resolve
     * @param array $resolving Stack of classes being resolved (for 
     * circular dependency detection)
     *
     * @return object The resolved instance
     * @throws Exception When class doesn't exist, has circular dependencies, or other resolution errors
     *
     * @example
     * $instance = $this->make(MyClass::class);
     */
    protected function make(string $abstract, array $resolving = [])
    {
        if ($this->is_cached($abstract)) {
            return $this->get_cached($abstract);
        }

        if (in_array($abstract, $resolving, true)) {
            throw new Exception(sprintf(__('Circular dependency detected for class "%s".', 'crowdfunding'), $abstract));
        }

        if (!class_exists($abstract)) {
            throw new Exception(sprintf(__('Class "%s" does not exist.', 'crowdfunding'), $abstract));
        }

        $reflector = new \ReflectionClass($abstract);

        if ($reflector->isAbstract()) {
            throw new Exception(sprintf(__('Class "%s" is abstract and cannot be instantiated.', 'crowdfunding'), $abstract));
        }

        $constructor = $reflector->getConstructor();

        if (!$constructor) {
            return new $abstract();
        }

        if (!$constructor->isPublic()) {
            throw new Exception(sprintf(__('Class "%s" has a non-public constructor and cannot be instantiated.', 'crowdfunding'), $abstract));
        }

        $dependencies = [];
        $resolving[] = $abstract;

        foreach ($constructor->getParameters() as $parameter) {
            $type = $parameter->getType();

            if (!$type) {
                throw new Exception(sprintf(__('Parameter "%s" is missing a type hint in the constructor. Please add a class type hint.', 'crowdfunding'), $parameter->getName()));
            }

            if ($type->isBuiltin()) {
                throw new Exception(sprintf(__('Parameter "%s" must be a class type, not a built-in type. Please specify a valid class dependency.', 'crowdfunding'), $parameter->getName()));
            }

            $dependencies[] = $this->is_cached($type->getName())
                ? $this->get_cached($type->getName())
                : $this->make($type->getName(), $resolving);
        }

        $instance = $reflector->newInstanceArgs($dependencies);
        $this->cache($abstract, $instance);

        return $instance;
    }

    /**
     * Resolve the route handler.
     *
     * @since 3.0.0
     *
     * @return callable
     * @throws InvalidRoutActionException
     */
    protected function resolve_route()
    {
        return function ($restRequest) {
            $request = Request::from_wp_rest_request($restRequest);

            if (!is_array($this->action)) {
                throw new InvalidRoutActionException(sprintf(__('Invalid method registered for the route %s', 'crowdfunding'), $this->endpoint));
            }

            if (count($this->action) !== 2) {
                throw new InvalidRoutActionException(sprintf(__('Invalid controller syntax for the route %s', 'crowdfunding'), $this->endpoint));
            }

            list($controller, $method) = $this->action;

            if (!class_exists($controller)) {
                throw new InvalidRoutActionException(sprintf(__('Controller %s not found', 'crowdfunding'), $controller));
            }

            $controllerInstance = $this->make($controller);

            if (!method_exists($controllerInstance, $method)) {
                throw new InvalidRoutActionException(sprintf(__('The method %s is missing in the controller %s', 'crowdfunding'), $method, $controller));
            }

            try {
                return $controllerInstance->$method($request);
            } catch (Exception $exception) {
                return ApiExceptionHandler::get_response($exception);
            }
        };
    }

    /**
     * Resolve the middleware handler.
     *
     * @since 3.0.0
     *
     * @return callable|null
     * @throws InvalidMiddlewareException
     */
    protected function resolve_middleware()
    {
        if (is_null($this->middleware)) {
            return null;
        }

        if (!class_exists($this->middleware)) {
            throw new InvalidMiddlewareException(
                sprintf(__('Middleware %s not found', 'crowdfunding'), $this->middleware)
            );
        }

        return function ($restRequest) {
            $request = Request::from_wp_rest_request($restRequest);

            return (new $this->middleware)->handle($request);
        };
    }
}
