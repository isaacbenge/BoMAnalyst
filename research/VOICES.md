# Who is speaking, and what changes?

[Open the reader](../index.html) · [Other study tools](TOOLS.md)

In **Word explorer**, search for *mighty change*. Choose **Study tools → Who is being addressed?** and try **A mighty change**. Read Alma 5:12–14 in order. Whose heart is Alma talking about when he says *his*, then *their*, then *your*? Read the question in verse 14 aloud. What happens when the story turns toward the listener?

**Voices** below the search counts a person once per verse when that voice uses a matching word or phrase in either included field. A verse can count for several people. A phrase that crosses a label boundary goes under **Several or unclear**. Pick a name to narrow the reading list. Open the name on a verse to see each part. **All voice labels** downloads the whole selected book or work, including verses outside the search.

**Study tools** has separate filters. Choose **Search results** to start from matching verses, or widen the search if there are too few words. Where available, **Tagged only** leaves out our guesses about narrators. **Analysis CSV** exports the ranking. All eleven studies also appear in **Text patterns** with a guided example that opens in Word explorer.

## Eleven ways to read

| Study | Try this | What the result tells you |
| --- | --- | --- |
| M32 · The hidden wordprint | Compare Alma and Amulek. Change the sample size. | A small gap means little words like *and* and *for* occur about as often. Dark squares mark closer pairs. |
| M33 · The verbs of Christ | Try *love your enemies*. Pick the Gospels, 3 Nephi or D&C bar. | The ranking counts verses in your selection. The three bars count possible uses of the same verb in each full collection. They can include different objects of love. |
| M34 · The same story told twice | Read Mosiah 27, Alma 36 and Alma 38 together. | The score counts words present in some accounts and missing in others. Bars count uses. Longer accounts have room for more detail. There are 14 handpicked sets of readings. |
| M35 · The turning word | Follow *remember* in Alma 36. | Read what Alma remembers each time. The tool gathers separate verses within ten verses of one chapter. A repeated word may keep the same meaning. |
| M36 · The grammar of individual voices | In Moroni 10, finish *I would exhort you ___*. | Each row supplies a word that fits the blank in the text. Four of five words stay fixed. |
| M37 · The language of covenants | Read D&C 14:5. Try *ask → receive* and *knock → open*. | The arrow joins an action to a possible outcome in the same verse. Read for any other conditions before interpreting a promise. |
| M38 · Who is being addressed? | Follow *mighty change* through Alma 5. | Look for a nearby pronoun that changes. The closest pronoun may refer to someone other than the listener. |
| M39 · Bible wording explorer | Compare 3 Nephi 12:48 with Matthew 5:48. | The highlights show words left over after matching words in order. Punctuation and capitals are ignored. |
| M40 · The translator’s habits | Compare *did remember* and *remembered* across editions. | This counts English forms. A word ending in *ed* might be a description. Check the sentence. |
| M41 · The invisible writing signature | Pick Nephi and a second voice. Follow a link. | Arrows run from one little word to another up to five words later. A higher percentage means more of the same links in similar proportions. |
| M42 · Words found in just one book | Try *shipping* in Helaman 3:10, 3:14 and John 6:24. | The rank counts every use in the selected work. Choose a bar to switch works. |

### Checking a word across books

M42 counts a spelling only when it occurs in one book of the entire selected work. D&C uses one section. **Used once** counts occurrences, so repeating a word twice in one verse rules it out. **Like “shipping”** requires at least two works with the word and a single book or section in each work where it occurs. Only the selected Book of Mormon edition contributes to the four-work comparison.

Search results narrow the candidate words to the first search field in qualifying verses. **Or** includes both fields. An expanded search may suggest more than one spelling. Each spelling gets its own count across the work. Choosing a book filters the list after counting. For example, *graft* appears 14 times in 10 verses of Jacob 5, and once in Romans 11:23.

The filter skips spellings tagged as proper nouns by the corpus and words with an uppercase use after the first word of a verse and no lowercase use. It ignores single letters and fragments of hyphenated or accented words. Names can be missed, especially in the 1830 transcription. Unusual wording may reflect spelling or transcription differences.

A voice label is a reading aid. Check it in context. The tools can mistake a prediction for a promise or a description for an invitation. A voice comparison can reflect the topic, type of writing, quotation, translation or editing. It cannot establish authorship, original language or historical dependence.

## How to check the data

Speech spans, people, proper noun tags and verb forms come from Mikael Weiss’s [Standard Works Corpus release](https://github.com/mikaelweiss/standard-works-corpus/releases/tag/data-2026-10-29-154147). See the [credits](../data/corpus-CREDITS.md) and [CC BY 4.0 license](../data/corpus-LICENSE-DATA.txt). We matched the English words within each verse, clarified repeated names and kept the innermost speech where quotations overlap. A tie between speakers or a group with no single speaker gets an uncertainty label. The source includes narration, speech, writing, prayer and song.

For Book of Mormon words without a speech tag, **Likely narrator** is a guess based on the passage. We use Nephi, Jacob, Enos and Jarom for their respective books, the five record keepers in Omni, Zeniff in Mosiah 9–10 and Moroni for Mormon 8–9, Ether and Moroni. The remaining passages default to Mormon. This broad rule can miss a quotation or change of writer. In the other works untagged words stay unassigned. We leave words that failed to line up unassigned in every edition.

| Text | Verse records | Words labeled likely narrator | Unaligned words |
| --- | ---: | ---: | ---: |
| Book of Mormon · Modern | 6,604 | 134,746 | 0 |
| Book of Mormon · 1830 | 6,604 | 132,585 | 4,956 |
| KJV | 31,102 | 0 | 382 |
| Pearl of Great Price | 635 | 0 | 0 |
| D&C | 3,654 | 0 | 0 |

Run `python tools/voices.py` to regenerate [voices.json](../data/voices.json), then `npm run build` and `npm test`. The first run downloads the pinned archive and checks its SHA-256 hash. Later runs reuse `output/scripture-json.zip`. The ordinary app build uses the bundled annotations offline and checks the verse file hashes.

For each work the rows follow the order of the verse JSON. Each row holds voice spans, verb positions with base forms, and spans of eight or more consecutive words shared with the KJV. A voice span stores start, end, person ID, mode ID and a nested quotation flag. Positions start at zero and exclude the end position. Tokens are lowercase runs of letters a–z. The checks validate alignment and ranges. They cannot verify every interpretation.

## Methods and earlier work

Both style tools use the first 500, 1,000 or 1,500 eligible words from each voice. **Skip familiar wording** removes nested quotations, *and it came to pass* and, outside the Bible, the marked KJV matches. Try comparing only spoken words, then widen the selection to see how much the result changes.

M32 uses [Burrows’s Delta](https://academic.oup.com/dsh/article-abstract/17/3/267/929277). For each little word, divide the gap in counts by how much that count varies across eligible voices. Average the gaps, skipping words with no variation. It takes three or more qualifying voices. M41 draws on [word adjacency networks](https://arxiv.org/abs/1406.4469). We keep links within a single voice span and verse. For each link we take the smaller of its two shares and add those shares to get the overlap. Two voices suffice.

M39 starts with selected parallel chapter and verse numbers or the closest [model suggestion](TOOLS.md) above the similarity cutoff. It finds the longest sequence of words in the same order, allowing skips. A pair needs at least four words in common and enough matches to cover half the words across both verses. It does not check every possible verse pair.

These tools build on earlier work on [Book of Mormon wordprints](https://scholarsarchive.byu.edu/jbms/vol21/iss1/4/), [accounts of Alma’s conversion](https://byustudies.byu.edu/online-book/charting-the-book-of-mormon/chart-106-three-accounts-of-almas-conversion), [repeating phrases with a variable slot](https://www.benjamins.com/catalog/ijcl.18.1.08gra) and [past tense forms](https://scholarsarchive.byu.edu/interpreter/vol14/iss1/11/). Treat an interesting result as a lead for study. Its appearance here does not establish that it is a new discovery.
