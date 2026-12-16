# BoM Analyst

Open [index.html](index.html) in a current browser. All text, chart data and code are embedded. Only the external citations need a connection. The reader does not upload searches.

## Study the text

The reader opens in **Word explorer**. Choose the Book of Mormon, KJV Bible, Pearl of Great Price or Doctrine and Covenants. Switching works keeps both search fields. The book menu groups Bible books by testament and D&C sections by number. **Browse** opens a reader even without a search. Select **Read chapter** or **Read section** under a result to read it in place. Try a guided question, choose **Related** to connect a word to your first search, or choose **By book** to filter the passages. Open the surrounding verses, compare the other edition, or save passages to read together. **Saved** lasts until you reload or close the page. Download the text to keep it.

- **Word forms** includes common plurals and selected spelling variants. In either edition, *dissention*, *dissentions*, *dissension* and *dissensions* find the same 22 verses. Select a form or switch to **Exact** to search for a single spelling. These rules can miss forms or combine unrelated senses.
- Separate alternatives with commas in either field. **With** requires both fields in the same verse. **Or** allows either field. **Without** excludes the second. Try *good shepherd* with *voice*, then switch to **Without** to read the exception.
- A single field counts occurrences, including overlapping phrases. Two fields count qualifying verses. **Per 10k** divides by the book’s token count and multiplies by 10,000. The Related chart counts each companion once per matching verse. The search CSV covers every book and section in the five underlying texts even if a filter is active.
- **Study tools** adds [seven analyses](research/TOOLS.md) to the explorer. Use **Analysis CSV** for a ranking with the current settings. The 31 studies in **Text patterns** include these same seven tools (M25–M31), the [12 studies of Christ’s names and teachings](research/CHRIST.md) and their [verse references](research/christ-patterns.csv), and the original twelve patterns. Select a bar to read the evidence. M14 compares two name groups across 15 books. The study charts use the listed exact forms, and opening a bar in Explorer keeps those rules. M24 compares editions side by side.
- The [original 12 patterns and 12 historical comparisons](research/FINDINGS.md) have separate [methods and source notes](research/METHODS.md). M01–M09 allow different window lengths and include a comparison with other texts. In a historical study, select a matching chapter to compare passages. A lexical match cannot establish a shared history.
- Download **CSV** to inspect the current analysis. Large comparisons use JSON inside the details field.

## Prepare an itch.io release

Run `npm run itch:zip` from this folder on Windows with Node and PowerShell. It rebuilds the reader in `dist/itch/`, packages the root HTML file and both license files, and verifies the paths and SHA-256 hashes in [bom-analyst-itch.zip](bom-analyst-itch.zip). The ZIP contains the reader and its runtime assets. Upload the [630 × 500 cover](bom-analyst-cover.png) separately as the project cover. The build does not publish anything.

Choose HTML on itch.io, upload the ZIP as playable in the browser, and allow scrolling and fullscreen for long passages. See the [itch.io HTML5 guide](https://itch.io/docs/creators/html5).

## Reproduce offline

The original text downloads, including license and attribution information, are retained in [raw](raw) and [research/comparators](research/comparators). SHA-256 manifests pin the exact bytes. Python 3.10+ and Node 18+ are sufficient. The ordinary rebuild reads the bundled semantic scores and needs no package installation. The [study tools guide](research/TOOLS.md) covers recomputing those scores with Python and the model if source texts change.

```powershell
python -X utf8 tools/recreate.py
npm run build
npm test
```

On this workstation the working interpreter is bundled with Codex. If PowerShell resolves the Windows Store alias, the first command can be run as follows.

```powershell
& "$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" -X utf8 tools/recreate.py
```

The rebuild generates numeric outputs, the study notes, chart records and the self-contained HTML. Publication screening and interpretation are human-readable inputs. Rebuilding cannot re-run searches or establish novelty. The test suite checks factory hydration, isolated observers, search, historical spans, three original peaks an independent recount of M13–M24, all seven additional methods, and the chapter reader.

## Project map

| Path | Purpose |
|---|---|
| [tools/texts.py](tools/texts.py) | Recover BYU cells, compare modern transcriptions, verify hashes |
| [tools/scan.py](tools/scan.py) and [tools/whole.py](tools/whole.py) | Score fixed windows, chapter pairs, category transitions and KJV phrases |
| [tools/checks.py](tools/checks.py), [tools/sensitivity.py](tools/sensitivity.py) and [tools/period.py](tools/period.py) | Test boundary placement, list dependence and period samples |
| [tools/parallels.py](tools/parallels.py) and [tools/stories.py](tools/stories.py) | Curated comparisons, queries and research notes |
| [tools/publish.py](tools/publish.py) | Produce chart records, highlighted token positions, field notes and span exports |
| [tools/devotional.mjs](tools/devotional.mjs) | Recalculate M13–M24 in both editions and write JSON, CSV and study notes during each build |
| [app/reading.js](app/reading.js) and [app/reading.css](app/reading.css) | Word explorer, study lists and interactive name charts |
| [tools/lab.mjs](tools/lab.mjs) and [tools/semantic.py](tools/semantic.py) | Generate cross-text phrases, relationship data and model comparisons |
| [Lab.js](app/core/Lab.js) and [Signals.js](app/core/Signals.js) | Study models and live scores |
| [app/core](app/core) | Duck MVC models, registered factory, warehouse, text index, observer and interface |
| [app/view.js](app/view.js), [app/charts.js](app/charts.js) and [app/style.css](app/style.css) | Presentation, gestures, SVG charts and CSV download |
| [tools/build.mjs](tools/build.mjs) | Embed the module graph through an import map and embed JSON locally |

The warehouse owns the current selection, settings and search. Views render detached snapshots and send commands through AnalystInterface. Export and restore cover notebook settings, with version and type checks. Static data is a separate input. The browser UI has no automatic persistence.

## Attribution

The 1830 transcription is adapted from [BYU Office of Digital Humanities, OpenScripture](https://github.com/BYU-ODH/OpenScripture) under [CC BY 4.0](raw/byu/LICENSE.md). The modern Book of Mormon, KJV, Pearl of Great Price and Doctrine and Covenants sections 1–138 come from [bcbooks, Scriptures JSON](https://github.com/bcbooks/scriptures-json). The [WordTree Foundation texts](https://github.com/wordtreefoundation/books) are comparison inputs. See [the methods](research/METHODS.md) for all changes, caveats and citations.
