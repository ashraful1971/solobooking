const defaults = require( '@wordpress/scripts/config/jest-unit.config' );

module.exports = {
	...defaults,
	roots: [ '<rootDir>/resources/js' ],
	moduleNameMapper: { '^@/(.*)$': '<rootDir>/resources/js/$1' },
};
