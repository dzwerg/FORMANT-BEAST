# FORMANT BEAST · DATENZWERGS EDELSCHROTT

[Im Browser spielen](https://dzwerg.github.io/FORMANT-BEAST/)

**Start** — Lautstärke niedrig einstellen und eine Taste antippen. Alternativ AUDIO ON drücken und auf der Computertastatur mit A W S E D F T G Y H U J K spielen. Die Tasten entsprechen den physischen Positionen eines US-Layouts. Auf deutschen Tastaturen liegt Y hier auf Z. Die Tasten − und + verschieben die Oktave. STOP lässt aktive Stimmen ausklingen.

**Klangwahl** — Auf den Namen im Display tippen oder mit den Pfeilen wechseln. Acht Familien mit je 16 deterministisch erzeugten, eigens abgestimmten Klängen stehen zur Wahl. Vox, Choir und Cloud betonen Vokale, Chöre und Flächen. Bass, Lead und Pluck eignen sich für rhythmisches Spiel. Yodel und Motion nutzen die Register- und Vokalsequenzen. Helle Würfel erzeugen Variationen innerhalb der Familien. Der rote Würfel wählt auch extreme Werte. ↶ geht bis zu 30 Schritte zurück.

**Klangformung**

- VOICE mischt die glottale Anregung des ersten Trägers mit FM. Breath regelt die acht Rauschbänder. Vowel fährt kontinuierlich durch A, E, I, O und U. Formant blendet die vier Resonanzen ein. Vocal tract skaliert ihre Frequenzen.
- OPERATORS gruppiert V1–V8 in vier Zweierketten, zwei Viererketten, eine Achterkette oder acht parallele Träger. Höhere Nummern modulieren jeweils die vorhergehende Nummer innerhalb einer Kette. Für U1–U8 bestimmt Band die Mittenfrequenz in Einheiten von 460 Hz. Jeder Operator hat eigene Pegel- und ADSR-Regler. Zeiten in Sekunden.
- SEQUENCE → VOWEL schaltet die Vokale im Achtelraster um. Antippen eines Schritts wählt den nächsten Vokal. Die Sequenz läuft unabhängig vom Anschlag. Eine Note halten, um den Verlauf zu hören.
- JODEL MODE wechselt zwischen Brust- und Kopfregister. Switch bestimmt die Wechselrate. Head mix steuert die Aufhellung und den Anteil des in Halbtönen eingestellten Intervalls.
- FX / LFO bündelt Tiefpass, Stereo-Chorus, synthetischen Faltungshall und Modulation von Tonhöhe und Vokal.

**Daten** — SAVE legt eine lokale Kopie im aktuellen Browser ab. EXPORT sichert den aktuellen Klang als JSON. IMPORT lädt eine solche Datei zur Bearbeitung. Danach SAVE zum Behalten drücken. WAV startet die Stereoaufnahme nach den Effekten, REC beendet sie und lädt die 16-Bit-Datei herunter. Die Aufnahme bleibt bis dahin im Arbeitsspeicher, bei 48 kHz etwa 11 MiB pro Minute.

**MIDI** — MIDI aktivieren und Browserzugriff erlauben. Alle Eingänge spielen Note On/Off und Pitch Bend (±2 Halbtöne). Für CC-Zuordnung LEARN drücken, einen Synth-Regler berühren und den Hardware-Regler bewegen. Zuweisungen gelten kanalübergreifend und werden lokal gespeichert. CC 120 und 123 lösen STOP aus. Web MIDI ist browserabhängig. Auf Geräten ohne Web MIDI bleiben die Bildschirmtasten verfügbar.

## Alpine Edition

Zu den ursprünglichen 128 Programmen kommen die zwölf Alpine-Klänge auf den Plätzen 129–140. Es gibt keine Anmeldung. Alle Stimmen, Texte, Hüllkurven und Effekte werden im Browser berechnet. Der Synthesizer verwendet weder Sprachaufnahmen noch ein Mikrofon. Die Tonhöhe spielst du selbst.

### Drei Einstiege

1. **Singen** — SEQUENCE öffnen, DE wählen, „Hollarei du li öh“ eingeben und → Silben drücken. Im Modus NOTE sechs Tasten nacheinander spielen. Die Folge lautet H O · L A · R EI · D U · L I · Ö. Probiere einen Akkord statt einer einzelnen Taste. Anschläge innerhalb von 42 ms bei noch gedrückter Taste teilen sich eine Silbe.
2. **Meditieren** — Programm 133 MONK WITHOUT LUNGS wählen. Einen Akkord halten, dann die Töne einzeln loslassen. Jede Stimme wechselt unabhängig von O nach M. In PHONES den Auslaut ändern, mit Morph die Resonanzen langsamer bewegen und mit Chor die Stimmen in Cent gegeneinander verstimmen.
3. **Jodeln** — In JODEL eine der beiden HO-LA-REI-Folgen wählen und per Note spielen. Auto wechselt die Register periodisch, Brust und Kopf halten ein Register fest. Head mix bestimmt die Stärke einschließlich des Tonhöhensprungs. Unter SEQUENCE kannst du das Material ändern oder mit CLOCK im Takt laufen lassen.

### Die Stimme bearbeiten

In PHONES setzt Start die drei gehaltenen Phasen auf denselben Laut. Auslaut bestimmt das Ende. Unter + Phasen kannst du in ADSR pro Abschnitt einen Laut und eine Transposition in Halbtönen einstellen. In der Grafik verschiebst du die Zeitpunkte horizontal. Die gestrichelte Linie markiert das Loslassen. Die Sustain-Phase dauert so lange wie der Tastendruck. Morph 0 schaltet abrupt um. MANTRA hält die Sustain-Phase direkt. Der kurze Zusatz neben LAUT zeigt das aktuelle Phonem der zuletzt gespielten aktiven Stimme.

PHONES und der Silbensequencer steuern denselben Artikulationsweg. Das Aktivieren eines Modus löst den zuvor gewählten Modus ab. OFF kehrt zum ursprünglichen Vokalregler zurück. Das alte Acht-Schritt-Programm ist unter SEQUENCE → VOWEL erreichbar.

| Modus | Spielweise |
| --- | --- |
| NOTE | Nächster Anschlag oder Akkord beginnt die nächste Silbe. |
| RELEASE | Erst beim Loslassen der letzten Akkordtaste wird weitergeschaltet. |
| HOLD | Wie NOTE, mit gehaltenem Vokalkern und Auslaut beim Loslassen. |
| CLOCK | Eine Silbe pro Achtel ab dem ersten Anschlag. |
| ROBOT | Eine Silbe pro Achtel mit Wiederholungen, rhythmischen Aussetzern und wechselnden Tonhöhen und Resonanzen. Programm 134 DIGITAL TV HOST 1985 demonstriert das. |

Loop wiederholt die Folge. Ohne Loop bleibt der Zähler am Ende stehen. ↤ Anfang setzt ihn zurück. Auslaut bei Note Off verschiebt nachfolgende Konsonanten bis zum Loslassen. Bei kurzen Schritten für CLOCK oder ROBOT diese Option ausschalten, damit alle Laute zu hören sind.

Jedes der bis zu 64 Felder ist direkt editierbar, auch während des Spielens. Schreibe eine Silbe oder gib einzelne Phoneme mit Leerzeichen an. Mit + und − lässt sich die Folge am Ende verlängern oder kürzen. → Silben ersetzt die Felder aus dem Text. Die deutsche und englische Aussprache beruht auf lokalen Regeln und einer kleinen englischen Wortliste. Unregelmäßige Wörter, Namen, Betonung und Silbengrenzen brauchen gelegentlich Korrekturen. Bei langen Texten in Abschnitten arbeiten. Die Eingabe ist auf 500 Zeichen begrenzt.

- Vokale und Gleitlaute sind A E I O U Ä Ö Ü AU EI EU.
- Zu den Konsonanten zählen M N NG S SCH F CH Z V P T K B D G R L H J.
- Weitere englische Kürzel sind TH DH W ZH AX ER IH AE AH UH AW EY OW. Beispielsweise steht AX für den unbetonten Laut am Anfang von „about“, DH für das stimmhafte th in „this“.

TEACHER enthält zwölf Lektionen. A und B laden je einen Vergleichsklang und spielen dieselbe einzelne Note über die Synthese-Engine. Danach kannst du selbst spielen und die Parameter verändern. Undo holt den vorherigen Klang zurück.

## Entwicklung

Nur WEB. Kein Build und keine externen Laufzeitpakete. HTTPS oder localhost für AudioWorklet. Im Projektordner mit Node 24 und Python 3 testen.

```sh
python3 -m http.server 8210 -d web
# In zweiter Shell
node test.mjs
node vocal.mjs
# Playwright als Testabhängigkeit, Chromium-Pfad ggf. mit CHROME setzen
node browser.cjs
node alpine.cjs
node teacher.cjs
node browser.cjs https://dzwerg.github.io/FORMANT-BEAST/
```

Der AudioWorklet-Kern verwendet zwölf vorab angelegte Stimmen, eine Sinustabelle, Koeffizienten pro Block, interpolierte Hüllkurven und eine gemeinsame Formantbank für die ursprünglichen Klänge und individuelle Resonatoren im Sprachmodus. Bei Überlastung des Stimmenpools werden zuerst ausklingende, dann die ältesten Stimmen ersetzt. Die Tests messen den Kern ohne Browser-Effekte. Details und Grenzen in HANDOFF.md.

Nur der Inhalt von web/ wird über gh-pages veröffentlicht. Die Lizenzentscheidung steht aus. Eigene Synthese, Patches und Grafik ohne Herstellerdaten.
