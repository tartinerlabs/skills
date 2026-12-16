# Android Emulators

Commands for [rules/shared-devices.md](../rules/shared-devices.md) with the Android SDK tools: `emulator` (in `<sdk>/emulator`), `adb` (in `<sdk>/platform-tools`) and `avdmanager` (in `<sdk>/cmdline-tools/latest/bin`). They may not be on `PATH`; look for the SDK in `ANDROID_HOME` before assuming they are missing.

## Find What Exists

```bash
emulator -list-avds              # every Android Virtual Device (AVD) on the machine
adb devices                      # what is running now, as serials such as emulator-5554
adb -s <serial> emu avd name     # which AVD a running emulator is
avdmanager list avd              # AVDs with their API level and system image
```

## Use an Existing Emulator

Start a shut-down AVD:

```bash
emulator -avd <name>
```

When the AVD is already running and you need a second instance of it, start it with `-read-only`. That allows several instances of one AVD and leaves its saved state untouched.

Point the tests at one emulator by its serial. Gradle's `connectedAndroidTest` otherwise runs on every connected device, including ones in use:

```bash
ANDROID_SERIAL=<serial> ./gradlew connectedAndroidTest
```

## Create an Emulator

Only after the user agrees (see the rule).

```bash
avdmanager create avd -n agent-test-pixel -k "system-images;android-<api>;google_apis;<abi>"
```

Use a system image that is already installed (`sdkmanager --list_installed` shows what is there). Installing one with `sdkmanager` is a large download; include it in the same question. Never pass `-f`: it overwrites an existing AVD with the same name.

## Stop and Delete

Stop an emulator only if you started it:

```bash
adb -s <serial> emu kill
```

Delete an AVD only after the user agrees, naming it:

```bash
avdmanager delete avd -n <name>
```
