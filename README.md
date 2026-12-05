# Barnes Playbook

A two tab app for handing rugby sessions to the other coaches.

- **Database** — every session you have stored: name, optional YouTube link,
  description, and a drawn pitch layout.
- **Sessions** — those sessions placed on dates, so the coaches helping out can
  see what is on tonight, next week, and what you did last week.

Expo SDK 55 / React Native 0.83, iOS first, no accounts, no login.

## Run it

**The project must live at a path with no spaces.** React Native 0.83's
prebuilt-core script builds a `file://` URL from the Pods path with Ruby's
`URI::File.build`, which throws on spaces; CocoaPods swallows that and reports
`React-Core-prebuilt ... Missing required attribute 'source'`. So not inside
`Barnes U12s/` — somewhere like `~/Developer/BarnesRugby`.

```bash
cd ~/Developer/BarnesRugby
npm install
npx expo run:ios          # builds a dev client and opens the simulator
```

`npx expo run:ios` is required rather than Expo Go, because the app uses native
tabs, SF Symbols and SQLite. Build with **Xcode 26 or newer** to get the iOS 26
Liquid Glass tab bar — on older SDKs the same code falls back to a standard tab
bar.

On first launch the database seeds itself with four U12 sessions and puts a few
of them on the agenda, so nothing is an empty shell.

## DeviceHub / Xcode 27

The checked-in `ios/` project includes scene lifecycle support for iOS 27.
Do not run `expo prebuild --clean` without preserving these native changes;
the existing `beta` lane also runs that command.

After installing JavaScript dependencies, run `cd ios && pod install && cd ..`
to regenerate the native component registry. Start Metro with
`npm start -- --localhost --port 8081`.

Expo SDK 55's CLI expects the older Simulator app name. With DeviceHub, open
an iPhone simulator there, then build and launch directly:

```bash
xcodebuild -workspace ios/BarnesPlaybook.xcworkspace \
  -scheme BarnesPlaybook -configuration Debug -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -derivedDataPath /tmp/barnesrugby-build \
  IPHONEOS_DEPLOYMENT_TARGET=16.0 build
xcrun simctl install booted /tmp/barnesrugby-build/Build/Products/Debug-iphonesimulator/BarnesPlaybook.app
xcrun simctl launch booted com.joeli.barnesplaybook
```

## Where things are

```
app/
  _layout.tsx                    root stack + theme
  index.tsx                      redirect to the first tab
  (tabs)/_layout.tsx             native tabs + the "Tonight" accessory above the tab bar
  (tabs)/database/index.tsx      tab 1 — searchable list of every session
  (tabs)/agenda/index.tsx        tab 2 — coming up / been and gone
  session/[id].tsx               one session: layout, description, video
  edit.tsx                       new or edit session (modal)
  pitch.tsx                      full screen X's and O's editor
  schedule.tsx                   put a session on a date (modal)
src/
  types.ts                       Session, Scheduled, Layout
  config.ts                      the storage switch
  db.local.ts                    SQLite
  db.remote.ts                   Supabase over plain fetch
  db.ts                          picks one
  store.ts                       tiny store, no state library
  seed.ts                        the four starter sessions
  components/Pitch.tsx           read-only pitch
  components/PitchEditor.tsx     the drawing tool
  components/ui.tsx              rows, cards, buttons
schema.sql                       run this in Supabase when you want to share
```

## The pitch editor

Tap to place, drag to move. Pick Run or Pass then draw a line — both get an
arrow head, a pass is dashed. Erase deletes whatever you tap. Undo goes back
twenty steps. Everything is stored as normalised 0–1 coordinates, so the same
layout renders as a 66pt thumbnail in a list row and full width on the session
screen.

## Going shared

Right now everything lives in a SQLite file on the phone, so each coach has
their own copy. To put every coach on the same data:

1. Create a Supabase project.
2. Run `schema.sql` in the SQL editor.
3. In `src/config.ts` set `USE_SUPABASE = true` and fill in the URL and anon key.

Nothing else changes — both adapters implement the same `Repo` interface and
the screens never know which one is in use. There is no auth, so anyone with
the app can read and write everything: keep it to coaching content, nothing
about individual children.

## Ship to TestFlight

One-time: make sure Xcode → Settings → Accounts has your Apple ID, and create the
app in App Store Connect (My Apps → + → iOS, bundle id `com.joeli.barnesplaybook`,
name "Barnes Playbook"). Then:

```bash
npm run beta
```

That regenerates `ios/` from `app.json`, stamps a timestamp build number, archives
a Release build with automatic signing, and uploads it. First run will ask for
your Apple ID and a 2FA code; to avoid that, put an App Store Connect API key in
`ASC_KEY_ID` / `ASC_ISSUER_ID` / `ASC_KEY_PATH` (see `fastlane/Fastfile`).

Processing takes ~10 minutes on Apple's side, then the build appears in
TestFlight on your phone.

**After a TestFlight build, the next dev build may fail to link** with
`Undefined symbols: facebook::react::Sealable::Sealable()`. The Release
archive leaves the Release React Native core in `ios/Pods`, and the Debug
build needs the Debug one. Fix:

```bash
npm run ios:clean
```
