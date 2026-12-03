const path = require('path');
const { app } = require('electron');
app.setAppUserModelId('com.azot.browser');

// The packaged application has one Electron runtime. These flags route it to
// the compact installer without starting browser services or WebContentsViews.
if (process.argv.includes('--azot-installer') || process.argv.includes('--uninstall')) {
  require(path.join(__dirname, '..', '..', 'installer', 'main.js'));
} else {
  require('./index');
}
