# Seven study tools

[Open the reader](../index.html) · [Methods and data sources](METHODS.md) · [Eleven voice and language studies, M32–M42](VOICES.md)

In Word explorer, type a query and choose **Study tools** beneath the search fields. The rankings are also available in **Text patterns** as M25–M31. The first 24 studies and all 12 historical comparisons keep their original scope. The new rankings can run on any of the four works, with two editions available for the Book of Mormon.

Select a ranked row to see what contributed to the score. **Read** opens the chapter around a verse. **Save** collects verses across works in the current tab. Download **Saved → Text** before closing or reloading. Book of Mormon bookmarks follow the selected edition. Cross-text links from the Bible to the modern Book of Mormon keep the modern reading.

## Reading the two scores in Themes in step

Choose the KJV Bible. Put **knowledge, knowing, wisdom** in group A and **evil, sin** in group B. Choose **Themes in step** and **16 verses**. Find Proverbs 14:13–15:9. The tool looks for two rounds of a 16-verse beat, so you see 32 verses.

- Each colored block marks a verse with at least one word from that row. Four verses match A. Five match B. No verse in this passage matches both. That gives you nine different verses to read.
- **Steadiness** asks how well two people clapping keep the same gap between their claps. Here the score is 0.8932 out of 1. The gap stays fairly steady.
- **Timing** asks how close the claps are. Here the gap is −2°, almost zero, so the two groups tend to get busy in the same places. Imagine clapping halfway between someone else’s claps. Your timing would be about 180° apart, but you could still keep a steady beat.
- Select Proverbs 14:18 and then 14:19. One contains “knowledge” and the next contains “evil.” Do the verses make a contrast? Try another length to see if the pattern lasts. A few matches can line up by chance.

## Reading Mirrors and turning points

Choose **Doctrine and Covenants** and select **D&C 11**. Open **Mirrors and turning points** in Word explorer.

- **Sharp turns** ranks neighboring verses. Choose 11:2 and **See this pair in the whole chapter**. Verse 1 announces a work. Verse 2 asks the reader to listen. Which words signal that change?
- **Whole chapter** gives you one bar per pair. Verse 1 has no bar of its own. A chapter with 30 verses has 29 pairs, and a one-verse section has none. The pair 11:1 → 11:2 scores 0.728. Two pairs score higher. Select 28 → 29 to see the biggest change, 0.768. Bar heights use the biggest change in that chapter. Compare numbers across chapters. A zero leaves the bar empty and the pair selectable. The list ranks chapters by their biggest change. The CSV gives all the pair scores in order.
- **Opening patterns** pairs the first verses of two chapters, then the second verses, and so on. **Closing patterns** starts at the last verse of each chapter and works backward. Choose one, three or five verses. In D&C 11 and 12 the first five pairs share runs of 15, 35, 43, 15 and 20 words, for a total of 128. Try D&C 11 and 14 and look for the first different word.
- In each verse pair we count the longest stretch of at least five matching words in a row. We ignore letter case and punctuation. Each pair of chapters appears once. A short chapter contributes only its available verses. A repeated phrase can be a greeting, a familiar saying or part of a larger pattern. Read on to see what each writer does next.
- With **Search results** on, Sharp turns uses the second verse of each pair. Whole chapter includes a chapter if a verse anywhere in it matches. Opening and Closing patterns require a match in a participating verse on the chosen side, then show the other shared stretches too. A selected book or section can be compared with any other chapter of the same work. Mirror searches use the center verse and require equal space on each side in the same chapter.

## Examples to try

| Study | Try this | How to interpret it |
|---|---|---|
| M25 · Bible echoes | In the 1830 edition, compare the five- and six-word limits. | The stricter filter yields 13 pairs. The other yields 36. One six-word run can supply both triples. |
| M26 · Who acts, and for whom? | Choose Jesus as subject and select a recipient. | Each link preserves three roles. Check the verse to see who is meant by pronouns such as “them.” |
| M27 · Where a theme changes | Enter Christ and compare an 8-verse span with 32 verses. | The bigger the score, the bigger the change in how often the word appears. The arrow points up when more verses match in the second half. |
| M28 · Mirrors and turning points | Select five verses in the 1830 text. Inspect Alma 11:14–18. | Verses 14 and 18 discuss reckoning. Verses 15 and 17 discuss halves. The score goes up when the verses sound more alike in these pairs than when we mix up the pairs. |
| M29 · Themes in step | Try Christ and God, then change the period. | Each term is measured separately, even if the normal verse search requires both. Look for stable phase differences in the two strips. A high value may reflect offset peaks. |
| M30 · Repetition and variety | Select More repetition and 128 words. Read the family history beginning at Ether 1:11. | What words keep coming back? Try Word neighbors to see if the kind of word you read gives a clue about what comes next. |
| M31 · Shared wording | Start with the KJV, choose Shuffle words and compare Isaiah 2:3 with 2 Nephi 12:3. | Mixing up the words gives five sizes. The middle one is 94 bytes. With the words back in order, the computer needs just 6 bytes. All 60 words match in order. |

## Coverage and controls

The aligned 1830 edition and modern edition each have 6,604 verses. The KJV has 31,102, the Pearl of Great Price has 635, and Doctrine and Covenants has 3,654. [The text repository](https://github.com/bcbooks/scriptures-json) supplies five books in the Pearl of Great Price and 138 D&C sections. It omits the Official Declarations and non-verse material. The Bible compares against the modern Book of Mormon in cross-work modes. Each other work compares against the KJV.

The work buttons show matching verses across that work. A book or section selection narrows the passages beneath them. For M25, M26, M28, M30 and M31 choose **Search results** to restrict the target, center or first verse to your hits. Context remains intact. M27 and M29 use the search fields as signals. An 8-verse phase period needs at least 32 verses including wavelet margins. Each D&C section stands alone, even when you choose All sections. If a section is too short, try a shorter beat or a longer section.

## Checking the results

Run `npm test` to exercise the reader, all 31 text patterns and the historical comparisons. The checks cover missing and zero values, section boundaries, ties, filtered searches, word counts and verse references. If you have already run `tools/semantic.py` and have NumPy and its local cache, run `python tools/check_semantic.py` for an additional offline check of every turn and mirror against the saved verse vectors. This checks the arithmetic. A reader still needs to decide whether the wording points to a shared idea.

## Technical notes for reproducing the scores

- M25 indexes three-word strings within verse boundaries. A candidate needs two nonoverlapping strings in order, each unique in the comparison work and containing at least one word outside the 128 common words. The most surprising pair per verse pair is ranked by the sum of negative log2 first-order Markov probabilities. These come from unigram frequencies and adjacent-word transitions within the comparison work. The score ignores dependence between phrases. Exact overlaps have been studied before, including [Skousen and Carmack’s comparison](https://byustudies.byu.edu/article/the-history-of-the-book-of-mormon-text-parts-5-and-6-of-volume-3-of-the-critical-text).
- M26 uses a finite subject, verb and object vocabulary with short patterns for auxiliaries, prepositions and determiners. Each event is a three-way link with its verse as evidence. This can miss implicit subjects or misclassify quotations, possessives and role boundaries. The words Father and Lord are literal labels.
- M27 uses a sliding difference of half-window sums divided by the square root of window length. M29 uses a complex Morlet kernel with Gaussian width half the period, truncated at one period either side. Phase locking is the magnitude of the average unit phase-difference vector over two periods, with a quarter-period step. Each term must occur in three or more verses and phases must be defined at 75% or more of the sampled points. Overlapping windows and sparse terms can inflate scores. The reading hints use 0.5 and 0.8 for rough descriptions of steadiness. They treat absolute offsets up to 30° as close and offsets at or above 150° as taking turns. These are reading aids with no claim of statistical significance. See [Haar analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC8809023/) and [phase synchronization](https://pmc.ncbi.nlm.nih.gov/articles/PMC2866368/) for mathematical background.
- M28 uses [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) with the [quantized ONNX conversion](https://huggingface.co/Xenova/all-MiniLM-L6-v2). The generator uses normalized mean pooling, combining segments for verses longer than 254 wordpieces. The model was trained for general English. Pretraining can include familiar scripture language. The 2D path shows up to 25 verses, using two principal components fitted to the chapter. Nearest neighbors, movement and mirror rankings use all 384 dimensions. Cosines are stored to three decimals. The mirror baseline averages all pairings across the two sides. Neither the chart shape nor a high rank establishes intentional symmetry.
- M30 computes empirical Shannon entropy of word forms. It estimates mutual information between eight token classes using adjacent pairs or pairing corresponding positions across two adjacent half-windows. Windows start at a verse, contain exactly 64, 128 or 256 tokens, and stop at book boundaries or the end of a D&C section.
- M31 uses raw DEFLATE, level 9, with an initial dictionary supplied by the comparison verse. Savings are 100 times the difference in compressed bytes divided by the baseline. We compare the size against the verse saved alone, or against the middle of five sizes after mixing up the words of the other verse. The random seed is 731. The nearest cross-work dictionary is selected by semantic similarity. The previous-verse mode stays in the chapter. Results cover targets of at least 12 words. This is a compressor-specific comparison.

These tools support exploration. Ranking many overlapping candidates does not assign a probability of deliberate design, authorship, borrowing or ancient origin. The two Book of Mormon editions share a textual history. A repeated result across them is a stability check.

## Rebuild the optional model scores

The reader, normal build and tests use the supplied data/semantic.json and never call a model service. To replace these scores, use Python 3.12 and run the commands below from the project folder. The first run fetches the two model files into output/minilm and verifies SHA-256. Subsequent runs can reuse that cache.

```powershell
python -m pip install --target output/research-packages numpy==2.3.5 onnxruntime==1.22.1 tokenizers==0.21.4 flatbuffers==25.2.10 protobuf==5.29.5
python -X utf8 tools/semantic.py
npm run itch:zip
npm test
```

The ordinary build refuses to use a changed corpus with stale model scores. The cache, original downloads and Python packages stay outside the release ZIP.
