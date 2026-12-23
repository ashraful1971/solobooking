const defaultConfig = require('@wordpress/scripts/config/webpack.config')
const CopyWebpackPlugin = require('copy-webpack-plugin')
const path = require('path')

module.exports = {
    ...defaultConfig,
    entry: {
        // Keyed entry names control output filenames — PHP enqueues build/index.js & build/frontend.js
        index:    path.resolve(__dirname, 'resources/js/index.tsx'),
        frontend: path.resolve(__dirname, 'resources/js/frontend/frontend.tsx'),
        // Document-scope @font-face for the admin app and the visitor form (Support\Fonts).
        fonts:    path.resolve(__dirname, 'resources/js/design-system/fonts.css'),
        'blocks/booking-form/index': path.resolve(__dirname, 'resources/js/blocks/booking-form/index.tsx'),
    },
    output: {
        ...defaultConfig.output,
        path: path.resolve(__dirname, 'build'),
    },
    plugins: [
        ...defaultConfig.plugins,
        // Font licences ship next to the font files.
        new CopyWebpackPlugin({
            patterns: [{ from: path.resolve(__dirname, 'resources/js/design-system/fonts/*-LICENSE.txt'), to: 'fonts/[name][ext]' }],
        }),
    ],
    resolve: {
        ...defaultConfig.resolve,
        alias: {
            '@': path.resolve(__dirname, 'resources/js'),
        },
    },
}
