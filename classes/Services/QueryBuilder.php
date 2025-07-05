<?php

namespace Techimium\SoloBooking\Services;

use Exception;
use wpdb;

/**
 * Class QueryBuilder
 *
 * A lightweight query builder for interacting with WordPress's $wpdb.
 */
class QueryBuilder
{
    /**
     * @var wpdb
     */
    protected $db;

    /**
     * @var string
     */
    protected string $query = '';

    /**
     * @var string
     */
    protected string $table;

    /**
     * @var array
     */
    protected array $select_clauses = ['*'];
    protected array $join_clauses = [];
    protected array $set_clauses = [];
    protected array $where_clauses = [];
    protected array $where_between_clauses = [];
    protected array $or_where_clauses = [];
    protected array $order_by_clauses = [];
    protected array $group_by_clauses = [];
    protected array $having_clauses = [];
    protected array $or_having_clauses = [];

    /**
     * @var int
     */
    protected int $limit;

    /**
     * @var int
     */
    protected int $offset;

    /**
     * @var array
     */
    protected array $bindings = [];

    /**
     * QueryBuilder constructor.
     */
    public function __construct()
    {
        global $wpdb;
        $this->db = $wpdb;
    }

    /**
     * Create a new instance.
     *
     * @return static
     */
    public static function query()
    {
        return new static();
    }

    /**
     * Run a raw SQL query (Must contain only named placeholders).
     *
     * @param string $sql
     * @param array $bindings
     * @return mixed
     * @throws Exception
     */
    public static function raw(string $sql, array $bindings = [])
    {
        if (empty($sql)) {
            throw new Exception(__('Raw SQL query cannot be empty', 'crowdfunding'));
        }

        $instance = new static();

        $prepared_sql = $instance->prepare($sql, $bindings);

        // Decide type of query by inspecting it
        $command = strtoupper(explode(' ', trim($sql), 2)[0]);

        switch ($command) {
            case 'SELECT':
                $result = $instance->db->get_results($prepared_sql);
                break;
            case 'INSERT':
            case 'UPDATE':
            case 'DELETE':
            default:
                $result = $instance->db->query($prepared_sql);
                break;
        }

        $instance->check_error();

        return $result;
    }


    /**
     * Set the table for the query.
     *
     * @param string $table
     * @param bool $is_prefixed
     * @return $this
     */
    public function table(string $table, bool $is_prefixed = false)
    {
        $this->table = !$is_prefixed ? $this->db->prefix . $table : $table;

        return $this;
    }

    /**
     * Get the table name for the query.
     * @return string
     */
    public function get_table_name()
    {
        return $this->table;
    }

    /**
     * Set selected columns.
     *
     * @param array $columns
     * @return $this
     */
    public function select(array $columns = ['*'])
    {
        $this->select_clauses = $columns;

        return $this;
    }

    /**
     * Add a JOIN clause.
     *
     * @param string $table
     * @param string $first
     * @param string $second
     * @param string $type
     * @return $this
     */
    public function join(string $table, string $first, string $second, string $type = 'INNER')
    {
        $table = $this->db->prefix . $table;
        $this->join_clauses[] = strtoupper($type) . ' JOIN ' . $table . ' ON ' . $first . ' = ' . $second;

        return $this;
    }

    /**
     * Add a JOIN clause using raw SQL condition.
     *
     * @param string $table Table name
     * @param string $type Join type (INNER, LEFT, RIGHT, CROSS)
     * @param string $raw_condition Raw SQL condition
     *
     * @return $this
     */
    public function join_raw(string $table, string $type, string $raw_condition)
    {
        $table = $this->db->prefix . $table;
        $this->join_clauses[] = strtoupper($type) . ' JOIN ' . $table . ' ON ' . $raw_condition;

        return $this;
    }

    /**
     * Add Inner Join
     *
     * @param string $table
     * @param string $first
     * @param string $second
     * @return $this
     */
    public function inner_join(string $table, string $first, string $second)
    {
        return $this->join($table, $first, $second, 'INNER');
    }

    /**
     * Add Left Join
     *
     * @param string $table
     * @param string $first
     * @param string $second
     * @return $this
     */
    public function left_join(string $table, string $first, string $second)
    {
        return $this->join($table, $first, $second, 'LEFT');
    }

    /**
     * Add Right Join
     *
     * @param string $table
     * @param string $first
     * @param string $second
     * @return $this
     */
    public function right_join(string $table, string $first, string $second)
    {
        return $this->join($table, $first, $second, 'RIGHT');
    }


    /**
     * Add a WHERE condition.
     *
     * @param string $column
     * @param mixed $operator
     * @param mixed|null $value
     * @return $this
     */
    public function where(string $column, $operator, $value = null)
    {
        if (count(func_get_args()) === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->where_clauses[] = [$column, $operator, $value];

        return $this;
    }

    /**
     * Add a WHERE date condition.
     *
     * @param string $column
     * @param mixed $operator
     * @param mixed|null $value
     * @return $this
     */
    public function where_date(string $column, $operator, $value = null)
    {
        if (count(func_get_args()) === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->where_clauses[] = ['DATE(' . $column . ')', $operator, $value];

        return $this;
    }

    /**
     * Add an AND WHERE BEETWEN condition.
     * Add a WHERE IN condition.
     *
     * @param string $column
     * @param array $value
     * @return $this
     */
    public function where_in(string $column, array $value)
    {
        return $this->where($column, 'IN', $value);
    }

    /* Add an AND WHERE BEETWEN condition.
     * @param string $column
     * @param mixed $start
     * @param mixed $end
     * 
     * @return static
     */
    public function where_between(string $column, $start, $end)
    {
        $this->where_between_clauses[] = [$column, $start, $end];

        return $this;
    }

    /**
     * Add an OR WHERE condition.
     *
     * @param string $column
     * @param mixed $operator
     * @param mixed|null $value
     * @return $this
     */
    public function or_where(string $column, $operator, $value = null)
    {
        if (count(func_get_args()) === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->or_where_clauses[] = [$column, $operator, $value];

        return $this;
    }

    /**
     * Add GROUP BY clause.
     *
     * @param string|array $columns
     * @return $this
     */
    public function group_by($columns)
    {
        if (is_string($columns)) {
            $columns = [$columns];
        }

        $this->group_by_clauses = $columns;

        return $this;
    }

    /**
     * Add HAVING clause.
     *
     * @param string $column
     * @param mixed $operator
     * @param mixed|null $value
     * @return $this
     */
    public function having(string $column, $operator, $value = null)
    {
        if (count(func_get_args()) === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->having_clauses[] = [$column, $operator, $value];

        return $this;
    }

    /**
     * Add ORHAVING clause.
     *
     * @param string $column
     * @param mixed $operator
     * @param mixed|null $value
     * @return $this
     */
    public function or_having(string $column, $operator, $value = null)
    {
        if (func_num_args() === 2) {
            $value = $operator;
            $operator = '=';
        }

        $this->or_having_clauses[] = [$column, $operator, $value];

        return $this;
    }



    /**
     * Add ORDER BY clause.
     *
     * @param string $column
     * @param string $order
     * @return $this
     */
    public function order_by(string $column, string $order = 'DESC')
    {
        $this->order_by_clauses[] = [$column, $order];

        return $this;
    }

    /**
     * Set query limit.
     *
     * @param int $limit
     * @return $this
     */
    public function limit(int $limit)
    {
        $this->limit = $limit;

        return $this;
    }

    /**
     * Set query offset.
     *
     * @param int $offset
     * @return $this
     */
    public function offset(int $offset)
    {
        $this->offset = $offset;

        return $this;
    }

    /**
     * Get the prepared SQL query.
     *
     * @return string
     */
    public function to_sql()
    {
        return $this->db->prepare($this->build_query(), $this->bindings);
    }

    /**
     * Get the first result row.
     *
     * @return object|null
     * @throws Exception
     */
    public function first()
    {
        $sql = $this->db->prepare($this->build_query(), $this->bindings);
        $result = $this->db->get_row($sql);

        $this->check_error();

        return $result;
    }

    /**
     * Find by primary key (assumes `ID` column).
     *
     * @param mixed $id
     * @return object|null
     * @throws Exception
     */
    public function find($id, $columns = 'ID')
    {
        return $this->where($columns, $id)->first();
    }

    /**
     * Get all matching results.
     *
     * @return array
     * @throws Exception
     */
    public function get()
    {
        $sql = $this->db->prepare($this->build_query(), $this->bindings);
        $result = $this->db->get_results($sql);

        $this->check_error();

        return $result;
    }

    /**
     * Alias for get().
     *
     * @return array
     */
    public function all()
    {
        return $this->get();
    }

    /**
     * Paginate results.
     *
     * @param int $page
     * @param int $limit
     * @return array
     */
    public function paginate(int $page = 1, int $limit = 10)
    {
        if ($limit < 1) {
            throw new Exception(__('Limit cannot be less than 1', 'crowdfunding'));
        }

        $data = [];
        $query_obj = clone $this;
        $total_count = $query_obj->count();

        $offset = ((int)$page - 1) * $limit;
        $data['results'] = $this->limit($limit)->offset($offset)->get();

        $data['count'] = count($data['results']);
        $data['total'] = $total_count;
        $data['limit'] = $limit;
        $data['current_page'] = $page;
        $data['has_more'] = (int) ceil($total_count / $limit) > $page;

        return $data;
    }

    /**
     * Count the total matching records.
     *
     * @return int
     * @throws Exception
     */
    public function count(string $column = '*')
    {
        $this->select(["COUNT({$column})"]);
        $sql = $this->db->prepare($this->build_query(), $this->bindings);
        $result = (int) $this->db->get_var($sql);

        $this->check_error();

        return $result;
    }

    /**
     * Sum a numeric column.
     *
     * @param string $column
     * @return float|int|null
     * @throws Exception
     */
    public function sum(string $column)
    {
        $this->select(['SUM(' . $column . ')']);
        $sql = $this->db->prepare($this->build_query(), $this->bindings);

        $result = $this->db->get_var($sql);

        $this->check_error();

        return $result;
    }

    /**
     * Average a numeric column.
     *
     * @param string $column
     * @return float|int|null
     * @throws Exception
     */
    public function avg(string $column)
    {
        $this->select(['AVG(' . $column . ')']);
        $sql = $this->db->prepare($this->build_query(), $this->bindings);

        $result = $this->db->get_var($sql);

        $this->check_error();

        return $result;
    }

    /**
     * Max value of a column.
     *
     * @param string $column
     * @return float|int|null
     */
    public function max(string $column)
    {
        $this->select(['MAX(' . $column . ')']);
        $sql = $this->db->prepare($this->build_query(), $this->bindings);

        return $this->db->get_var($sql);
    }

    /**
     * Min value of a column.
     *
     * @param string $column
     * @return float|int|null
     */
    public function min(string $column)
    {
        $this->select(['MIN(' . $column . ')']);
        $sql = $this->db->prepare($this->build_query(), $this->bindings);

        return $this->db->get_var($sql);
    }

    /**
     * Insert a new record.
     *
     * @param array $data
     * @return int|false
     * @throws Exception
     */
    public function create($data)
    {
        $formats = array_map(function ($value) {
            return $this->get_placeholder_by_value($value);
        }, array_values($data));

        $id = $this->db->insert($this->table, $data, $formats)
            ? $this->db->insert_id
            : false;

        $this->check_error();

        return $id;
    }

    /**
     * Insert a multiple records.
     *
     * @param array $data
     * @return bool
     * @throws Exception
     */
    public function insert(array $data)
    {
        if (empty($data) || !isset($data[0])) {
            throw new Exception(__('Data for insert cannot be empty', 'crowdfunding'));
        }

        $columns = array_keys($data[0]);

        $value_sets = [];
        $bindings = [];

        foreach ($data as $data_item) {
            $placeholders = [];

            foreach ($data_item as $key => $value) {
                $placeholders[] = $this->get_placeholder_by_value($value);
                $bindings[] = $value;
            }

            $value_sets[] = '(' . implode(',', $placeholders) . ')';
        }

        $sql = 'INSERT INTO ' . $this->table . ' (' . implode(',', $columns) . ') VALUES ' . implode(',', $value_sets);

        $prepared_sql = $this->db->prepare($sql, $bindings);

        $is_success = $this->db->query($prepared_sql);

        $this->check_error();

        return $is_success;
    }

    /**
     * Update existing record(s).
     *
     * @param array $data
     * @return int|false Number of rows affected or false on failure
     * @throws Exception
     */
    public function update(array $data)
    {
        $this->set_clauses = $data;

        $sql = $this->db->prepare($this->build_query('update'), $this->bindings);
        $result = $this->db->query($sql);

        $this->check_error();

        return $result;
    }

    /**
     * Delete matching records.
     *
     * @return int|false Number of rows deleted or false on failure
     * @throws Exception
     */
    public function delete()
    {
        $sql = $this->db->prepare($this->build_query('delete'), $this->bindings);
        $result = $this->db->query($sql);

        $this->check_error();

        return $result;
    }


    /**
     * Build SQL query string.
     *
     * @param string $type
     * @return string
     */
    public function build_query(string $type = 'select'): string
    {
        if (empty($this->table)) {
            throw new Exception(__('Table name is required', 'crowdfunding'));
        }

        switch ($type) {
            case 'select':
                $this->query = 'SELECT ' . implode(', ', $this->select_clauses) . ' FROM ' . $this->table;

                if (!empty($this->join_clauses)) {
                    $this->query .= ' ' . implode(' ', $this->join_clauses);
                }
                break;
            case 'update':
                $this->query = 'UPDATE ' . $this->table . ' SET ';
                foreach ($this->set_clauses as $key => $value) {
                    $this->query .= $key . ' = ' . $this->get_placeholder_by_value($value) . ', ';
                    $this->add_binding($value);
                }
                $this->query = rtrim($this->query, ', ');
                break;
            case 'delete':
                $this->query = 'DELETE FROM ' . $this->table;
                break;
            default:
                break;
        }

        if ($this->has_where_clause() || $this->has_or_where_clause() || $this->has_where_between_clause()) {
            $this->query .= ' WHERE';
        }

        if ($this->has_where_clause()) {
            $where_clause = [];

            foreach ($this->where_clauses as $where) {
                if ($where[1] === 'IN' && is_array($where[2])) {
                    $placeholders = [];
                    foreach ($where[2] as $item) {
                        $placeholders[] = $this->get_placeholder_by_value($item);
                        $this->add_binding($item);
                    }

                    $where_clause[] = implode(' ', [$where[0], $where[1], '(' . implode(',', $placeholders) . ')']);
                } else if ($where[1] === 'LIKE') {
                    $value = str_replace('%', '%%', $where[2]);
                    $where_clause[] = implode(' ', [$where[0], $where[1],  $this->get_placeholder_by_value($value)]);
                    $this->add_binding($value);
                } else {
                    $where_clause[] = implode(' ', [$where[0], $where[1], $this->get_placeholder_by_value($where[2])]);
                    $this->add_binding($where[2]);
                }
            }

            $this->query .= ' ' . implode(' AND ', $where_clause);
        }

        if ($this->has_where_between_clause()) {
            $where_between_clause = [];

            foreach ($this->where_between_clauses as $where) {
                $where_between_clause[] = implode(' ', ['(', $where[0], 'BETWEEN', $this->get_placeholder_by_value($where[1]), 'AND', $this->get_placeholder_by_value($where[2]), ')']);
                $this->add_binding($where[1]);
                $this->add_binding($where[2]);
            }

            if ($this->has_where_clause()) {
                $this->query .= ' AND';
            }

            $this->query .= ' ' . implode(' AND ', $where_between_clause);
        }

        if ($this->has_or_where_clause()) {
            $or_where_clause = [];

            foreach ($this->or_where_clauses as $orWhere) {
                $or_where_clause[] = implode(' ', [$orWhere[0], $orWhere[1], $this->get_placeholder_by_value($orWhere[2])]);
                $this->add_binding($orWhere[2]);
            }

            $this->query .= ' OR ' . implode(' OR ', $or_where_clause);
        }

        if (!empty($this->group_by_clauses)) {
            $this->query .= ' GROUP BY ' . implode(', ', $this->group_by_clauses);
        }

        if (!empty($this->having_clauses) || !empty($this->or_having_clauses)) {
            $this->query .= ' HAVING';
        }

        if (!empty($this->having_clauses)) {
            $having_clauses = [];
            foreach ($this->having_clauses as $having) {
                $having_clauses[] = implode(' ', [$having[0], $having[1], $this->get_placeholder_by_value($having[2])]);
                $this->add_binding($having[2]);
            }

            $this->query .= ' ' . implode(' AND ', $having_clauses);
        }

        if (!empty($this->or_having_clauses)) {
            $or_having_clauses = [];
            foreach ($this->or_having_clauses as $or_having) {
                $or_having_clauses[] = implode(' ', [$or_having[0], $or_having[1], $this->get_placeholder_by_value($or_having[2])]);
                $this->add_binding($or_having[2]);
            }

            $this->query .= ' OR ' . implode(' OR ', $or_having_clauses);
        }


        if (!empty($this->order_by_clauses)) {
            $order_by_clause = [];

            foreach ($this->order_by_clauses as $orderBy) {
                $order_by_clause[] = implode(' ', $orderBy);
            }

            $this->query .= ' ORDER BY ' . implode(', ', $order_by_clause);
        }

        if (isset($this->limit)) {
            $this->query .= ' LIMIT ' . $this->get_placeholder_by_value($this->limit);
            $this->add_binding($this->limit);
        }

        if (isset($this->offset)) {
            $this->query .= ' OFFSET ' . $this->get_placeholder_by_value($this->offset);
            $this->add_binding($this->offset);
        }

        $this->query .= ';';

        return $this->query;
    }

    /**
     * Prepare a query and its bindings using named placeholders.
     *
     * @param string $sql
     * @param array $bindings
     * @return string
     * @throws Exception
     */
    protected function prepare(string $sql, array $bindings = [])
    {
        $accepted_types = ['string', 'integer', 'double', 'boolean'];
        $type_map = [
            'string'  => '%s',
            'integer' => '%d',
            'double'  => '%f',
            'boolean' => '%d',
        ];

        $binding_map = [];

        foreach ($bindings as $key => $value) {
            $type = gettype($value);
            $type = in_array($type, $accepted_types, true) ? $type : 'string';
            $specifier = $type_map[$type];

            switch ($type) {
                case 'boolean':
                    $value = (int) $value;
                    break;
                case 'integer':
                    $value = (int) $value;
                    break;
                case 'double':
                    $value = (float) $value;
                    break;
                case 'string':
                default:
                    $value = is_null($value) ? null : (string) $value;
            }

            $binding_map[$key] = [
                'specifier' => $specifier,
                'value'     => $value,
            ];
        }

        $prepared_bindings = [];

        $sql = preg_replace_callback(
            '/:(\w+)/',
            function ($matches) use ($binding_map, &$prepared_bindings, $sql) {
                $key = $matches[1];

                if (!isset($binding_map[$key])) {
                    throw new Exception(sprintf(
                        __("Missing binding for parameter ':$key' in SQL: %s", 'crowdfunding'),
                        $sql
                    ));
                }

                $binding = $binding_map[$key];

                if ($binding['value'] === null) {
                    return 'NULL';
                }

                $prepared_bindings[] = $binding['value'];
                return $binding['specifier'];
            },
            $sql
        );

        return $this->db->prepare($sql, $prepared_bindings);
    }


    /**
     * Get the placeholder type based on value.
     *
     * @param mixed $value
     * @return string
     */
    protected function get_placeholder_by_value($value): string
    {
        if (is_null($value)) {
            return 'NULL';
        } elseif (is_int($value)) {
            return '%d';
        } elseif (is_float($value)) {
            return '%f';
        }

        return '%s';
    }

    /**
     * Adds a value to the bindings array, but only if it's not null.
     * This is useful for adding values to the bindings array that may or may not exist.
     *
     * @param mixed $value
     * @return void
     */
    protected function add_binding($value)
    {
        if (!is_null($value)) {
            $this->bindings[] = $value;
        }
    }

    /**
     * Check if WHERE clauses exist.
     *
     * @return bool
     */
    protected function has_where_clause()
    {
        return is_array($this->where_clauses) && count($this->where_clauses) > 0;
    }

    /**
     * Check if WHERE BEETWEN clauses exist.
     *
     * @return bool
     */
    protected function has_where_between_clause()
    {
        return is_array($this->where_between_clauses) && count($this->where_between_clauses) > 0;
    }

    /**
     * Check if OR WHERE clauses exist.
     *
     * @return bool
     */
    protected function has_or_where_clause()
    {
        return is_array($this->or_where_clauses) && count($this->or_where_clauses) > 0;
    }

    /**
     * Check for error
     *
     * @return void
     * @throws Exception
     */
    protected function check_error()
    {
        if (!empty($this->db->last_error)) {
            throw new Exception(sprintf(__('Database error: %s', 'crowdfunding'), $this->db->last_error));
        }
    }
}