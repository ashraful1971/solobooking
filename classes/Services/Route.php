<?php

namespace Techimium\SoloBooking\Services;

use Techimium\SoloBooking\Contracts\Middleware;

class Route
{
    private static $namespace = '';
    private static $routes = [];

    public static function setNamespace(string $namespace)
    {
        self::$namespace = $namespace;
    }

    public static function resource(string $endpoint, string $resourceClass, ?Middleware $middleware = null, ?array $only = [], ?array $except = [])
    {
        if (isset($only['index']) || !isset($except['index'])) {
            self::$routes['get'][] = [
                'endpoint' => $endpoint,
                'action' => [$resourceClass, 'index'],
                'middleware' => $middleware
            ];
        }

        if (isset($only['store']) || !isset($except['store'])) {
            self::$routes['post'][] = [
                'endpoint' => $endpoint,
                'action' => [$resourceClass, 'store'],
                'middleware' => $middleware
            ];
        }

        if (isset($only['show']) || !isset($except['show'])) {
            self::$routes['get'][] = [
                'endpoint' => $endpoint . '/(?P<id>\d+)',
                'action' => [$resourceClass, 'show'],
                'middleware' => $middleware
            ];
        }

        if (isset($only['update']) || !isset($except['update'])) {
            self::$routes['put'][] = [
                'endpoint' => $endpoint . '/(?P<id>\d+)',
                'action' => [$resourceClass, 'update'],
                'middleware' => $middleware
            ];
        }

        if (isset($only['delete']) || !isset($except['delete'])) {
            self::$routes['delete'][] = [
                'endpoint' => $endpoint . '/(?P<id>\d+)',
                'action' => [$resourceClass, 'destroy'],
                'middleware' => $middleware
            ];
        }
    }

    public static function get(string $endpoint, array|callable $action, ?Middleware $middleware = null)
    {
        self::$routes['get'][] = [
            'endpoint' => $endpoint,
            'action' => $action,
            'middleware' => $middleware
        ];
    }

    public static function post(string $endpoint, array|callable $action, ?Middleware $middleware = null)
    {
        self::$routes['post'][] = [
            'endpoint' => $endpoint,
            'action' => $action,
            'middleware' => $middleware
        ];
    }

    public static function put(string $endpoint, array|callable $action, ?Middleware $middleware = null)
    {
        self::$routes['put'][] = [
            'endpoint' => $endpoint,
            'action' => $action,
            'middleware' => $middleware
        ];
    }

    public static function delete(string $endpoint, array|callable $action, ?Middleware $middleware = null)
    {
        self::$routes['delete'][] = [
            'endpoint' => $endpoint,
            'action' => $action,
            'middleware' => $middleware
        ];
    }

    public function getRoutes()
    {
        return self::$routes;
    }

    public static function register()
    {
        foreach (self::$routes as $method => $routes) {
            foreach ($routes as $route) {
                register_rest_route(self::$namespace, $route['endpoint'], [
                    'methods' => strtoupper($method),
                    'callback' => [new ($route['action'][0]), $route['action'][1]],
                    'permission_callback' => $route['middleware'] ? fn($request) => (new $route['middleware'])->handle($request) : null
                ]);
            }
        }
    }
}
