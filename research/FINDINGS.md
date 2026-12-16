# Book of Mormon | Field notes

Twelve exploratory measurements and twelve historical comparisons. The measured rankings are reproducible within these transcriptions. First publication, composition in any particular language and historical identity are unresolved. The literary features and archaeological discoveries themselves are often known. See [methods and prior work](METHODS.md) and the [query log](search-log.json). The [12 additional studies of Christ](CHRIST.md) cover names, descriptions and teachings.

## Text measurements

The first nine rows compare maxima among verse-start windows of 120 tokens contained in one modern chapter. M10 counts strings per pair of chapters, M11 measures divergence and M12 counts books. Ties show the first result in text order except for the pair graph, which follows trigram encounter order. Detailed rankings are in the adjacent JSON files.

| ID | Measure | 1830 peak | Modern peak | KJV peak |
|---|---|---|---|---|
| M01 | Adjacent pairs | 14 · Alma 32:29 | 14 · Alma 32:30 | 10 · Leviticus 26:41 |
| M02 | Negatives | 18 · 2 Nephi 2:13 | 18 · 2 Nephi 2:13 | 16 · 1 Corinthians 6:5 |
| M03 | Verb forms | 29 · 3 Nephi 27:21 | 29 · 3 Nephi 27:21 | 27 · Leviticus 11:32 |
| M04 | Returning words | 10 · Jacob 5:23 | 10 · Jacob 5:23 | 11 · Numbers 1:30 |
| M05 | Pronoun runs | 20 · 2 Nephi 6:3 | 20 · 2 Nephi 6:3 | 27 · Psalms 119:25 |
| M06 | Doublets | 26 · Mosiah 8:11 | 25 · Alma 26:8 | 30 · Numbers 1:34 |
| M07 | Number runs | 8 · 1 Nephi 4:33 | 8 · 1 Nephi 4:33 | 9 · Genesis 44:20 |
| M08 | Link vocabulary | 15 · Alma 34:32 | 15 · Alma 34:32 | 16 · 2 Corinthians 5:13 |
| M09 | Equal intervals | 64 · Ether 1:16 | 64 · Ether 1:16 | 90 · Luke 3:24 |
| M10 | Shared trigrams | 8 · 3 Nephi 28 + 4 Nephi 1 | 8 · Helaman 3 + 4 Nephi 1 | Filter only |
| M11 | Divergence | 0.297426 · Alma 44 | 0.297905 · Alma 44 | 0.462429 · Luke 3 |
| M12 | KJV books | 7 · 1 Nephi 17 | 7 · 1 Nephi 17 | 11 · Jeremiah 32 |

### M01 · The rhythm of the seed sermon

Alma moves from observation to inference with phrases like “now behold” and “therefore if.” Fourteen adjacent pairs of linking words fit in 120 words, compared with a high of ten in the KJV.

Count neighboring tokens that both belong to the 29-word list. A chain of three contributes two pairs, even across punctuation.

Alma 32 leads or ties at all three lengths in both editions. Moving one word at a time gives 15 versus 11 at 120. Omitting any one link except “behold” leaves the 1830 maximum above the KJV’s. Without “behold” both peak at 10.

#### Does vocabulary alone explain the gap?

A separate check uses adjacent blocks of 120 words, starting at the first token and allowing chapter crossings. It preserves the number of linking words per block in the comparison. For k linking words in a block, a uniform shuffle predicts k(k−1)/120 adjacent pairs. Ratios below one indicate fewer neighboring links than that benchmark.

| Corpus | Blocks | Pairs | Expected | Ratio | Ratio without “behold” |
|---|---|---|---|---|---|
| 1830 | 2236 | 5813 | 5859.12 | 0.992 | 0.874 |
| modern | 2229 | 5618 | 5778.88 | 0.972 | 0.851 |
| kjv | 6602 | 6538 | 13529.05 | 0.483 | 0.455 |
| Andrew 1815 | 64 | 38 | 73.67 | 0.516 | 0.343 |
| John 1812 | 6 | 3 | 7.63 | 0.393 | 0.278 |
| Hunt 1816 excerpt | 350 | 219 | 417.08 | 0.525 | 0.513 |

The 1830 text is close to the shuffled count. The KJV and the three period samples contain fewer pairs than their within-block word counts predict. Removing “behold” narrows the gap. A shuffle removes syntax, so the ratio cannot establish intent or origin. The 1812 sample has only six blocks. [Source and excerpt rules](METHODS.md) · [Block summaries](period.csv) · [Term omissions](sensitivity.csv).

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 12 · Alma 32:30 | 10 · Alma 32:31 | 10 · 1 Corinthians 13:9 |
| 120 | 14 · Alma 32:29 | 14 · Alma 32:30 | 10 · Leviticus 26:41 |
| 150 | 16 · Alma 32:29 | 16 · Alma 32:29 | 12 · Leviticus 26:40 |

### M02 · What vanishes without law?

Lehi works from no law to no sin and eventually to no creation. His chain has 18 negative forms in 120 words. The nearest KJV window starting at a verse has 16.

Count every occurrence in the nine-word negative list. This counts surface forms, regardless of their logical scope.

The chapter leads at 90, 120 and 150. Starting anywhere lets 1 Corinthians 6 tie it at 18. Omitting “no” reverses the verse-start comparison to 13 versus 15. Each other single omission preserves the lead.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 17 · 2 Nephi 2:13 | 17 · 2 Nephi 2:13 | 15 · 1 Corinthians 6:7 |
| 120 | 18 · 2 Nephi 2:13 | 18 · 2 Nephi 2:13 | 16 · 1 Corinthians 6:5 |
| 150 | 19 · 2 Nephi 2:12 | 19 · 2 Nephi 2:12 | 18 · 1 Corinthians 6:4 |

### M03 · From doing to writing

An instruction to act turns into an instruction to write. Forms such as “do,” “shall,” “have” and “been” occupy 29 of 120 positions. The KJV high is 27.

Count a fixed inventory of 27 forms of be, have, do and modal verbs. These include main verbs. This is a word count without grammatical tagging.

Helaman 12 overtakes it in the 90-word verse-start scan. At 120, scanning all starts gives 31 versus 29. Of 27 single omissions, only “been,” “have” and “hath” erase the verse-start lead.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 22 · Helaman 12:20 | 22 · Helaman 12:20 | 23 · Ecclesiastes 1:9 |
| 120 | 29 · 3 Nephi 27:21 | 29 · 3 Nephi 27:21 | 27 · Leviticus 11:32 |
| 150 | 35 · 3 Nephi 27:21 | 35 · 3 Nephi 27:21 | 33 · Leviticus 11:31 |

### M04 · A branch returns after a gap

Ten distinct words appear in the first and last thirds of the vineyard passage and disappear in the middle. “Vineyard,” “servant” and “branch” mark the return to inspection after the harvest instructions.

Split a window into thirds. Intersect the outer vocabularies and remove the middle vocabulary and the 128 common forms. Each remaining word counts once.

This peak moves at both other lengths. The modern text substitutes “said” for “sayeth” in the returning set. Even the formula word “pass” qualifies.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 7 · 3 Nephi 11:14 | 7 · 3 Nephi 11:14 | 12 · Matthew 25:21 |
| 120 | 10 · Jacob 5:23 | 10 · Jacob 5:23 | 11 · Numbers 1:30 |
| 150 | 9 · 3 Nephi 9:5 | 9 · 3 Nephi 9:5 | 16 · Daniel 3:6 |

### M05 · Two voices, the same cadence

Jacob addressing his listeners and Lamoni negotiating with Ammon at Alma 18:20 tie at 20 runs. A single speaker can alternate between speaker and listener as quickly as a conversation.

Keep only first- and second-person pronouns. Collapse consecutive tokens of the same person in that filtered stream, then count runs. Twenty runs mean nineteen switches.

The tie survives both editions. The shorter scan yields a four-way tie and the longer favors Alma. Runs are grammatical changes, not changes of speaker.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 16 · 2 Nephi 6:3 | 16 · 2 Nephi 6:3 | 22 · Psalms 119:24 |
| 120 | 20 · 2 Nephi 6:3 | 20 · 2 Nephi 6:3 | 27 · Psalms 119:25 |
| 150 | 23 · Alma 18:20 | 23 · Alma 18:20 | 31 · Psalms 119:162 |

### M06 · The translation question in pairs

While Limhi asks about translation, 26 different words occur exactly twice, including “translate,” “knowledge” and “perhaps.” In the modern text that score falls to 24 and loses first place.

Count unique word forms with exactly two occurrences, whether adjacent or far apart. No stop words are removed.

In 1830 “hath” and “have” each occur twice. Both instances of “hath” become “have” in the modern reading, making four of one form and zero of the other. This is a warning against treating an edition-specific count as deliberate structure.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 24 · 3 Nephi 11:36 | 24 · 3 Nephi 11:36 | 25 · Matthew 6:19 |
| 120 | 26 · Mosiah 8:11 | 25 · Alma 26:8 | 30 · Numbers 1:34 |
| 150 | 29 · 1 Nephi 13:7 | 29 · 1 Nephi 13:7 | 33 · Matthew 1:2 |

### M07 · Between “I” and “we”

The end of one journey and the reunion in the next chapter share a peak with Mosiah 29:8. Each window has eight runs of singular and plural first-person forms.

Retain only first-person forms. Group I, me, my and mine against we, us, our and ours. Count runs in the filtered stream.

The three-way tie persists in modern English. Family possessives such as “my” drive part of this effect. It cannot by itself locate a change of narrator.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 7 · 1 Nephi 5:1 | 7 · 1 Nephi 5:1 | 8 · Genesis 44:21 |
| 120 | 8 · 1 Nephi 4:33 | 8 · 1 Nephi 4:33 | 9 · Genesis 44:20 |
| 150 | 9 · 1 Nephi 4:32 | 9 · 1 Nephi 4:32 | 12 · Genesis 44:19 |

### M08 · How Amulek marks time

Amulek’s appeal to act while there is time uses 15 different linking forms, including “before,” “until,” “while” and “then.” The 90-word window already contains 14.

Count distinct members of the same list used for adjacent pairs. Here a frequent word adds only one, regardless of how often it occurs.

Alma 34 leads or ties across lengths in 1830. The KJV equals or exceeds the peak at each length. This shares a dictionary with M01, so the two tests are related.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 14 · Alma 34:32 | 14 · Alma 34:32 | 14 · 2 Corinthians 5:13 |
| 120 | 15 · Alma 34:32 | 15 · Alma 34:32 | 16 · 2 Corinthians 5:13 |
| 150 | 15 · Alma 34:32 | 15 · Alma 34:32 | 17 · Romans 5:8 |

### M09 · The pulse of a genealogy

Ether’s family line produces 64 equally spaced returns in 120 words. The next highest chapter score is 19. Luke 3 scores 90 on the same rule.

For each word, take triples of consecutive occurrences. Count a triple when the two gaps are equal. Overlapping triples count, including those of small function words.

The known genealogy is a positive control for regular prose. This measure captures the repeated wording around names and supplies no evidence of hidden numbers.

| Width | 1830 | Modern | KJV |
|---|---|---|---|
| 90 | 49 · Ether 1:17 | 49 · Ether 1:17 | 65 · Luke 3:24 |
| 120 | 64 · Ether 1:16 | 64 · Ether 1:16 | 90 · Luke 3:24 |
| 150 | 79 · Ether 1:7 | 79 · Ether 1:7 | 115 · Luke 3:24 |

### M10 · One verb changes a chapter pair

3 Nephi 28 and 4 Nephi 1 share eight qualifying phrases. Helaman 3 and 4 Nephi 1 move from seven to eight in the modern text when “they did fill” becomes “they did build.”

Keep three-word strings found in exactly two chapters of different books and absent from the KJV. Drop all-common strings. Take first occurrences, ordered by the earlier chapter’s position, greedily skipping overlaps on either side.

The graph contains only pairs with at least one match. “Rare” depends on the corpus. The variant is known. Its effect on the network ranking is the observation here.

### M11 · A change in grammatical voice

Alma 44 has the largest contrast between its opening and closing word sequences. First-person forms followed by unlisted words drop from 21 to zero. Third-person forms followed by unlisted words rise from zero to 16.

Compare the first and last 300 tokens of chapters of at least 600 words. Reduce to eight categories, tally each ordered neighbor pair and compute Jensen–Shannon divergence in bits.

The same chapter leads in both editions. Dialogue giving way to narration is sufficient to change this score. Sparse categories can increase estimates. Luke 3 has an even larger change.

### M12 · Four chapters, seven KJV books

Four chapters tie at seven KJV books in both editions. In Mormon 9 the matches include Isaiah and 2 Peter in one verse. In 1 Nephi 17 even a transition between clauses produces matches.

For each chapter, scan exact eight-word strings within chapter boundaries. Keep only strings confined to one KJV book. Count distinct matched books, retaining the first example per book. For a KJV query exclude its own book first.

A match identifies shared English phrasing. Clauses can overlap or cross verse boundaries. It neither establishes a particular source nor reconstructs the language of a prior record.

## Comparisons with material evidence

The dates in the citations refer to research or reporting. Chapter counts below require at least one word from each of three hand-picked groups, in any order. The shortest span includes both endpoints. The cited passage may be broader than this mechanical match. The filter does not read meaning, and no score rates the probability of historical contact.

### H01 · Two systems in one lesson

**1 Nephi 1:1–3 · Thebes, Egypt**

Nephi pairs Jewish learning with Egyptian language while describing his own education. Could a learning exercise leave traces of both traditions?

Schneider reads a 15th-century BCE Theban writing exercise as preserving a Semitic alphabet sequence, possibly two. The second reading is a proposal. [TT99 ostracon · Schneider, 2018](https://www.journals.uchicago.edu/doi/10.5615/bullamerschoorie.379.0103)

An ordering of letters is not a language. The shard predates the story by centuries. Neither the passage nor the shard supplies a decipherment key.

**Next test** — Look for a repeatable sign-to-sound mapping in independent bilingual material. English word order cannot make that test.

learning taught / jews jewish hebrew / egyptian egyptians

Matches by chapter — 1 of 239 (1830), 1 of 239 (MODERN), 0 of 1189 (KJV). The selected 1830 chapter spans **10 tokens** from 1 Nephi 1:2 through 1 Nephi 1:2. See [all hits](spans.csv).

### H02 · Bulk freight for construction

**Helaman 3:7–11 · Wadi al-Jarf, Egypt**

With little timber locally, the narrative puts shipping between a shortage and new construction. That sequence suggests a supply chain worth testing.

A papyrus recovered at a Red Sea port records Merer’s transport of limestone by water to the Giza pyramid project. The journey used the Nile and canals. [Merer’s logbook · found 2013, report 2016](https://archaeology.org/news/2016/07/19/160719-egypt-great-pyramid-logboook/)

The papyrus describes stone in Egypt more than two millennia earlier. The verse leaves the cargo implicit. The closest KJV hit, Isaiah 60, describes ships carrying other goods. Shipping itself is a common solution.

**Next test** — Compare wood provenance in construction phases with tree ranges and navigable routes, allowing for local regrowth.

timber wood / build built building buildings / shipping ships ship

Matches by chapter — 1 of 239 (1830), 1 of 239 (MODERN), 2 of 1189 (KJV). The selected 1830 chapter spans **21 tokens** from Helaman 3:10 through Helaman 3:11. See [all hits](spans.csv).

### H03 · From lessons to ledgers

**Mosiah 24:4–7 · Athribis, Egypt**

The account moves from language teaching to personal correspondence and then trade. Do school exercises and business records survive together elsewhere?

The Athribis excavation recovered more than 18,000 inscribed sherds, including writing exercises and transactions in food and goods. Many use Demotic. [Inscribed pottery · University of Tübingen, 2022](https://uni-tuebingen.de/universitaet/aktuelles-und-publikationen/newsfullview-aktuell/article/mehr-als-18000-tonscherben-dokumentieren-leben-im-alten-aegypten/)

The only KJV hit, Mark 10, uses “write” for divorce. A site assemblage can span generations. Coexistence cannot show that lessons increased trade, or identify a particular population.

**Next test** — Test whether business records increase after dated teaching exercises in the same community, adjusting for excavation volume.

teach taught teachers / write record records / trade buy sell

Matches by chapter — 2 of 239 (1830), 2 of 239 (MODERN), 1 of 1189 (KJV). The selected 1830 chapter spans **29 tokens** from Mosiah 24:6 through Mosiah 24:7. See [all hits](spans.csv).

### H04 · Who actually held the pen?

**Omni 1:8–11 · Arad, Judah**

The two shortest spans in both editions fall in consecutive books. Jarom 1:14–15 uses “hands” for custody in nine words. Omni 1:9 uses “hand” for writing in eleven. Chemish reports seeing a predecessor write on the day of transfer.

A forensic examiner distinguished at least twelve hands among eighteen Arad inscriptions around 600 BCE. Algorithmic estimates were more conservative. [Handwriting study · Shaus et al., 2020](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0237962)

The date concerns Judah. The comparison is between evidence types. A narrator’s claim in translation supplies no handwriting sample.

**Next test** — Count explicit eyewitness claims separately from changes of narrator. An English wordprint cannot verify the hand.

write wrote written / hand hands / delivered deliver

Matches by chapter — 33 of 239 (1830), 33 of 239 (MODERN), 52 of 1189 (KJV). The selected 1830 chapter spans **11 tokens** from Omni 1:9 through Omni 1:9. See [all hits](spans.csv).

### H05 · Royal revenue and wine

**Mosiah 22:7, 10 · Samaria, Israel**

The closest hit is Limhi’s explicit wine tribute, paired with an extra gift. The other hit is Mosiah 11, where Noah taxes grain and later produces wine. Its shortest span is 386 words against Limhi’s 18.

Early eighth-century BCE ostraca record shipments of wine and oil to Samaria. A study of 31 inscriptions favors just two scribes at the center. [Administrative sherds · Faigenbaum-Golovin et al., 2020](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0227452)

Shipments need not be taxes. Nehemiah 5:4 scores even closer but describes borrowing against vineyards, not wine delivery.

**Next test** — Code every commodity as levy, royal production or shipment before comparing administrative systems.

tax taxes tribute / wine vineyards vineyard / king kings

Matches by chapter — 2 of 239 (1830), 2 of 239 (MODERN), 3 of 1189 (KJV). The selected 1830 chapter spans **18 tokens** from Mosiah 22:10 through Mosiah 22:10. See [all hits](spans.csv).

### H06 · What survives a burned archive?

**Alma 14:8 · En-Gedi, Judean Desert**

In 12 words, the passage puts records of scripture in a fire. The best KJV match, Joshua 8:31, is a false positive. The offering burns, not the book. How far does burning predict permanent loss?

Tomographic reconstruction recovered text from a badly burned scroll of Leviticus. The published image distinguishes surviving lines from reconstructed ones. [Virtual unwrapping · University of Kentucky, 2016](https://research.uky.edu/news/virtually-unwrapping-en-gedi-scroll)

The later scroll was found elsewhere. No substrate is identified in Alma. Survival in one fire says nothing about whether this episode occurred.

**Next test** — Separate intent, material and recoverability in accounts of loss. Report legible signs independently of restored text.

records record books book / fire burned burnt / scriptures scripture law

Matches by chapter — 10 of 239 (1830), 10 of 239 (MODERN), 21 of 1189 (KJV). The selected 1830 chapter spans **12 tokens** from Alma 14:8 through Alma 14:8. See [all hits](spans.csv).

### H07 · Wealth beyond the city center

**3 Nephi 6:7–12 · Southern Belize**

Rebuilding, occupational titles and unequal chances for education appear in rapid succession. Which of these differences could a settlement survey detect?

Researchers compared variation in house sizes at multiple scales in two Classic Maya centers. The centers had similar levels of estimated wealth inequality despite different settlement densities. [Uxbenká and Ix Kuku’il · Thompson et al., 2021](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0248169)

House size is a proxy for investment. It cannot directly measure schooling, occupational titles or the text’s social ranks.

**Next test** — Compare inequality within neighborhoods and between them, then test access to writing separately with independent finds.

cities city / riches rich poverty poor / merchants lawyers officers

Matches by chapter — 1 of 239 (1830), 1 of 239 (MODERN), 10 of 1189 (KJV). The selected 1830 chapter spans **71 tokens** from 3 Nephi 6:8 through 3 Nephi 6:11. See [all hits](spans.csv).

### H08 · The food left behind

**3 Nephi 4:1–4 · Joya de Cerén, El Salvador**

The account describes a deliberate withdrawal with movable provisions. What would the same countryside look like after a sudden departure?

Volcanic ash at the Classic Maya village preserved cultivated fields, including raised planting beds and traces of manioc cultivation as well as maize. [Field excavations · Colorado project report, 2011](https://www.colorado.edu/anthropology/sites/default/files/attached-files/thereport2011_001.pdf#page=121)

Cerén is a sudden burial, not a planned evacuation. Fields remain even if portable food leaves. No seven-year reserve follows from this comparison.

**Next test** — Test for contrasts between standing crops, household stores and stores at a receiving settlement, controlling for preservation.

deserted desolate / food provisions grain / gathered reserved

Matches by chapter — 1 of 239 (1830), 1 of 239 (MODERN), 3 of 1189 (KJV). The selected 1830 chapter spans **12 tokens** from 3 Nephi 4:3 through 3 Nephi 4:3. See [all hits](spans.csv).

### H09 · A market without a price tag

**Helaman 6:8–13 · Calakmul, Mexico**

Buying and selling, grain production and women’s textile labor occur within a single economic description. Do images of provisioning show the same activities?

Excavators documented Maya mural scenes of distributing goods and food, with many women depicted. Hieroglyphic labels identify people associated with maize grain and salt. [Painted pyramid · Carrasco Vargas et al., 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC2780771/)

The murals do not establish prices or even prove a sale. Women in the scenes are not thereby identified as the spinners in the passage.

**Next test** — Distinguish an exchange of goods from serving food. Look for prices, accounts or weights independent of the imagery.

buy sell trade / grain corn wheat barley / women woman

Matches by chapter — 2 of 239 (1830), 2 of 239 (MODERN), 3 of 1189 (KJV). The selected 1830 chapter spans **188 tokens** from Helaman 6:8 through Helaman 6:13. See [all hits](spans.csv).

### H10 · Skilled work and social rank

**Alma 1:26–29 · Aguateca, Guatemala**

Teachers return to ordinary work. Plain dress sits beside abundant cloth. Do specialized roles preclude household production?

At Late Classic Aguateca, tool wear and household contexts link high-status scribal households to craft production. Structure M8-8 also had textile equipment. [Household craft evidence · Aoyama, 2007](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/C0C4BF7611612B8C53B017419C59D9A5/S1045663500007057a.pdf/elite-artists-and-craft-producers-in-classic-maya-society-lithic-evidence-from-aguateca-guatemala.pdf#page=1)

The household evidence cannot attribute every task to a scribe. A court artist is unlike a priest in a community professing equality.

**Next test** — Hold wealth constant and compare production tools across households with and without evidence of specialized writing.

priest priests teacher teachers / labor labors work / cloth apparel linen

Matches by chapter — 4 of 239 (1830), 4 of 239 (MODERN), 10 of 1189 (KJV). The selected 1830 chapter spans **57 tokens** from Alma 1:26 through Alma 1:27. See [all hits](spans.csv).

### H11 · Drought and dissent run opposite ways

**Helaman 11:1–7, 17–18 · Mayapan, Mexico**

Conflict precedes famine. The narrative reports fighting subsiding as famine intensifies, followed by rain and renewed production.

At Mayapan, archaeological, historical and climate records associate drought around 1400–1450 CE with rising factional conflict. [Paleoclimate synthesis · Kennett et al., 2022](https://www.nature.com/articles/s41467-022-31522-x)

This is a counterexample to a simple same-direction parallel. It is much later than the narrative. Correlation does not fix a single cause.

**Next test** — Code order and direction of change separately. Compare episodes of cooperation as well as episodes of conflict during food stress.

contentions contention strife wars war / dry rain drought / grain famine

Matches by chapter — 3 of 239 (1830), 3 of 239 (MODERN), 1 of 1189 (KJV). The selected 1830 chapter spans **155 tokens** from Helaman 11:2 through Helaman 11:6. See [all hits](spans.csv).

### H12 · Several clocks on one page

**3 Nephi 2:5–8 · Xultún, Guatemala**

The only two matches are 3 Nephi 2:8 and 8:2–3. The first adopts a new starting point after listing 100, 609 and 9 elapsed years. The second questions the count while awaiting another sign.

A ninth-century Maya room preserves numerical tables with long calendar calculations and astronomical cycles on its walls. [Painted tables · Boston University, 2012](https://www.bu.edu/cas/magazine/fall12/saturno/)

Elapsed years from political or sacred events are different from astronomical periods. Neither the units nor the epochs are shown to correspond.

**Next test** — Require at least two independent dated anchors and a specified conversion rule before proposing any shared calendar.

years year / reckon reckoning / sign signs

Matches by chapter — 2 of 239 (1830), 2 of 239 (MODERN), 0 of 1189 (KJV). The selected 1830 chapter spans **20 tokens** from 3 Nephi 2:8 through 3 Nephi 2:8. See [all hits](spans.csv).

## Word lists

- **first** — i me mine my our ours us we
- **second** — thee thine thou thy ye you your yours
- **third** — he her hers him his she their theirs them they
- **links** — after also although and as because before behold but even except for if lest nevertheless notwithstanding now or since that then therefore thus until when wherefore while yea yet
- **neg** — cannot neither never no none nor not nothing without
- **aux** — am are be been being can could did do doth had has hath have is may might must shall shalt should was were will wilt would wouldst
- **common** — a about according after against all also although am an and are as at be because been before behold being both but by can cannot could did do doth even every except for from great had has hath have he her hers him his i if in into is it lest may me might mine must my neither never nevertheless no none nor not nothing notwithstanding now of on or our ours out over shall shalt she should since so some that the thee their theirs them then there therefore these they thine this those thou through thus thy to until unto up upon us very was we were what when wherefore which while who whom will wilt with without would wouldst ye yea yet you your yours
