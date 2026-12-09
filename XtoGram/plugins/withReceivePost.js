const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

module.exports = function withReceivePost(config) {
  config = withAndroidManifest(config, mod => {
    const app = mod.modResults.manifest.application[0];
    const name = '.ReceivePostActivity';
    app.activity = (app.activity || []).filter(activity => activity.$['android:name'] !== name);
    app.activity.push({
      $: { 'android:name': name, 'android:exported': 'true', 'android:theme': '@android:style/Theme.NoDisplay' },
      'intent-filter': [{
        action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
        category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
        data: [{ $: { 'android:mimeType': 'text/plain' } }],
      }],
    });
    return mod;
  });
  return withDangerousMod(config, ['android', async mod => {
    const appPackage = mod.android.package;
    const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java', ...appPackage.split('.'));
    await fs.mkdir(dir, { recursive: true });
    const source = await fs.readFile(path.join(__dirname, 'ReceivePostActivity.java'), 'utf8');
    await fs.writeFile(path.join(dir, 'ReceivePostActivity.java'), source.replace('package threadtile.plugin;', 'package ' + appPackage + ';'));
    return mod;
  }]);
};
