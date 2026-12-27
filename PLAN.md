# FORMANT BEAST · WEB
Only the browser instrument is in scope. Work sequentially on web/formant-beast.
Owner authorizes tested static releases via gh-pages only. No merge to main.

- [x] Architecture — versioned JSON patches, full-rate AudioWorklet, bounded 12 voices, block-rate coefficients, shared vowel bank and native effects. Measure render time against audio duration including chord bursts.
- [x] Engine — 8 voiced FM + 8 filtered noise operators with independent ADSR, routing, interpolated vowel peaks, sequencer, register switching, LFO, filter, chorus and reverb.
- [x] Instrument — 128 original sounds, both dice and undo, local storage and JSON, MIDI Learn, multitouch, WAV and responsive controls.
- [x] Verify audio, MIDI and UI, document evidence and limitations, publish isolated static files and verify public playback.
- [x] Correct WAV header and verify stereo decoding, tuning, all isolated operators and parameter effects.

## Alpine Edition · WEB
- [x] WP1–4 Local phonetic model, per-voice envelope, chord-aware syllables and DE/EN editing. Develop controls alongside each mode.
- [x] WP5–8 Automatic/manual registers, drones, robot rhythms and additional presets. Preserve original bank.
- [x] WP9–10 Alpine shell, responsive expert controls and interactive A/B teaching.
- [x] WP11 Inspect screenshots for each package, exercise controls, measure polyphonic stress, retest legacy features and verify public Pages build.
- [x] Local Chromium and Node verification, including open-menu contrast, live editing, all A/B examples and original program equality.

## Attack hiss · WEB
- [x] Isolate speech noise paths against c425da4. Check 50 ms onsets, note reuse, overlapping tails, plosives and consonant preservation.
- [x] Correct only the singing vowel breath peak and P excitation. Run paired DSP and complete browser regressions.
- [x] Verify public gh-pages asset and browser audio.
- [x] Attack-only Pages run 52121650519 succeeded. Reproduce the additional Vox / Haut V release report on that build, then verify both fixes together.
- [x] Compare AH to V release under NOTE with English I love you, coda enabled, 35 ms morph and 680 ms release. Preserve the voiced path and other final consonants.

## H aspiration · WEB
- [x] Reproduce H hiss, separate aspiration from direct frication and compare H, HO, O, SCH O and H releases against e2cd05e.
- [ ] Verify the updated AudioWorklet on Pages.
