# admin-bookings Specification

## Purpose
Defines the admin Bookings list's search, filter, and pagination contract, so that what an
owner sees and searches reflects their entire booking history, not just whichever page happens
to be loaded.

## Requirements

### Requirement: Search operates across the full dataset
Searching the admin Bookings list by client name or service SHALL return matching bookings
regardless of which page they would otherwise appear on.

#### Scenario: Searching for a booking on a different page
- **WHEN** an admin has more bookings than fit on one page, and searches for the name of a
  client whose booking is on a page other than the one currently displayed
- **THEN** that booking appears in the search results

### Requirement: Status filter operates across the full dataset
Filtering the admin Bookings list by status tab SHALL return all matching bookings across every
page, not only those on the currently loaded page.

#### Scenario: Filtering by status with results on multiple pages
- **WHEN** an admin has bookings with a given status spread across more than one page and
  selects that status's tab
- **THEN** the list shows bookings from across the full dataset for that status, paginated as
  needed, not just the ones from the previously-loaded page

### Requirement: Status tab counts reflect the full dataset
Each status tab's displayed count SHALL reflect the true total number of bookings with that
status across the entire dataset, not just the currently loaded page.

#### Scenario: Count accuracy with multiple pages
- **WHEN** an admin has bookings with a given status spread across more than one page
- **THEN** that status tab's displayed count equals the true total, not the count within a
  single page

### Requirement: Pagination controls remain usable at scale
The Bookings list's pagination control SHALL remain usable and compact regardless of how many
total pages exist, rather than rendering one control per page unconditionally.

#### Scenario: Large number of pages
- **WHEN** the Bookings list has enough total bookings to produce dozens of pages
- **THEN** the pagination control shows a bounded, navigable set of page controls (for example
  first, last, and a window around the current page), not one button per page
