# Design research

Collected on 2026-12-03. Public pages of each product were loaded in a headless browser at 1280x800 and 390x844, and computed fonts, sizes and colors were read from the DOM. Most of these products put their study interfaces behind a login, so for those I only saw the marketing site. Each section says which it was.

## What was inspected

| Product | Seen directly | Not seen |
| --- | --- | --- |
| YouVersion Bible (bible.com) | Full reader, John 1, desktop and mobile | Plans, audio |
| WaniKani | Landing page, desktop and mobile; community threads about the dashboard | Lessons and review screens |
| Bunpro | Landing page | Grammar lessons, review screen |
| Anki | Landing page (apps.ankiweb.net) | Desktop app (known from use and the manual) |
| Renshuu | Landing page | Study interface |
| LingQ | Landing page | Reader |
| Readwise Reader | Landing page | Reader |
| Duolingo | Shell page only (client rendered) | Everything |

Where a decision below rests on something I did not see, it is marked as from prior knowledge.

## Findings

### Bible reading (bible.com, seen directly)

- One centered reading column about 600px wide. Text is a serif (Source Serif 4 family), about 22px with roughly 36px line height.
- Verse numbers are small superscripts inline with the text, not a gutter. Paragraphs are not broken per verse.
- Navigation is a search box that accepts "John 1", plus previous/next chapter arrows pinned to the column edges.
- Secondary material (explanations, related passages, notes) lives in a right panel that opens on demand. The reading column does not move.
- The left rail collapses.

Decisions: inline superscript verse numbers, a single reading column capped near 38em, verse detail (vocabulary, grammar, comparison) in a side panel on desktop and a bottom sheet on mobile, a "go to" field that parses references.

### Lesson and review flow (WaniKani, community threads plus landing page)

- The core structure is two stacks: Lessons (new material) and Reviews (quizzing). Reviewers describe the dashboard as clean but dated and crowded, and the common advice is to press the one button and do what it gives you.
- Users complain the mobile web experience is weak.
- Typeface is Noto Sans.

Decisions: the home screen has one primary action chosen by the app (reviews if any are due, otherwise the next lesson). Lessons and reviews stay separate. Lessons are small batches. The phone layout is designed on its own: bottom tab bar, thumb-reach answer buttons.

### Grammar and reading size (Bunpro, landing page; forum posts)

- Japanese text is set in Noto Sans JP at a much larger size than the surrounding English. Forum users ask for Japanese to be larger still.
- A single accent color (coral) on a dark teal field. Little ornament.

Decisions: in drills the Japanese prompt is at least 2x the size of the English UI text. One accent color in the whole app.

### Flashcard interaction (Anki, from prior knowledge plus landing page)

- Front, reveal, then four answer buttons (Again, Hard, Good, Easy) each labeled with the interval it would produce.
- The interface is plain on purpose. Criticism is that configuration is hard to find and understand.

Decisions: self-graded cards use the same four buttons with the next interval shown, taken from FSRS. Scheduler parameters are not exposed in settings.

### Lesson progression (Duolingo, from prior knowledge, shell page only)

- A single linear path, short sessions, immediate feedback on every answer, wrong answers requeued in the same session.

Decisions: a linear path for the Japanese curriculum with the next step marked, wrong answers requeued at the end of the same session, feedback shown before moving on. No streak mechanics or gamified rewards in this version.

### Reading for acquisition (LingQ, Readwise Reader, landing pages only)

- LingQ is built around tapping unknown words in real text. Readwise Reader sets titles in Charter/Georgia and UI in Inter, with a dark mode.

Decisions: tap a word in a verse to see its reading and gloss. Serif for scripture, sans for interface chrome, and a dark theme.

### Density (Renshuu, landing page)

- Body text is 12px and the interface is dense. It is hard to find the next thing to do.

Decision: keep body text at 16px or above, and keep screens to one task.

## Resulting design rules

1. Scripture is the content. Everything else is chrome and stays quiet.
2. Typefaces: Noto Serif JP for Japanese scripture, Source Serif 4 for English scripture, Noto Sans JP with Source Sans 3 for interface. Self-hosted so they work offline.
3. Warm paper background, near-black ink, one indigo accent. Green and vermilion are used only for correct and incorrect.
4. No gradients, shadows or glass. Separation comes from thin rules and spacing.
5. Furigana is on by default, can be switched off globally, and is always a real `<ruby>` element so screen readers and copy and paste behave.
6. Navigation: left rail on desktop, bottom tabs on phones. Five destinations: Today, Learn, Bible, Progress, Settings.
7. Every drill gives feedback before advancing and offers keyboard controls (number keys for choices, Enter to continue).

## Sources

- https://www.bible.com/bible/111/JHN.1.NIV
- https://www.wanikani.com/
- https://community.wanikani.com/t/does-anyone-else-have-trouble-using-anything-that-isnt-wanikani/44832
- https://www.mezzoguild.com/wanikani-review
- https://bunpro.jp/
- https://apps.ankiweb.net/
- https://www.renshuu.org/
- https://www.lingq.com/en/
- https://readwise.io/read
