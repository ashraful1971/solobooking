## 1. Scripts
- [x] 1.1 `bin/build-release.sh` with zip assertions; verified zip contents and activation in a throwaway WP
- [x] 1.2 `bin/check-version.sh`
- [x] 1.3 `bin/make-pot.sh` (+ `--check`); POT regenerated

## 2. CI
- [x] 2.1 ci.yml: lint:js, version, integration, plugin-check jobs
- [x] 2.2 release.yml on `v*` tags

## 3. Readme
- [x] 3.1 Screenshots, Upgrade Notice, FAQ, Tested up to 7.2

## 4. Pending
- [ ] 4.1 Regenerate the POT as the last step before commit (UI sources are still changing)
