# Jingfang Study Room — System Specification

*English version of `SPEC.md`.*

Version: v1.0 (2026-12-17)
Purpose: for implementation by the WorkBuddy developer; also published as `SPEC.md` in the GitHub `jingfang-lab` repository.
Nature: an interactive learning tool for the Chinese medical classics. **For teaching only — it does not diagnose and does not prescribe.**

> Any quantity or feature not yet confirmed is marked "to be confirmed" throughout this specification; nothing is filled in by conjecture. Existing observations must cite their source and date and must not be stated as promised specifications.

## 1. Product Overview and Target Users

### 1.1 Product Definition

The Jingfang Study Room helps learners read the *Shanghan Lun* (《傷寒論》) and the *Jingui Yaolue* (《金匱要略》) passage by passage, studying each passage alongside its formulas, medicinals, and pulse images on a single screen. It has three defining features:

- The text of the *Shanghan Lun* is collated character by character against the Song-dynasty Zhao Kaimei edition held by the National Palace Museum, Taipei; the *Jingui Yaolue* is checked against a rare edition in the Museum's collection.
- The herbal library includes Taiwanese herbs, She herbs, Dong herbs, and Miao herbs, cross-referenced with the medicinal names used in the classics.
- Pulse waves are converted into audible sound ("listening to the pulse"), turning abstract pulse images into rhythms that can be heard again and again.

### 1.2 Public and Full Versions

| Version | Purpose | Scope |
| --- | --- | --- |
| Public version | To be crawled by search engines so readers can find the work | Introduction pages and publishable passages and explanatory content |
| Full version | For regular study use, hosted on WorkBuddy | All interactive features, as actually released |

The actual functional differences between the public and full versions follow the product owner's confirmed list. Until that list is confirmed, developers must not move full-version features into the public version on their own initiative, nor remove crawlable content already in the public version.

### 1.3 Target Users

- Beginners in the Chinese medical classics: comfortable with plain-language explanations, but held back by the original text, variant characters, and formula–medicinal correspondences.
- Advanced students: who need to check textual variants and trace a passage to its source.
- Teachers and self-learners: who need material that can be cited, searched, and consulted quickly on a phone.
- Those interested in Taiwanese and ethnic-minority herbs: who want to understand how local herbs relate to the names in the classics.

Patients seeking treatment are not a target audience, and no personalised medical advice is offered.

## 2. Requirements Analysis

### 2.1 Four Barriers to Reading the Classics

1. **The edition barrier**: the same passage differs in wording from edition to edition; learners do not know which edition to trust, or where exactly the difference lies.
2. **The character barrier**: variant characters, phonetic loans, and historical forms differ from modern usage, so passages can neither be searched nor read fluently.
3. **The cross-reference barrier**: passages, formulas, and individual medicinals are scattered across different pages; flipping back and forth breaks understanding.
4. **The pulse barrier**: pulse names exist only as written descriptions; beginners have no way to feel the differences in rhythm and strength.

### 2.2 User Stories

- As a beginner, I want to open a passage and see the original text, a plain-language explanation, and the corresponding formula, without consulting another book.
- As a student, I want every character that differs from the base edition to be marked, with the grounds for the correction shown.
- As a learner, I want to search with a modern common character and still find passages written with variant characters.
- As someone interested in herbs, I want to look up a Taiwanese, She, Dong, or Miao herb and see its correspondence with classical medicinal names, with sources stated.
- As a beginner, I want to press play and hear a pulse wave converted to sound, listening repeatedly against the pulse name and its explanation.
- As a teacher, I want to copy a standard citation for a passage and paste it into my handouts with its source complete.
- As a phone user, I want to search and read one-handed on my commute, with adjustable type size and a layout that never breaks.

### 2.3 Priorities

Essential (the acceptance scope for the first release): passage reading, character-by-character collation marks, formula cross-references, variant-character search, herbal library lookup, pulse listening playback, full-text search, and the teaching disclaimer.

To be scheduled after confirmation: the full conversational scope of the interactive reading companion, study progress and favourites, accounts and synchronisation. Until confirmed, only interface placeholders are kept; nothing is presented as already live.

## 3. Functional Specification

### 3.1 Passage Reading and Collation Marks

- Passages can be browsed by chapter, or opened directly from search results.
- Each passage page shows at least: book title, chapter title, passage number (numbering system to be confirmed), original text, plain-language explanation (where available), and links to corresponding formulas.
- Every character that differs from the base edition is marked individually (by underline, colour, or symbol — one method, used consistently site-wide). Tapping a marked character shows the base-edition character, the adopted character, and the collation note.
- Where no collation note exists, the page shows "Collation note to be added"; no authoritative-sounding explanation may be generated automatically.
- Original text and plain-language explanation are visually distinct; the plain-language text is a teaching interpretation and must never be typeset as if it were the original.

### 3.2 Formula Cross-References

- The passage page shows the names of corresponding formulas, each linking to its formula page.
- The formula page shows: formula name, links to source passages, the list of constituent medicinals, and the original decoction and administration instructions (where the base edition records them).
- Each constituent medicinal is tappable and links to its herb/medicinal page.
- Where a formula appears in several passages, the formula page lists links to all of them.
- **No personalised dosage advice is shown**; dosages in the original text are presented as historical material only, accompanied by the teaching disclaimer (see Chapter 7).

### 3.3 Variant Characters

- A variant-character table is maintained: variant character, common character, and note (classification such as phonetic loan or historical form to be confirmed).
- Search expands automatically: entering a common character finds passages with the variant, and vice versa.
- Variant characters on a passage page are tappable and show the corresponding common character; the displayed original text is never altered.

### 3.4 Herbal Library (Taiwanese / She / Dong / Miao)

- Browsing by category: Taiwanese herbs, She herbs, Dong herbs, and Miao herbs. An herb belonging to several categories can be found under each, while its record is stored only once.
- Each entry shows at least: name, category, correspondence with classical medicinal names (where one exists), and source attribution.
- Efficacy claims without a reliable source are not written. Folk uses, where included, must be labelled "Folk record, for teaching reference" and carry a source.
- Herb pages link back to related passages and formulas where a correspondence exists.

### 3.5 Listening to the Pulse (Pulse Wave to Sound)

- A list of pulse images: pulse name, brief explanation, and a play button.
- Playback presents sound converted from pulse-wave data, with pause and replay; only one recording plays at a time.
- The explanatory text must state that this is a teaching illustration to help learners sense rhythm, and does not represent an actual pulse diagnosis.
- Pulse-wave data sources and conversion parameters are recorded in the data specification (see 6.4); a pulse image whose source is unconfirmed does not go live.

### 3.6 Search

- Full-text search covers: passage originals, plain-language explanations, formula names, medicinal names, herb names, and pulse names.
- Variant-character expansion (3.3) and Traditional–Simplified input conversion are supported (source of the conversion table to be confirmed).
- Results are grouped by type (passages / formulas / herbs / pulse images), with keywords highlighted.
- When nothing is found, suggestions are shown — try a common character, shorten the keyword — and no fabricated results are displayed.

### 3.7 Interactive Reading Companion

- When the companion answers a study question, it links back to the passage pages: whichever passage it cites, that passage's link is attached.
- The companion must not answer questions of personal diagnosis or medication; such questions are handled as set out in Chapter 7, with a reminder to seek medical care.
- Passage text quoted by the companion must match the original on the passage page exactly; rewritten text must never pass as the original.
- The companion's model, prompts, and knowledge scope are to be confirmed. Until then, the interface must label the companion as a study aid, with the original text prevailing.

## 4. Collation Specification

### 4.1 Base Editions

- *Shanghan Lun*: the Song-dynasty Zhao Kaimei edition held by the National Palace Museum, Taipei; character-by-character collation takes this as the base text.
- *Jingui Yaolue*: checked against a rare edition in the Museum's collection; the exact edition and fascicles adopted are to be entered here once the product owner confirms them.
- Each passage record must state its base edition and corresponding location (fascicle / chapter / page, as organised in that edition).

### 4.2 Character-by-Character Collation Rules

1. The original text is checked character by character against the base edition; discrepancies are recorded individually, never rewritten sentence by sentence.
2. Collation is marked in three classes: as in the base edition (transcribed as found), emended following another edition, and doubtful, pending further research. Final wording of the class labels is subject to the owner's confirmation.
3. Every emendation must have a cited source; without one, it is marked "doubtful, pending further research" and the base-edition character is retained.
4. Variant characters are transcribed as they appear in the base edition; search and reading are handled through the correspondence table (3.3), and common characters never replace the original text.
5. Where punctuation is added by modern editors, it must be distinguishable from the original characters; punctuation rules are to be confirmed.

### 4.3 Marking Textual Variants

- Each passage page provides a "Textual variants" section listing, item by item: position (which character or word), base-edition character, other-edition character, name of the other edition, whether it is adopted, and the reason.
- Where there is no variant, the section states "Consistent with the base edition" rather than being left blank to invite misunderstanding.

### 4.4 Citation Format

Copying a citation outputs a fixed format, for example:

> *Shanghan Lun*, "[Chapter title]", passage X: "[Original text …]" (Base edition: Song-dynasty Zhao Kaimei edition, National Palace Museum, Taipei; Jingfang Study Room collated text)

The passage-numbering system and chapter-title conventions are to be finalised after confirmation; until then, the copy function may remain disabled rather than output an incorrect source.

## 5. Screens and Flows

### 5.1 Main Screens

| Screen | Core content |
| --- | --- |
| Home | Book entries, search box, herbal library and pulse-listening entries, teaching disclaimer |
| Passage list | Browse by chapter, showing passage numbers and opening lines |
| Passage page | Original text, collation marks, plain-language explanation, formulas, textual variants, citation copying |
| Formula page | Formula name, sources, composition, links to source passages |
| Herb list / page | Browsing in four categories; name, classical correspondence, source |
| Pulse-listening page | Pulse names, explanations, playback controls |
| Search results | Grouped results with highlighting |

### 5.2 Main Flows

1. Finding a passage: search from home or browse by chapter → passage page → tap a collation mark to see its grounds → tap a formula cross-reference → tap a medicinal to enter its herb page.
2. Looking up an herb: choose a category in the herbal library → herb page → follow links back to related passages.
3. Listening to the pulse: choose a pulse name on the pulse-listening page → play → replay against the explanation.
4. Reading companion: ask a question on the passage page → the answer carries passage links → tap through to check the original.

### 5.3 Reading Experience

- Type size is adjustable; after adjustment the layout does not overflow or cover buttons.
- Collation marks are styled differently from ordinary links, to prevent mis-taps.
- Going back returns to the original position in the list, not to the home page.

## 6. Data Specification

### 6.1 Passages

| Field | Description |
| --- | --- |
| id | Unique identifier, never reused |
| Book / chapter | *Shanghan Lun* or *Jingui Yaolue*, and chapter title |
| Passage number | Numbering system to be confirmed |
