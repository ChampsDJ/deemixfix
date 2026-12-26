const fs = require('fs')
const os = require('os')
const path = require('path')

// Settings, queue and logs go to a folder of their own, not to those of the installed app
module.exports = () => {
  process.env.DEEMIX_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'deemix-tests-')) + path.sep
}
