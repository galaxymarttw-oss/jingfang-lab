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

### 1.2 One Version Only

The Jingfang Study Room has one version only: what is public and what is complete are the same system, with no division into a public version and a full version. The GitHub introduction page and public pages exist so search engines can crawl them and readers can find the work; the learning features are those of that single version, and developers must not split it into two versions on their own initiative. The `sharecode` in a shared URL is only the hosting platform's access lock for static assets; it is not a feature tier or a version switch. Anyone holding the shared URL receives the same content and the same features.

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
- Every character that differs from the base edition is marked individually (by underline, colour, or symbol — one method, used consistently site-wide). The current site presents character-level collation badges and collation-note conclusions; the tappable panel showing the base-edition character, the adopted character, and the collation note is deferred / to be confirmed and must not be advertised as live until implemented.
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
- The companion's model, prompts, and knowledge scope are to be confirmed; the companion is not yet live. When it goes live, the interface must label it as a study aid, with the original text prevailing. Until then it must not be presented in navigation or publicity as an existing feature.

## 4. Collation Specification

### 4.1 Base Editions

- *Shanghan Lun*: the Song-dynasty Zhao Kaimei edition held by the National Palace Museum, Taipei; character-by-character collation takes this as the base text. As of 2026-11-16, all 398/398 passages have been collated character by character against images of the Museum's original (`T0-1_BASE_IMAGE_COLLATED`); the text carrier remains the Jicheng transcription rather than a fresh keying from the images, and this is stated on the site.
- *Jingui Yaolue*: rare-book fascicle 5 at the National Palace Museum (shelfmark P3K011607). Currently 247 formulas carry the Palace-Museum collation badge (242 unique formulas plus 5 repeated names). A further 12 records have been checked on site and logged either as "no composition / not found / no such formula in the edition" or as unnamed "alternative prescription" / contraindication passages; they are not claimed as character-for-character matches.
- Each passage record must state its base edition and corresponding location (fascicle / chapter / page, as organised in that edition).

### 4.2 Character-by-Character Collation Rules

1. The original text is checked character by character against the base edition; discrepancies are recorded individually, never rewritten sentence by sentence.
2. Collation is marked in three classes: as in the base edition (transcribed as found), emended following another edition, and doubtful, pending further research. Final wording of the class labels is subject to the owner's confirmation.
3. Every emendation must have a cited source; without one, it is marked "doubtful, pending further research" and the base-edition character is retained.
4. Variant characters are transcribed as they appear in the base edition; search and reading are handled through the correspondence table (3.3), and common characters never replace the original text.
5. Where punctuation is added by modern editors, it must be distinguishable from the original characters; punctuation rules are to be confirmed.

### 4.3 Marking Textual Variants

- The "Textual variants" section (listing position, base-edition character, other-edition character, name of the other edition, whether adopted, and the reason) is deferred / to be confirmed. The current site presents collation-note conclusions, with substantive variants stated side by side and the base text left unchanged.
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
| Original text | Transcribed character by character from the base edition, variant characters included |
| Plain-language explanation | Teaching interpretation; may be empty, in which case the section is not shown |
| Base edition and location | Edition name; fascicle, chapter, page |
| Collation records | Character-level differences, class, source, note |
| Related formulas | List of formula ids; may be empty |

### 6.2 Formulas

Fields: id, formula name, list of source passage ids, composition (medicinal id and the original dosage text), original decoction and administration text, notes. Dosages are stored as original text only and are never converted into modern dosage advice.

### 6.3 Herbs

Fields: id, name, aliases, category (Taiwanese / She / Dong / Miao; multiple allowed), correspondence with classical medicinal names, source attribution, folk record (may be empty; source required where present), related passage and formula ids.

### 6.4 Pulse Images and Pulse Listening

Fields: id, pulse name, explanation, pulse-wave data source, conversion parameters, and audio file or real-time synthesis method. A record with an empty source field must not be published for playback.

### 6.5 Data Principles

- Missing values are left empty and shown on screen as "To be added"; placeholder data is never used as filler.
- Every record keeps creation and modification history; collation changes are traceable to a person and a date.
- There is one version only; the publishable field scope is to be confirmed.

## 7. Teaching Disclaimer and Safety Boundaries

### 7.1 Fixed Disclaimer

The home page, passage pages, formula pages, herb pages, and the pulse-listening page must display, or offer one tap to open, the following statement:

> This site is for the teaching of the Chinese medical classics. Its content is for study reference only; it does not diagnose, does not prescribe, and offers no personal medication advice. If you are unwell, please seek care from a qualified physician.

### 7.2 Hard Boundaries

- No determination of pattern or disease from symptoms a user describes.
- No recommendation of formulas, medicinals, or dosages for personal use; classical formulas and medicinals are presented for study of the classics only.
- When the companion receives requests for diagnosis or medication, it replies with the fixed teaching disclaimer and a reminder to seek medical care, without extending discussion of the individual's condition.
- Folk herbal records are labelled separately from classical content, with no efficacy guarantees.
- Pulse listening is a teaching illustration; it makes no claim to diagnose health status.

### 7.3 Emergencies

Where the companion or search encounters wording indicating a clear medical emergency, a message urging immediate medical care or calling the local emergency number takes priority; the emergency wording list and copy are to be confirmed by the owner.

## 8. Non-Functional Requirements

- **Speed**: passage pages and search results open smoothly on an ordinary mobile connection; the actual threshold in seconds is to be set after measurement, and no figure is claimed before then.
- **Mobile**: mobile layout first, touch targets large enough, and no layout breakage when rotating between portrait and landscape.
- **Crawlable**: pages carry titles and description text, with sitemap and robots settings correct so search engines can index them; images must not substitute for the main text.
- **Stable URLs**: public URLs are not changed arbitrarily; where change is unavoidable, redirects are kept.
- **Accessibility**: images have alternative text, playback buttons have text labels, and colour is never the sole carrier of information (collation marks also carry an underline or symbol).
- **Backup**: current practice is to copy files to `backup/pre_<topic>_<date>/` before changes and to produce a desktop completion report (`Jingfang Study Room_<topic>_<YYYYMMDD>.md`; `Herb-15 collation batch N report_<YYYYMMDD>.md`). A scheduled frequency remains to be confirmed. Data must not exist only under a single platform account.

## 9. Acceptance Checklist

- [ ] Spot-checked passage originals match the base edition character by character; every difference is marked, with a source or "doubtful, pending further research".
- [ ] Tapping a collation mark shows the base-edition character, the adopted character, and the note; where no note exists, "To be added" is shown.
- [ ] Passage → formula → medicinal/herb → back to passage: all links work.
- [ ] A common character finds passages written with variant characters, and a variant character finds them too.
- [ ] All four herb categories can be browsed; a cross-category herb is stored once and found from each side.
- [ ] Pulse listening plays, pauses, and replays, one recording at a time, with the teaching-illustration note attached.
- [ ] Search results are grouped correctly with keywords highlighted; empty results are never fabricated.
- [ ] Companion citations carry passage links and match the passage pages exactly; requests for diagnosis receive the disclaimer and a reminder to seek care.
- [ ] The teaching disclaimer can be opened from all five main screens.
- [ ] Enlarged type on mobile does not overflow; going back returns to the original list position.
- [ ] The pages can be crawled by search engines (sitemap, robots, titles, and descriptions complete).
- [ ] Copied citations match the finalised format in 4.4 (marked to be confirmed until finalisation).

## 10. Out of Scope

The following are outside this specification and must not be added by developers on their own initiative:

- Diagnosis, pattern determination, personalised prescriptions, and dosage advice.
- Online consultations, sale of medicinals or health products, and efficacy claims.
- Public claims of unconfirmed counts of passages, herbs, or pulse images.
- Publication of plain-language interpretations, folk efficacy claims, or pulse-wave data from unconfirmed sources.
- Accounts, payment, and community features (subject to separate specification).

## Appendix: Mapping to the Five-Capability Framework

This appendix maps the five capabilities — requirements analysis, PRD writing, Agent design, project delivery, and product thinking — to the concrete work of this system, as a framework for development and review. **No self-scores are given**; items without evidence are marked "no evidence" and receive no score.

| Framework | What it means in the Jingfang Study Room | Where the evidence lies |
| --- | --- | --- |
| Requirements analysis | The four barriers to reading the classics and the user stories (Chapter 2) | Chapter 2 of this specification; user feedback records |
| PRD writing | The functional, data, and acceptance definitions in this specification | This document and its version history |
| Agent design | The reading companion's citation linking and safety boundaries (3.7, Chapter 7) | Companion specification and test records, to be confirmed |
| Project delivery | The actual release and acceptance of character-by-character collation, the herbal library, and pulse listening | The checked results of the Chapter 9 acceptance list |
| Product thinking | The teaching positioning, one version only, and the safety boundaries | Decision records in Chapters 1, 7, and 8 |

### Agent Design Supplement (Reading Companion)

- Role: a reading-companion teaching assistant that only helps learners understand the original text; it does not play the physician.
- Input: the user's question and the context of the current passage.
- Output: explanation plus passage links; quoted original text must match character by character.
- Prohibited: diagnosis, prescriptions, dosages, and efficacy guarantees; when these arise, the fixed disclaimer is returned.
- Verification: tested item by item against the companion items in Chapter 9, with test questions and results kept on record.

### To Be Confirmed (to be filled in after the owner's finalisation)

Passage-numbering system (current practice: Song-edition passage numbers alongside teaching-material numbers); punctuation rules; collation class labels; Traditional–Simplified conversion table (source confirmed as OpenCC, 2,606 mappings; documentation pending); companion model and scope (not yet live); publishable field scope; backup schedule; emergency wording list.
