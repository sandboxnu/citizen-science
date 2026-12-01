// Picks the simulator runtime and device type for `npm run dev`, from `xcrun simctl list runtimes -j` on stdin.
// Prints "<runtime id> <version> <reaches emulator: yes|no> <device type id> <device type name>", or nothing if no
// iOS runtime is installed.
//
// iOS 26.5+ can't reach the local Firestore emulator (firebase-ios-sdk#16406), so the order is: 26.1 (what the
// team tests on), then the newest installed version below 26.5, then the newest installed version.
const { runtimes } = JSON.parse(require('fs').readFileSync(0, 'utf8'));

const parts = (version) => version.split('.').map(Number);
const compare = (a, b) => {
  const [x, y] = [parts(a.version), parts(b.version)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  }
  return 0;
};
const reachesEmulator = (runtime) => compare(runtime, { version: '26.5' }) < 0;

const ios = runtimes.filter((r) => r.isAvailable && r.platform === 'iOS').sort(compare);
const runtime =
  ios.find((r) => r.version === '26.1') ?? ios.filter(reachesEmulator).at(-1) ?? ios.at(-1);

if (runtime) {
  // iPhone 17 Pro if this runtime has it, else the newest iPhone Pro it supports, else any iPhone.
  const iphones = (runtime.supportedDeviceTypes ?? []).filter((d) => /^iPhone \d+/.test(d.name));
  const generation = (d) => Number(/^iPhone (\d+)/.exec(d.name)[1]);
  const newest = (list) => list.sort((a, b) => generation(a) - generation(b)).at(-1);
  const device =
    iphones.find((d) => d.name === 'iPhone 17 Pro') ??
    newest(iphones.filter((d) => / Pro$/.test(d.name))) ??
    newest(iphones);
  if (device) {
    console.log(runtime.identifier, runtime.version, reachesEmulator(runtime) ? 'yes' : 'no', device.identifier, device.name);
  }
}
