const defaultConfig = require('@wordpress/scripts/config/webpack.config')
const path = require('path')

module.exports = {
    ...defaultConfig,
    entry: {
        // Keyed entry names control output filenames — PHP enqueues build/index.js & build/frontend.js
        index:    path.resolve(__dirname, 'src/index.tsx'),
        frontend: path.resolve(__dirname, 'src/frontend/frontend.tsx'),
        'blocks/booking-form/index': path.resolve(__dirname, 'src/blocks/booking-form/index.tsx'),
    },
    output: {
        ...defaultConfig.output,
        path: path.resolve(__dirname, '../build'),
    },
    resolve: {
        ...defaultConfig.resolve,
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
}