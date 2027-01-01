const { dirname, resolve } = require('node:path')

// Run the installed CLI in this process so arguments and shutdown signals reach Next directly.
process.env.PORT ||= String(require('../../app.json').webPort)
const manifest = require.resolve('next/package.json')
process.argv[1] = resolve(dirname(manifest), require(manifest).bin.next)
require(process.argv[1])
