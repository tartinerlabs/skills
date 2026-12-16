---
title: Shared Simulators and Emulators
impact: MEDIUM
tags: simulator, emulator, devices, ios, android
---

**Rule**: Run on a simulator or emulator that already exists. Ask the user before creating or deleting one.

Simulators and emulators live on the machine, not in the project. Other sessions, other agents, and the developer use the same ones, and they keep apps, sign-ins, settings, and test data the owner may rely on.

### Use an Existing Device

List what exists and what is running ([Apple](../references/apple-simulator.md) · [Android](../references/android-emulator.md)), then pick in this order:

1. **One the project already names**: a device in its test plan, scheme, CI config, or Gradle managed devices
2. **One that is shut down** and matches the OS version and device class the test needs
3. **One that is running but idle**, when you can tell nothing else is driving it

A device that is running and in use belongs to whoever started it. Do not shut it down, erase it, reinstall its app, or change its settings, locale, or appearance to suit your run. Leave every device as you found it: shut down one you booted, and leave running one that was already running.

### Ask Before Adding or Removing

When no existing device fits, because every match is in use, none has the OS version or device class the test needs, or the test needs a clean state, stop and ask the user. Say why none fits and what you would create (device, OS version, name), and create it only on their yes. Downloading a missing runtime or system image is part of the same question, since it is a large download.

Deleting a device needs the same yes, including one you created earlier in the session: the user may want to keep it. Name the device you would delete and ask. Never run a command that deletes or erases more than one named device, such as deleting every unavailable simulator, erasing all simulators, or force-creating a device over an existing name.

### Why This Matters

Taking over a device someone else is using breaks their run in ways that look like flaky tests, and erasing one destroys state they set up by hand. Creating devices unasked fills the disk with gigabytes the user never chose to spend, and deleting one unasked can remove a device they meant to keep. Using what exists, and asking before changing the set of devices, keeps the machine the way the user arranged it.

### Alternatives

When a project manages its own devices, follow it: an Xcode test plan, a CI job that creates and destroys its devices, or Gradle managed devices, which create, run, and remove their emulators for each run. Running those is using the project's setup, not adding a device, so it needs no separate question. A user who has said to create or remove devices freely for this work has already answered.
