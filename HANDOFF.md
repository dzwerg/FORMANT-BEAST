# WEB · architecture
Started from sole remote branch main. Read DX-1 work/wp01 handoff for dice, undo and rapid chord stress context. No source or assets reused. License pending owner decision.
Next implement and measure the engine. Only gh-pages publication approved.

## Web candidate 1
Engine, patches, UI and tests implemented. node test.mjs passed, 128 patches RMS 0.031–0.196, core Node render/audio ~0.066 at 44.1/48 kHz on cloud CPU, excluding browser and FX. node browser.cjs passed in Chromium with mock MIDI CC and notes, simultaneous touch, preset round trip, WAV peak 8491, layouts 390/820/1280. No physical device testing. Next deploy web subtree only and verify Pages.

## Web candidate 2
Pages auto-enabled on first gh-pages push. Build 52039774522 succeeded. Found the initial WAV header overwrote the data identifier. Corrected field widths, added browser decode, tablet landscape CSS, cheaper CC updates and isolated operator tests. Chromium decoded stereo, peak 7142. All Node tests passed again. Verify replacement deployment publicly. No third-party runtime dependencies. Prettier used only for formatting.

## Public verification
Development source 3252b7e, Pages 2212b2e, run 52039935394 success. https://dzwerg.github.io/FORMANT-BEAST/ returned HTTP 200. All seven public files matched web/ via curl with standard TLS checks and cmp. Cloud Chromium reported ERR_CERT_AUTHORITY_INVALID on this network. Used a temporary isolated ignoreHTTPSErrors context for live UI testing only. No exception in product or checked-in tests. The first remote run exposed a race in the test while waiting for AudioWorklet. Wait explicitly for the MIDI handler now. Live Chromium passed with mock MIDI, stereo WAV peak 8028 and decoded successfully. Local rerun passed with peak 7921. README documents operation, storage, DSP limits and test commands. main unchanged at fc23263. No other targets. No hardware MIDI, physical iPad or human listening evaluation. License remains undecided.

## Alpine start
Fetched all three branches. Continue 31dc648, main fc23263 untouched. Reviewed klausbrave/yodel-studio and jamesondh/chimera-vocal-synth READMEs. CHIMERA separates glottal source and branched airway with timed speech gestures. Yodel Studio pairs syllables with register events and shortens consonants for speed. Use independent source/tract controls, syllable timing and head posture with existing FM and resonators. No copied code, arrangements or assets. Next implement local articulation and corresponding UI.

## Alpine candidate
Implemented independent tract, glides, breath and bursts, ADSR, local DE/EN transcription, grouped attacks, release endings, clocks, manual/automatic jodel, mantra, robot and 12 new patches. All 140 patches, isolated operators, speech inventory, held and overlapping voices, note groups and mode tests pass. Fixed cursor reset when patch is mutated. Node 12 singers with tails measured render/audio 0.061 at 44.1 kHz and 0.065 at 48 kHz. Browser MIDI, WAV and touch regression passed. Inspected Chromium captures of ADSR, German sequence, robot, yodel, mantra, Teacher, mobile and both open menus. Fixed mobile wrap and lesson width. Native Safari menu fallback untested. Next exercise all 12 Teacher A/B pairs through real browser audio, refine controls, document and publish.

## Alpine release candidate
All five test commands in README passed locally. Chromium tested MIDI mock chords, step edits, MIDI Learn on speech controls, export/import, 24 audible Teacher cases (12 A/B pairs with distinct spectra and release tails), WAV, touch and screenshots. Open menus measured minimum 9.95:1. Verified factory[0..127] by deep equality against 31dc648. Retested 43 phonemes and stable 12-voice stress at 44.1/48 kHz, render/audio 0.074/0.071 in Node excluding host FX. Live phoneme indicator and independent release tested with engine checks. No quality scaling. No Safari, physical MIDI device, iPad or human intelligibility testing. Heuristic pronunciation can be edited. Next check Pages public response and browser.

## Alpine Edition · live
3461255 published as gh-pages c359307 via successful run 52117680828. All eight public assets at https://dzwerg.github.io/FORMANT-BEAST/ compared byte for byte with web/. Ran browser.cjs, alpine.cjs and teacher.cjs against the public URL in Chromium using a temporary HOME with the cloud environment's system proxy CA in the temporary NSS database. TLS checks enabled. WAV peak 8573, menus 9.95:1, live syllable and MIDI mock tests passed, all 24 Teacher examples produced nonzero audio and all A/B comparisons passed. No edits to main or native targets. Limitations as above.
