// Picks the simulator runtime and device type for the app, from `xcrun simctl list runtimes -j` on stdin.
// Prints "<runtime id> <version> <status> <device type id> <device type name>", or nothing if no usable iOS runtime
// is installed. <status> is one of:
//   ok       iOS 18 up to 26.4, or 27 and later
//   too-old  iOS 16.4 to 17.x: the app runs (16.4 is its minimum), but the team supports 18+
// It picks the newest "ok" runtime, else the newest "too-old" one. Below 16.4 the app can't install, and on 26.5 to
// 26.x it can't reach the local Firestore emulator (firebase-ios-sdk#16406), so nothing loads; those are never used.
//
// With --booted, it reads `xcrun simctl list -j` instead and prints "<udid> <version> <device name>" for a booted
// iPhone simulator on an "ok" runtime (the newest, if several are booted), or nothing if there isn't one.
const { runtimes, devices } = JSON.parse(require('fs').readFileSync(0, 'utf8'));

const parts = (version) => version.split('.').map(Number);
const compareVersions = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  }
  return 0;
};
const status = ({ version }) => (compareVersions(version, '18') < 0 ? 'too-old' : 'ok');

const ios = runtimes
  .filter(
    (r) =>
      r.isAvailable &&
      r.platform === 'iOS' &&
      compareVersions(r.version, '16.4') >= 0 &&
      (compareVersions(r.version, '26.5') < 0 || compareVersions(r.version, '27') >= 0)
  )
  .sort((a, b) => compareVersions(a.version, b.version));

if (process.argv.includes('--booted')) {
  const booted = ios
    .filter((r) => status(r) === 'ok')
    .flatMap((r) =>
      (devices[r.identifier] ?? [])
        .filter((d) => d.state === 'Booted' && d.isAvailable && /\.iPhone-/.test(d.deviceTypeIdentifier))
        .map((d) => ({ ...d, version: r.version }))
    )
    .at(-1);
  if (booted) console.log(booted.udid, booted.version, booted.name);
  process.exit(0);
}
const runtime = ['ok', 'too-old']
  .map((wanted) => ios.filter((r) => status(r) === wanted).at(-1))
  .find(Boolean);

if (runtime) {
  // iPhone 17 Pro if this runtime has it, else the newest iPhone Pro it supports, else any iPhone.
  const iphones = (runtime.supportedDeviceTypes ?? []).filter((d) => /^iPhone \d+/.test(d.name));
  const generation = (d) => Number(/^iPhone (\d+)/.exec(d.name)[1]);
  const newest = (list) => list.sort((a, b) => generation(a) - generation(b)).at(-1);
  const device =
    iphones.find((d) => d.name === 'iPhone 17 Pro') ??
    newest(iphones.filter((d) => / Pro$/.test(d.name))) ??
    newest(iphones);
  if (device) console.log(runtime.identifier, runtime.version, status(runtime), device.identifier, device.name);
}
