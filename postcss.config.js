const path = require('path')

module.exports = {
    plugins: {
        // Look for class names in the UI only, not in the PHP, docs or tests next to it.
        '@tailwindcss/postcss': { base: path.resolve(__dirname, 'resources/js') },
    },
}
