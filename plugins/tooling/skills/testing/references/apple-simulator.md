# Apple Simulators

Commands for [rules/shared-devices.md](../rules/shared-devices.md) with `xcrun simctl`, which ships with Xcode. Every command takes a device's UDID; use it rather than its name, since names can repeat.

## Find What Exists

```bash
xcrun simctl list devices available   # every usable simulator, grouped by runtime, with its state
xcrun simctl list devices booted      # the ones running now
xcrun simctl list runtimes            # installed OS versions
xcrun simctl list devicetypes         # device models that can be created
```

Add `-j` for JSON output when choosing a device by script.

## Use an Existing Simulator

Point the build at the device by UDID, so it does not boot a different one:

```bash
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,id=<udid>'
```

`xcodebuild` boots a shut-down simulator itself. If you boot one by hand (`xcrun simctl boot <udid>`), note that you did, so you shut it down afterwards.

## Create a Simulator

Only after the user agrees (see the rule).

```bash
xcrun simctl create agent-test-iphone <device type id> <runtime id>
```

The command prints the new device's UDID. Without a runtime id it uses the newest compatible runtime. `xcrun simctl clone <udid> <new name>` copies an existing device, but only clone one that is shut down.

## Shut Down and Delete

Shut down a simulator only if you booted it:

```bash
xcrun simctl shutdown <udid>
```

Delete one only after the user agrees, naming the device:

```bash
xcrun simctl delete <udid>
```

Never run `xcrun simctl delete unavailable`, `xcrun simctl delete all` or `xcrun simctl erase all`: they reach devices that are not yours.
