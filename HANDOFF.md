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

## Attack hiss · paired regression
Baseline c425da4 matched gh-pages c359307. The original engine fails the new A envelope check. Even with phoneme hiss at zero, the eight unvoiced operators rose to full peak before decaying to small sustain values. The changing random stream and different patches vary the attack. Singing vowels now rise to the configured sustain level in the original attack time. This removes the transient component of the U envelopes during vowels. Voiced operators and their attack times are untouched.

P is unvoiced, so muting U in the test did not change its first 50 ms. Its wide noise skirt came from a single resonance, followed by retuning the remaining burst from 1300 to 3000 Hz on entry to AU. A dedicated pair of per-voice lip resonances keeps that burst centered on P until it decays. Gain compensation preserves its body. No master filtering, GUI, factory data, randomizer or other runtime changes. No stale formant, glottal or previous fricative state found. SCH, P and CH steals matched clean I starts with aligned PRNG seeds. Tests use synthetic inputs, no field recording or human intelligibility score.

Reproduce with Node 24 in the repository root

    before=$(mktemp -d)
    git archive c425da4:web | tar -xC "$before"
    node attack.mjs "$before/engine.js"

Standalone node attack.mjs also runs without an archive. 120 attacks each for 20 vowels and diphthongs, 48 kHz, six pitches, four velocities and four carrier attacks. Subtract the same render with negligible U gain to isolate stochastic breath from harmonics, then measure above 4 kHz with an offline FIR. Mean energy per vowel fell by at least 20.13 dB. Peak residual after velocity normalization was -62.1 dBFS. 120 PAULCHEN pairs showed P HF -44.43 to -58.58 dBFS, total P RMS -32.76 to -32.62 dBFS, isolated P to AU tail HF down 22.90 dB. CH matched exactly. All 22 other consonant and 128 legacy program attack checks, settled vowel and dry glottal null checks passed. Rapid four-note bursts with long releases and steals at 44.1/48 kHz passed. node test.mjs, vocal.mjs, browser.cjs, alpine.cjs and teacher.cjs all passed locally. Next verify deployment.

## Additional Note Off reproduction · Vox / Haut
Attack-only build 666418d published as 8cdee1c via 52121650519. The live Chromium release.cjs test correctly failed on this build. With the requested English "I love you" settings the output energy ratio of 2.5–8 kHz to <1.5 kHz during V was -0.30 dB. The prior U-operator fix did not address this. The generated sequence is EI / L AH V / J U. AH has no phoneme noise. At Note Off the former code drove the 4.1 kHz band toward 0.67 with a faster minimum smoothing rate than the voiced formant morph, keeping it excited throughout the 680 ms tail. The dry first 50 ms high-band level rose from -42.7 to -30.4 dBFS at MIDI 55 velocity 0.8. The formant transition itself was intact. The V friction now follows the morph toward a weaker target decaying with an 80 ms time constant. Only released V uses this path. Its dry 50 ms high band measured -44.7 dBFS with unchanged low-band level (-30.0 dBFS).

Reproduce with node release.cjs [URL] for Web Audio via mocked MIDI. For the paired engine test, archive 666418d:web as above and run node release.mjs with its engine.js path. 120 cases at 44.1/48 kHz, six pitches and four velocities. Minimum isolated noise energy reduction 24.55 dB, worst noise/voiced ratio -20.94 dB. Muting the noise path yielded bit-identical pitched tails before and after. F, S, SCH, CH and Z endings also matched sample for sample. The local browser test showed a high/low ratio below -16 dB with effects. This is software evidence, not a physical MIDI or human listening test.
Combined release candidate passed attack.mjs, release.mjs, release.cjs, test.mjs, vocal.mjs, browser.cjs, alpine.cjs and teacher.cjs.

## Combined attack and release correction · live
Development bc403b6 published on gh-pages 9b007e2, successful run 52122129876. Compared public engine.js?v=alpine1 byte for byte with the tested engine. The only deployed change from c359307 is web/engine.js. Public Chromium release.cjs passed with 14 V frames, correct AH and U and a -17.34 dB high/low ratio compared with -0.30 dB on 8cdee1c. Public browser.cjs and alpine.cjs also passed. As before, isolated Chromium trust store for the environment proxy, MIDI simulated. Existing open tabs need to reload the worklet. No merge to main.

## H aspiration
At e2cd05e H used the direct fricative path with gain 0.7, bypassing the tract. On H → vowel the remaining noise was shifted from 1550 to 3000 Hz. Held H could also hiss across its entire release. Changed H alone to a per-voice breath source feeding the existing formants. Its level is interpolated independently and decays on key-up. No global filtering or note timing changes. Added H steal coverage. The legacy H equality assertion now checks reduced HF energy, with other consonants still checked for equality.

Archive e2cd05e:web and run node aspiration.mjs with the archived engine.js path. 960 onsets in Vox / Haut at 44.1/48 kHz, 120 per vowel, three velocities. Minimum per-vowel mean reduction in the 2.5–8 kHz band over 50 ms was 15.54 dB. Late release of isolated H and A H dropped about 30 dB in that band. O, SCH O, CH E N, P AU L, L AH V, FA and SA were unchanged in paired tests. node aspiration.cjs [URL] renders the actual worklet in Chromium. It failed on the previous Pages release, HO onset -32.49 dBFS, and passed locally at -41.78 dBFS with unchanged sustained O. Browser tests do not establish subjective intelligibility on hardware.
Local tests passed for aspiration, attack, release, vocals, engine, MIDI, UI, WAV and Teacher.
