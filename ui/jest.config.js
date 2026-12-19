const defaults = require( '@wordpress/scripts/config/jest-unit.config' );

module.exports = {
	...defaults,
	moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
