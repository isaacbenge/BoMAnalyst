# Compare passages · Patterns 43–48

Open **Compare passages** on Home. Choose **Two revelations** under **Try an example**, then choose **Try example**. Read D&C 6:1–2 and 11:1–2. How closely do their first instructions match? What happens later?

The [results table](passage-comparisons.csv) contains 126 runs from seven examples, six patterns and three starting positions. Each row includes the actual verse boundaries and the first and last word numbers within the boundary verses. Run `npm run research:passages` to regenerate it from the bundled texts. The examples use the 1830 Book of Mormon unless the two editions are explicitly compared.

## An observation to follow

For Pattern 43, compare **D&C 6** with **D&C 11**. Set the phrase length to three words and the maximum to 600 words. Read across the row for each part of the sections.

| Part | Different phrases present in both | Phrase overlap | Middle score of 39 other passages |
| --- | ---: | ---: | ---: |
| Beginning | 214 | 40.90% | 1.95% |
| Middle | 36 | 7.86% | 2.14% |
| End | 55 | 11.48% | 2.15% |

The beginning has the largest overlap. The sections use similar language when introducing the work and inviting the listener to pay attention. To test how far that similarity goes, change the ranges to exclude those instructions and read the words that remain. The samples overlap in places. They are three views of one comparison.

Try a second test. **3 Nephi 12** in the 1830 text and **Matthew 5** have 34.77% three-word overlap at the beginning and 52.38% at the end. In the first 600 words, “for they shall” occurs seven times in 3 Nephi and six times in Matthew. Tap the phrase to read its examples. Ask which promises follow it and which differences are visible in the wording.

## What gets counted

The reader takes the same number of English words from each passage. It uses the smaller of the word limit and the two passage lengths. It ignores capitalization and counts uninterrupted runs of the letters A through Z. Verse boundaries stay in place. A middle sample begins halfway through the words left over after subtracting the sample size, rounded down. Edge verses may be partial.

| Pattern | One counted item |
| --- | --- |
| 43 · Shared phrases | A group of 2–5 consecutive words within a verse. Groups can overlap. |
| 44 · Little words | Each occurrence of a word on the fixed list used for Patterns 32 and 41. The app displays the list. |
| 45 · Word-length rhythm | Two neighboring words in one verse, classified by length in reading order. Short means 1–3 letters, medium means 4–6 and long means 7 or more. |
| 46 · Verse openings | The first two words of a verse when both fall inside the sample. |
| 47 · Last three letters | The final three letters of a word of at least four letters. |
| 48 · Shared vocabulary | Each word outside the little-word list, with spellings kept separate. Names count. |

We count an item's share of all eligible items in A and in B. For each item, take the smaller of the two shares, then add those smaller shares and multiply by 100. An item that fills 8% of A and 5% of B contributes 5 percentage points. Repeated items count. Each item contributes only once to the sum. The display rounds the final score to two decimals. An empty side has no score. Two nonempty sides without a shared item have a score of zero.

Choose **Biggest differences** for items ranked by the absolute difference between shares. **What they share** ranks shared items by their contribution to overlap. The chart shows the raw counts and shares. Selecting an item shows up to three example verses on each side. It highlights one qualifying occurrence per example. Download the pattern CSV for all items and the comparison passages.

## What makes a fair check?

Hold A fixed. Take passages of the same word count from B’s whole work, starting at verse beginnings. Exclude the full selected B range and any selected A verses belonging to the same work, including the counterpart Book of Mormon edition. Finish each candidate before starting the next at a fresh verse. Choose up to 39 evenly spaced candidates, using the midpoint of each equal group of candidates. Skip candidates without eligible items.

The middle score is the median of the available comparison scores. Ties count among scores as high as the selected pair. Swapping the two sides keeps the pair score and changes which work supplies the comparison passages. The positions panel changes the selected portions. It does not claim three independent tests.

These are exploratory comparisons. Word length has only nine pair types, so even unrelated passages can score highly. A selected pair may share verse divisions, a subject, a translation convention, or an entire quotation. The other passages are length-matched but can differ in genre and speaker. The count of scores as high or higher is descriptive. It cannot establish authorship, independent origin or a probability of historical contact.

## Keep the result and your reading separate

**Record a finding** saves a snapshot of the result with the settings needed to run the study again. Write a checkable observation, a possible interpretation and a question for a later study in separate fields. Editing the notes leaves the recorded numbers unchanged. **Run again** uses the app’s current texts and calculations. If these change in a later release, you can still read the original result.

**Download text** includes the selected finding and its written notes. A whole-study backup includes all findings and private notebook data. In a browser that limits local storage, make a backup before you close the page.
