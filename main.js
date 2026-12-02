const path = require('node:path');
const { app } = require('electron');

app.setName('Azot');
app.setAppUserModelId('com.axellefebvre.azot');
require('./src/main/index')(path.join(__dirname, 'build/icon.ico'));
