# FORMANT BEAST · DATENZWERGS EDELSCHROTT

[Im Browser spielen](https://dzwerg.github.io/FORMANT-BEAST/)

**Start** — Lautstärke niedrig einstellen und eine Taste antippen. Alternativ AUDIO ON drücken und auf der Computertastatur mit A W S E D F T G Y H U J K spielen. Die Tasten entsprechen den physischen Positionen eines US-Layouts. Auf deutschen Tastaturen liegt Y hier auf Z. Die Tasten − und + verschieben die Oktave. STOP lässt aktive Stimmen ausklingen.

**Klangwahl** — Auf den Namen im Display tippen oder mit den Pfeilen wechseln. Acht Familien mit je 16 deterministisch erzeugten, eigens abgestimmten Klängen stehen zur Wahl. Vox, Choir und Cloud betonen Vokale, Chöre und Flächen. Bass, Lead und Pluck eignen sich für rhythmisches Spiel. Yodel und Motion nutzen die Register- und Vokalsequenzen. Helle Würfel erzeugen Variationen innerhalb der Familien. Der rote Würfel wählt auch extreme Werte. ↶ geht bis zu 30 Schritte zurück.

**Klangformung**

- VOICE mischt die glottale Anregung des ersten Trägers mit FM. Breath regelt die acht Rauschbänder. Vowel fährt kontinuierlich durch A, E, I, O und U. Formant blendet die vier Resonanzen ein. Vocal tract skaliert ihre Frequenzen.
- OPERATORS gruppiert V1–V8 in vier Zweierketten, zwei Viererketten, eine Achterkette oder acht parallele Träger. Höhere Nummern modulieren jeweils die vorhergehende Nummer innerhalb einer Kette. Für U1–U8 bestimmt Band die Mittenfrequenz in Einheiten von 460 Hz. Jeder Operator hat eigene Pegel- und ADSR-Regler. Zeiten in Sekunden.
- SEQUENCE schaltet die Vokale im Achtelraster um. Antippen eines Schritts wählt den nächsten Vokal. Die Sequenz läuft unabhängig vom Anschlag. Eine Note halten, um den Verlauf zu hören.
- JODEL MODE wechselt zwischen Brust- und Kopfregister. Switch bestimmt die Wechselrate. Head mix steuert die Aufhellung und den Anteil des in Halbtönen eingestellten Intervalls.
- FX / LFO bündelt Tiefpass, Stereo-Chorus, synthetischen Faltungshall und Modulation von Tonhöhe und Vokal.

**Daten** — SAVE legt eine lokale Kopie im aktuellen Browser ab. EXPORT sichert den aktuellen Klang als JSON. IMPORT lädt eine solche Datei zur Bearbeitung. Danach SAVE zum Behalten drücken. WAV startet die Stereoaufnahme nach den Effekten, REC beendet sie und lädt die 16-Bit-Datei herunter. Die Aufnahme bleibt bis dahin im Arbeitsspeicher, bei 48 kHz etwa 11 MiB pro Minute.

**MIDI** — MIDI aktivieren und Browserzugriff erlauben. Alle Eingänge spielen Note On/Off und Pitch Bend (±2 Halbtöne). Für CC-Zuordnung LEARN drücken, einen Synth-Regler berühren und den Hardware-Regler bewegen. Zuweisungen gelten kanalübergreifend und werden lokal gespeichert. CC 120 und 123 lösen STOP aus. Web MIDI ist browserabhängig. Auf Geräten ohne Web MIDI bleiben die Bildschirmtasten verfügbar.

## Entwicklung

Nur WEB. Kein Build und keine externen Laufzeitpakete. HTTPS oder localhost für AudioWorklet. Im Projektordner mit Node 24 und Python 3 testen.

```sh
python3 -m http.server 8210 -d web
# In zweiter Shell
node test.mjs
# Playwright als Testabhängigkeit, Chromium-Pfad ggf. mit CHROME setzen
node browser.cjs
node browser.cjs https://dzwerg.github.io/FORMANT-BEAST/
```

Der AudioWorklet-Kern verwendet zwölf vorab angelegte Stimmen, eine Sinustabelle, Koeffizienten pro Block, interpolierte Hüllkurven und eine gemeinsame Formantbank. Bei Überlastung des Stimmenpools werden zuerst ausklingende, dann die ältesten Stimmen ersetzt. Die Tests messen den Kern ohne Browser-Effekte. Details und Grenzen in HANDOFF.md.

Nur der Inhalt von web/ wird über gh-pages veröffentlicht. Die Lizenzentscheidung steht aus. Eigene Synthese, Patches und Grafik ohne Herstellerdaten.
