## ADDED Requirements

### Requirement: Bundled fonts are licensed and credited
Every font file shipped in the release SHALL be accompanied by its licence text in the package and
credited (name, licence, source) in `readme.txt`, and SHALL be licensed under a GPL-compatible
licence.

#### Scenario: Release zip contains font licences
- **WHEN** the release zip is built
- **THEN** each shipped `.woff2` has a matching licence file next to it and `readme.txt` lists Inter, Literata and Cardo with "SIL Open Font License 1.1" and their source URLs
