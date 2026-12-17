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

## With the Xcode MCP Server

When Xcode's MCP server is connected, prefer it to raw `xcodebuild` for building and testing: its results are structured, so failures come back as test names and file locations rather than log text. Find its tools by what they do, since the prefix depends on how the server was registered, and open the project first (`XcodeListWorkspaces` or `XcodeOpenWorkspace`).

- `GetTestList` lists the active test plan's tests; `RunSomeTests` runs the ones a change touches, and `RunAllTests` the whole plan
- `BuildProject` builds, and `GetBuildLog` filters the last build's log by severity or file
- `XcodeListRunDestinations` shows the simulators the scheme can use. Switching the run destination changes it in the user's Xcode too, so say which one you picked

These tools use the scheme's active run destination, so the device rules above still apply: pick an existing simulator, and boot or create one only as the rule allows. Without the server, use the `xcrun simctl` and `xcodebuild` commands on this page.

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
