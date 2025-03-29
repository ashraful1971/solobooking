<?php

namespace Techimium\SoloBooking\Services;

class QueryBuilder
{
    protected $connection;

    protected string $query;
    protected string $table;

    protected array $selectClause = ['*'];
    protected array $setClause = [];

    protected array $whereClause = [];
    protected array $orWhereClause = [];

    protected array $orderByClause = [];

    protected int $limit;
    protected int $offset;

    protected array $bindings = [];

    public function __construct()
    {
        global $wpdb;
        $this->connection = $wpdb;
    }

    public static function query(): self
    {
        return new self();
    }

    public function table(string $table, bool $isPrefixed = false): self
    {
        $this->table = !$isPrefixed ? $this->connection->prefix . $table : $table;

        return $this;
    }

    public function select(array $columns = ['*']): self
    {
        $this->selectClause = $columns;
        return $this;
    }

    public function where(string $column, mixed $operator, mixed $value = null): self
    {
        if (count(func_get_args()) === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->whereClause[] = [$column, $operator, $value];

        return $this;
    }

    public function orWhere(string $column, mixed $operator, mixed $value = null): self
    {
        if (count(func_get_args()) === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->orWhereClause[] = [$column, $operator, $value];

        return $this;
    }

    public function orderBy(string $column, string $order = 'DESC'): self
    {
        $this->orderByClause[] = [$column, $order];

        return $this;
    }

    public function limit(int $limit): self
    {
        $this->limit = $limit;

        return $this;
    }

    public function offset(int $offset): self
    {
        $this->offset = $offset;

        return $this;
    }

    public function first(): object|array|null
    {
        $sql = $this->connection->prepare($this->buildQuery(), $this->bindings);

        return $this->connection->get_row($sql);
    }

    public function find(int|string $id): object|array|null
    {
        return $this->where('id', $id)->first();
    }

    public function get(): object|array|null
    {
        $sql = $this->connection->prepare($this->buildQuery(), $this->bindings);

        return $this->connection->get_results($sql);
    }

    public function all(): object|array|null
    {
        return $this->get();
    }

    public function paginate(?int $page = null, int $limit = 10): array|null
    {
        $data = [];
        $count = $this->count();

        if ($page) {
            $offset = ((int)$page - 1) * $limit;
            $data['items'] = static::query()->table($this->table, true)
                ->limit($limit)
                ->offset($offset)
                ->orderBy('id', 'desc')
                ->get();
        } else {
            $data['items'] = static::query()->table($this->table, true)->all();
        }
        $data['per_page'] = $page ? $limit : count($data['items']);
        $data['total_records'] = $count;
        $data['current_page'] = $page ?? 1;
        $data['last_page'] = $page ? (int)ceil($count / $limit) : 1;

        return $data;
    }

    public function count(): int|null
    {
        $this->select(['COUNT(*)']);
        $sql = $this->connection->prepare($this->buildQuery(), $this->bindings);
        return $this->connection->get_var($sql);
    }

    public function sum(string $column): int|null
    {
        $this->select(['SUM(' . $column . ')']);
        $sql = $this->connection->prepare($this->buildQuery(), $this->bindings);
        return $this->connection->get_var($sql);
    }

    public function create($data): bool
    {
        $formats = array_map(function ($value) {
            return $this->getPlaceholderByValue($value);
        }, array_values($data));

        return $this->connection->insert($this->table, $data, $formats) ? $this->connection->insert_id : false;
    }

    public function update(array $data): bool
    {
        $this->setClause = $data;

        $sql = $this->connection->prepare($this->buildQuery('update'), $this->bindings);
        return $this->connection->query($sql);
    }

    public function delete(): bool
    {
        $sql = $this->connection->prepare($this->buildQuery('delete'), $this->bindings);

        return $this->connection->query($sql);
    }

    public function buildQuery(string $type = 'select'): string
    {
        // prepare type
        if ($type === 'select') {
            $this->query = 'SELECT ' . implode(', ', $this->selectClause) . ' FROM ' . $this->table;
        } elseif ($type === 'update') {
            $this->query = 'UPDATE ' . $this->table . ' SET ';
            foreach ($this->setClause as $key => $value) {
                $this->query .= $key . ' = ' . $this->getPlaceholderByValue($value) . ', ';
                $this->bindings[] = $value;
            }
            $this->query = rtrim($this->query, ', ');
        } elseif ($type === 'delete') {
            $this->query = 'DELETE FROM ' . $this->table;
        }

        if ($this->hasWhereClause() || $this->hasOrWhereClause()) {
            $this->query .= ' WHERE';
        }

        // where
        if ($this->hasWhereClause()) {
            $whereClause = [];

            foreach ($this->whereClause as $where) {
                $whereClause[] = implode(' ', [$where[0], $where[1], $this->getPlaceholderByValue($where[2])]);
                $this->bindings[] = $where[2];
            }

            $this->query .= ' ' . implode(' AND ', $whereClause);
        }

        // or where
        if ($this->hasOrWhereClause()) {
            $orWhereClause = [];

            foreach ($this->orWhereClause as $orWhere) {
                $orWhereClause[] = implode(' ', [$orWhere[0], $orWhere[1], $this->getPlaceholderByValue($where[2])]);
                $this->bindings[] = $orWhere[2];
            }

            $this->query .= ' OR ' . implode(' OR ', $orWhereClause);
        }

        //orderBy
        if (is_array($this->orderByClause) && count($this->orderByClause)) {
            $orderByClause = [];

            foreach ($this->orderByClause as $ordreBy) {
                $orderByClause[] = implode(' ', $ordreBy);
            }

            $this->query .= ' ORDER BY ' . implode(', ', $orderByClause);
        }

        //limit
        if (isset($this->limit)) {
            $this->query .= ' LIMIT ' . $this->getPlaceholderByValue($this->limit);
            $this->bindings[] = $this->limit;
        }

        //offset
        if (isset($this->offset)) {
            $this->query .= ' OFFSET ' . $this->getPlaceholderByValue($this->limit);
            $this->bindings[] = $this->offset;
        }

        $this->query .= ';';

        return $this->query;
    }

    private function getPlaceholderByValue(mixed $value): string
    {
        if (is_int($value)) {
            return '%d';
        } elseif (is_float($value)) {
            return '%f';
        }

        return '%s';
    }

    private function hasWhereClause(): bool
    {
        return is_array($this->whereClause) && count($this->whereClause);
    }

    private function hasOrWhereClause(): bool
    {
        return is_array($this->orWhereClause) && count($this->orWhereClause);
    }
}
