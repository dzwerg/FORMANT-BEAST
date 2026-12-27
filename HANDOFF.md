# WEB · architecture
Started from sole remote branch main. Read DX-1 work/wp01 handoff for dice, undo and rapid chord stress context. No source or assets reused. License pending owner decision.
Next implement and measure the engine. Only gh-pages publication approved.

## Web candidate 1
Engine, patches, UI and tests implemented. node test.mjs passed, 128 patches RMS 0.031–0.196, core Node render/audio ~0.066 at 44.1/48 kHz on cloud CPU, excluding browser and FX. node browser.cjs passed in Chromium with mock MIDI CC and notes, simultaneous touch, preset round trip, WAV peak 8491, layouts 390/820/1280. No physical device testing. Next deploy web subtree only and verify Pages.
