## ADDED Requirements

### Requirement: Uninstall removes the log directory
Uninstall SHALL delete the files and directory `solo-booking/` under the uploads directory and nothing else there.

#### Scenario: Other upload folders
- **WHEN** the plugin is uninstalled
- **THEN** `uploads/solo-booking` is gone and sibling folders remain
