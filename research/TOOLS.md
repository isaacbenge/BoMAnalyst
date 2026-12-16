# Seven study tools

[Open the reader](../index.html) · [Methods and data sources](METHODS.md)

In Word explorer, type a query and choose **Study tools** beneath the search fields. The rankings are also available in **Text patterns** as M25–M31. The first 24 studies and all 12 historical comparisons keep their original scope. The new rankings can run on any of the four works, with two editions available for the Book of Mormon.

Select a ranked row to see what contributed to the score. **Read** opens the chapter around a verse. **Save** collects verses across works in the current tab. Download **Saved → Text** before closing or reloading. Book of Mormon bookmarks follow the selected edition. Cross-text links from the Bible to the modern Book of Mormon keep the modern reading.

## Examples to try

| Study | Try this | How to interpret it |
|---|---|---|
| M25 · Bible echoes | In the 1830 edition, compare the five- and six-word limits. | The stricter filter yields 13 pairs. The other yields 36. One six-word run can supply both triples. |
| M26 · Who acts, and for whom? | Choose Jesus as subject and select a recipient. | Each link preserves three roles. Check the verse to see who is meant by pronouns such as “them.” |
| M27 · Where a theme changes | Enter Christ and compare an 8-verse span with 32 verses. | A large absolute Haar coefficient identifies a sharp difference in the number of matching verses between halves. Arrows show the direction. |
| M28 · Mirrors and turning points | Select five verses in the 1830 text. Inspect Alma 11:14–18. | Verses 14 and 18 discuss reckoning. Verses 15 and 17 discuss halves. The score compares the reflected alignment against every possible pairing between the sides. |
| M29 · Themes in step | Try Christ and God, then change the period. | Each term is measured separately, even if the normal verse search requires both. Look for stable phase differences in the two strips. A high value may reflect offset peaks. |
| M30 · Repetition and variety | Find low entropy at 128 words and read the genealogy beginning at Ether 1:11. | Compare repeated words with the mutual information of adjacent categories or corresponding positions in the two halves. Sample size matters. |
| M31 · Shared wording | Compare 2 Nephi 12:3 with Isaiah 2:3 and switch to Beyond shuffle. | A dictionary of shared words can help even in random order. Comparing the original and shuffled dictionary helps isolate shared sequences. |

## Coverage and controls

The aligned 1830 edition and modern edition each have 6,604 verses. The KJV has 31,102, the Pearl of Great Price has 635, and Doctrine and Covenants has 3,654. [The text repository](https://github.com/bcbooks/scriptures-json) supplies five books in the Pearl of Great Price and 138 D&C sections. It omits the Official Declarations and non-verse material. The Bible compares against the modern Book of Mormon in cross-work modes. Each other work compares against the KJV.

The work buttons show matching verses across that work. A book or section selection narrows the passages beneath them. For M25, M26, M28, M30 and M31 choose **Search results** to restrict the target, center or first verse to your hits. Context remains intact. M27 and M29 use the search fields as signals. An 8-verse phase period needs at least 32 verses including wavelet margins. If a section is too short, use a smaller period or all sections.

## What the scores mean

- M25 indexes three-word strings within verse boundaries. A candidate needs two nonoverlapping strings in order, each unique in the comparison work and containing at least one word outside the 128 common words. The most surprising pair per verse pair is ranked by the sum of negative log2 first-order Markov probabilities. These come from unigram frequencies and adjacent-word transitions within the comparison work. The score ignores dependence between phrases. Exact overlaps have been studied before, including [Skousen and Carmack’s comparison](https://byustudies.byu.edu/article/the-history-of-the-book-of-mormon-text-parts-5-and-6-of-volume-3-of-the-critical-text).
- M26 uses a finite subject, verb and object vocabulary with short patterns for auxiliaries, prepositions and determiners. Each event is a three-way link with its verse as evidence. This can miss implicit subjects or misclassify quotations, possessives and role boundaries. The words Father and Lord are literal labels.
- M27 uses a sliding difference of half-window sums divided by the square root of window length. M29 uses a complex Morlet kernel with Gaussian width half the period, truncated at one period either side. Phase locking is the magnitude of the average unit phase-difference vector over two periods, with a quarter-period step. Each term must occur in three or more verses and phases must be defined at 75% or more of the sampled points. Overlapping windows and sparse terms can inflate scores. See [Haar analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC8809023/) and [phase synchronization](https://pmc.ncbi.nlm.nih.gov/articles/PMC2866368/) for mathematical background.
- M28 uses [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) with the [quantized ONNX conversion](https://huggingface.co/Xenova/all-MiniLM-L6-v2). The generator uses normalized mean pooling, combining segments for verses longer than 254 wordpieces. The model was trained for general English. Pretraining can include familiar scripture language. The 2D path shows up to 25 verses, using two principal components fitted to the chapter. Nearest neighbors, movement and mirror rankings use all 384 dimensions. Cosines are stored to three decimals. The mirror baseline averages all pairings across the two sides. Neither the chart shape nor a high rank establishes intentional symmetry.
- M30 computes empirical Shannon entropy of word forms. It estimates mutual information between eight token classes using adjacent pairs or pairing corresponding positions across two adjacent half-windows. Windows start at a verse, contain exactly 64, 128 or 256 tokens, and stop at book boundaries or the end of a D&C section.
- M31 uses raw DEFLATE, level 9, with an initial dictionary supplied by the comparison verse. Savings are 100 times the difference in compressed bytes divided by the baseline. The baseline is either compression alone or the median using five seeded word-order shuffles of the dictionary. The nearest cross-work dictionary is selected by semantic similarity. The previous-verse mode stays in the chapter. Results cover targets of at least 12 words. This is a compressor-specific comparison.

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
