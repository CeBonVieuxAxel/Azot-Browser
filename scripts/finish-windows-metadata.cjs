const fs = require('node:fs/promises');
const path = require('node:path');
const { NtExecutable, NtExecutableResource, Resource } = require('resedit');

// electron-builder sets FileDescription to productName when editing Windows resources.
module.exports = async function finishMetadata({ appOutDir, packager, electronPlatformName }) {
  if (electronPlatformName !== 'win32') return;
  const file = path.join(appOutDir, 'Azot.exe');
  const executable = NtExecutable.from(await fs.readFile(file), { ignoreCert: true });
  const resources = NtExecutableResource.from(executable);
  for (const info of Resource.VersionInfo.fromEntries(resources.entries)) {
    for (const language of info.getAllLanguagesForStringValues()) {
      info.setStringValues(language, { FileDescription: 'Azot Browser' });
    }
    info.outputToResourceEntries(resources.entries);
  }
  resources.outputResource(executable);
  await fs.writeFile(file, Buffer.from(executable.generate()));
  // Resource editing invalidates the first signature. Sign the final bytes if configured.
  await packager.signIf(file);
};
