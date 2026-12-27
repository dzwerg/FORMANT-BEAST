# FORMANT BEAST · WEB
Only the browser instrument is in scope. Work sequentially on web/formant-beast.
Owner authorizes tested static releases via gh-pages only. No merge to main.

- [x] Architecture — versioned JSON patches, full-rate AudioWorklet, bounded 12 voices, block-rate coefficients, shared vowel bank and native effects. Measure render time against audio duration including chord bursts.
- [x] Engine — 8 voiced FM + 8 filtered noise operators with independent ADSR, routing, interpolated vowel peaks, sequencer, register switching, LFO, filter, chorus and reverb.
- [x] Instrument — 128 original sounds, both dice and undo, local storage and JSON, MIDI Learn, multitouch, WAV and responsive controls.
- [ ] Verify audio, MIDI and UI, document evidence and limitations, publish isolated static files and verify public playback.
- [x] Correct WAV header and verify stereo decoding, tuning, all isolated operators and parameter effects.
