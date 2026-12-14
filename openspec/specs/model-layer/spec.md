# model-layer Specification

## Purpose

TBD - created by archiving change laravel-style-core. Update Purpose after archive.

## Requirements

### Requirement: Models are hydrated and guarded
Queries run through a model SHALL return instances of that model with typed attributes.
Writes through a model's builder SHALL store only its `$fillable` columns.

#### Scenario: Typed attributes
- **WHEN** a booking is loaded
- **THEN** `id`, `amount` and `paid_amount` are integers and the JSON response carries numbers

#### Scenario: Mass assignment
- **WHEN** `id` or `created_at` is passed to `create()` or `update()`
- **THEN** those values are not written

### Requirement: Relations are eager loaded
`with('relation')` SHALL load a `belongsTo` or `hasMany` relation for all results in one extra
query, and an unloaded relation SHALL load on first access.

#### Scenario: Eager load
- **WHEN** three bookings of two types are loaded with `with('bookingType')`
- **THEN** two queries run and each booking exposes its type

### Requirement: Missing records are 404
`findOrFail()` SHALL throw `ModelNotFoundException`, which the API maps to a 404 response.

#### Scenario: Missing booking
- **WHEN** a booking that does not exist is shown, cancelled or deleted
- **THEN** the response is 404 "Booking not found."
