// Run in the project folder:   node setup-packaging.js
// Safe to run again whenever you change the three settings below.
// It updates package.json (your dependencies stay as they are) and the name inside main.js.
const fs = require('fs');

// ---------- change these ----------
const APP_NAME = 'My Own Personal Calendar By Me';        // the name people see: About page, installer, Start menu, shortcut
const AUTHOR = 'Marko';          // your name; shown in the program's file properties
const APP_ID = 'com.personalcalendar.app';   // an id Windows uses to recognise the app; pick it once, before you share it
// ----------------------------------

const fileSafe = APP_NAME.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');   // for the installer's file name

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.name = pkg.name || 'calendar-widget';          // keep this name as it is
pkg.productName = APP_NAME;
pkg.version = pkg.version || '1.0.0';              // shown in Settings -> About; raise it for every update
pkg.description = 'A calendar that lives on your desktop.';
pkg.author = AUTHOR;
pkg.main = 'main.js';
pkg.scripts = {
  ...(pkg.scripts || {}),
  start: 'electron .',
  pack: 'electron-builder --win --dir',            // quick test build (a folder, no installer)
  dist: 'electron-builder --win',                  // the installer and the portable .exe
};
pkg.build = {
  appId: APP_ID,
  productName: APP_NAME,
  directories: { output: 'dist' },
  files: ['*.js', '!setup-packaging.js', '*.html', '*.css', 'icon.ico', 'package.json'],
  win: {
    icon: 'icon.ico',
    target: [
      { target: 'nsis', arch: ['x64'] },
      { target: 'portable', arch: ['x64'] },
    ],
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    deleteAppDataOnUninstall: false,               // uninstalling keeps your notes
    shortcutName: APP_NAME,
    artifactName: fileSafe + '-Setup-${version}.${ext}',
  },
  portable: {
    artifactName: fileSafe + '-Portable-${version}.${ext}',
  },
};
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');

// the name shown in the About page, window titles and the tray tooltip lives in main.js
if (fs.existsSync('main.js')) {
  const source = fs.readFileSync('main.js', 'utf8');
  const escaped = APP_NAME.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const updated = source.replace(/const APP_NAME = '(?:[^'\\]|\\.)*';/, () => `const APP_NAME = '${escaped}';`);
  if (updated !== source) fs.writeFileSync('main.js', updated);
}

console.log(`Ready: "${APP_NAME}" by ${AUTHOR}, version ${pkg.version}.`);