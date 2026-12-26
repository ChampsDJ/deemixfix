const fs = require('fs')

module.exports = () => {
  try {
    fs.rmSync(process.env.DEEMIX_DATA_DIR, { recursive: true, force: true, maxRetries: 5 })
  } catch (e) {
    // Windows doesn't delete a log file that is still open; it's only a temporary folder
  }
}
