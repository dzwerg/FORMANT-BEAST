# FORMANT BEAST – development plan

## Goal
An original playable vocal/formant and FM synthesizer by DATENZWERGS EDELSCHROTT, inspired by the synthesis principles of the Yamaha FS1R, not a clone of its firmware, presets or interface.

Target platforms: Web, desktop VST3 (Windows/macOS/Linux), Akai MPC standalone VST (ARM32/ARM64). No additional target without approval.

- [ ] WP01: Research voice/formant synthesis; define shared patch format, DSP architecture and resource budgets. Evaluate efficient voiced/FM and unvoiced/noise operator paths, targeting up to eight of each where practical.
- [ ] WP02: Prototype the original engine: excitation, resonant formants, vowel morphing, FM routing, envelopes and MIDI; test audio, release and numerical stability.
- [ ] WP03: Develop an original formant sequencer, expressive vocal textures and a JODEL mode with controllable register/vowel transitions. Add musical and CHAOS randomizers with varied playable output.
- [ ] WP04: Playable touch-friendly web instrument with MIDI, keyboard and preset selection. Test desktop and tablet layouts and audio lifecycle.
- [ ] WP05: Implement desktop VST3 and state recall using the shared DSP/patch contract.
- [ ] WP06: Implement MPC standalone adapter and ARM32/ARM64 builds. Profile early on ARM; preserve full-rate sound unless approved otherwise. Real Live II testing by owner.
- [ ] WP07: Original diverse presets; test and prepare platform downloads and documentation. No release without owner approval.

Use the FYUB DX-1 project as a reference for testing and platform packaging, not as permission to alter it. Measure the DSP early and distinguish emulated/desktop data from physical device evidence. No hardware claims without testing.
