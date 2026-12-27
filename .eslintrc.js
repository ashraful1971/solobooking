const fs = require( 'fs' );
const path = require( 'path' );

const JS = './resources/js';
const folders = ( ...names ) => names.map( name => `${ JS }/${ name }` );

const features = fs
	.readdirSync( path.join( __dirname, JS, 'features' ), { withFileTypes: true } )
	.filter( entry => entry.isDirectory() )
	.map( entry => entry.name );

// Who may import whom. Admin: features → shared → layout → components → hooks → lib.
const zones = [
	...features.map( name => ( {
		target: `${ JS }/features/${ name }`,
		from: `${ JS }/features`,
		except: [ `./${ name }` ],
		message: 'Features do not import each other: move shared code to shared/.',
	} ) ),
	{
		target: folders( 'shared' ),
		from: folders( 'features' ),
		message: 'shared/ does not know the features that use it.',
	},
	{
		target: folders( 'layout' ),
		from: folders( 'features', 'shared' ),
		message: 'layout/ frames the screens and does not know them.',
	},
	{
		target: folders( 'components' ),
		from: folders( 'features', 'shared', 'layout' ),
		message: 'components/ are presentational: pass data and callbacks as props.',
	},
	{
		target: folders( 'lib', 'hooks' ),
		from: folders( 'features', 'shared', 'layout', 'components' ),
		message: 'lib/ and hooks/ do not depend on the UI.',
	},
	{
		target: folders( 'lib' ),
		from: folders( 'hooks' ),
		message: 'lib/ does not depend on hooks/.',
	},
	{
		target: folders( 'frontend' ),
		from: folders( 'features', 'shared', 'layout', 'components', 'hooks', 'design-system' ),
		message: 'The visitor form only shares lib/ and types/ with the admin app.',
	},
	{
		target: folders( 'features', 'shared', 'layout', 'components', 'lib', 'hooks' ),
		from: folders( 'frontend' ),
		message: 'The admin app does not import the visitor form.',
	},
	...[ 'components', 'frontend/components' ].flatMap( root => [
		{
			target: folders( `${ root }/atoms` ),
			from: folders( `${ root }/molecules`, `${ root }/organisms` ),
			message: 'Atoms do not import molecules or organisms.',
		},
		{
			target: folders( `${ root }/molecules` ),
			from: folders( `${ root }/organisms` ),
			message: 'Molecules do not import organisms.',
		},
	] ),
];

module.exports = {
	root: true,
	extends: [
		'plugin:@wordpress/eslint-plugin/recommended',
	],
	parserOptions: {
		requireConfigFile: false,
		project: './tsconfig.json',
		tsconfigRootDir: '.',
	},
	settings: {
		'import/resolver': {
			typescript: {
				project: './tsconfig.json',
			},
		},
	},
	rules: {
		'no-console': 'warn',
		yoda: [
			'error',
			'never',
		],
		'@wordpress/no-unsafe-wp-apis': 'warn',
		'import/no-restricted-paths': [
			'error',
			{
				zones,
			},
		],
		'import/no-unresolved': 'off',
	},
	overrides: [
		{
			files: [
				'**/*.ts',
				'**/*.tsx',
			],
			parser: '@typescript-eslint/parser',
			plugins: [
				'@typescript-eslint',
			],
			rules: {
				'no-unused-vars': 'off',
				'@typescript-eslint/no-unused-vars': [
					'warn',
					{
						argsIgnorePattern: '^_',
					},
				],
				'@typescript-eslint/no-explicit-any': 'warn',
			},
		},
		{
			files: [
				'resources/js/components/**/*.tsx',
				'resources/js/layout/**/*.tsx',
			],
			rules: {
				'react/forbid-dom-props': [
					'error',
					{
						forbid: [
							{
								propName: 'style',
								message: 'Use token-backed classes; pass a dynamic value as a CSS custom property behind an eslint-disable comment marked -- dynamic.',
							},
						],
					},
				],
			},
		},
	],
	ignorePatterns: [
		'node_modules/',
		'*.config.js',
		'*.config.ts',
	],
};
