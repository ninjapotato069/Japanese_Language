# JLPT Cheat Codes

A study app for the Japanese-Language Proficiency Test, from N5 to N1, for people with little time. It runs in the browser and as an Android app, works offline and keeps your progress on your device.

## What it does

- **A plan for every day until your exam.** Pick your level, your exam date and how many minutes a day you have. Each day you get a short session: new lessons, reviews, drills and, closer to the exam, mock papers.
- **Lessons in three steps.** Memorise with flashcards, understand with notes and examples, then pass a test. Missed questions come back at the end and go into a review deck timed by FSRS, which shows each card just before you would forget it.
- **All five levels.** N5 is a hand-built course (kana, 103 kanji, 719 words, 14 grammar units, 40 mock papers). N4 to N1 add about 6,900 words and 2,000 kanji, sorted by how often they are used, with example sentences and the grammar patterns for each level. Each level keeps its own plan, reviews and scores.
- **Mock papers like the real exam.** N5 has 40 papers, N4 and N3 have 8 each, N2 and N1 have 6 each, and no question repeats within a level.
  - *Show the answers* at the end or after each question. At the end is the default: the clock runs and nothing is marked until you hand in.
  - Listening then runs like the recording in the exam room: once, with a few seconds to answer and no pause.
  - The report has your score, your marked answer sheet, the results by question type and every question with your answer, the right one and the reason.
  - Save the report as a PDF with every question or only your mistakes. History keeps every attempt with all its answers.
  - *Exam day* runs a whole paper in one sitting, in JLPT or NAT-TEST order with real breaks, and scores it in the parts of the real exam.
- **Readings and look-ups.** Kanji you have not met yet carry their reading. Outside exam conditions, tap a word in a text to see what it means.
- **Writing pad.** Trace each kana and kanji in stroke order, then write it from memory and have it checked.
- **Talk.** A speaking trainer built on the methods government language schools use to get people talking fast:
  - *Core 1,000*: the most frequent words in everyday Japanese. The first 100 cover about 63% of the words in a typical text, the first 1,000 about 87% (counting particles and endings).
  - *Anticipation*: see the English, say the Japanese in the pause, then hear the answer.
  - *Speech islands*: short talks about yourself, learned by heart.
  - *Survival tactics*: phrases for stalling, asking again, checking and steering a conversation.
  - *Pattern drills*: one sentence frame, many fillers.
  - *Missions*: role-plays from the shop counter to a job interview.
  - A ten-minute daily workout ties these together.
  - The microphone can check what you say (the phone's own speech recognition). In the version on claude.ai you can also talk freely with Claude.
- **Games, cheat sheets with a red sheet, and a score forecast** for the days you need something lighter.
- **Reminders on Android**: good morning, good evening and good night notes, which change depending on whether today's session is done.

Audio uses your device's Japanese text-to-speech voice. On Android, install the Google Japanese voice if no audio plays (Settings › System › Languages › Text-to-speech).

## Install

**Android:** download the newest APK from [`releases/`](releases/) on your phone, open it and allow installing from this source. Settings, *Check for updates* tells you when a new version is out.

**Coming from version 1 or 2?** Version 3 installs as a separate app with a yellow icon, because the key that signed the older versions was lost. To bring your progress:

1. In the old app, open Settings and tap *Copy progress code*.
2. In the new app, tap *I have progress in an older version* on the first screen (or Settings, *Paste a code*).
3. Check that your progress is there, then uninstall the old app.

**Web:** open `docs/index.html`, or the GitHub Pages site once Pages is turned on for this repository (Settings › Pages › Deploy from a branch › `main` / `docs`). It can be added to the home screen and works offline after the first visit.

## Versions

The current version is in [`docs/version.json`](docs/version.json), and the history is in [`CHANGELOG.md`](CHANGELOG.md). Version numbers follow `major.minor.patch`. Every release adds its APK to `releases/`.

## Building

```
python3 tools/build_levels.py --ds <datasets folder>   # only when the N4–N1 data changes (see ATTRIBUTION.md)
python3 tools/build_content.py                         # grammar, exam banks, readings and Talk content from content/ (pip: fugashi unidic-lite jamdict jamdict-data)
python3 tools/build_strokes.py <kanjivg folder>        # only when the stroke data changes
python3 tools/build.py                                 # the pages: dist/, docs/ and the Android page
python3 tools/tools_fonts.py <@fontsource folder>      # optional: font subsets for the offline Android page, then build.py again
KS_PASS=... android/build_apk.sh                       # the signed APK in releases/
node tests/levels.js && node tests/v3.js && node tests/talk.js && node tests/android.js   # needs Playwright
```

- `app/src/`: the app, plain JavaScript, bundled in file order into one page.
- `app/data/`: the N5 course and the generated N4–N1 packs.
- `content/`: hand-written grammar, exam questions and conversation content, as plain text.
- `android/`: the WebView wrapper (voice, microphone, notifications, saving reports, storage).
- `tools/`: build scripts. `tests/`: automated checks.

## Things to know

- The questions are written by an AI model (Claude) to the published question types. They have been checked by scripts and by reading through them, not by a Japanese teacher. If one looks wrong, trust your textbook and open an issue.
- The papers are shorter than the real exam, so a score shows where you stand on each type of question. It does not predict your exact result.
- `GEN` in `app/src/00-util.js` numbers the set of papers. Saved answers belong to one set, so raise it whenever exam content changes.
- Listening questions are read by a text-to-speech voice, not recorded speakers.
- Exam dates and registration details change. Check [jlpt.jp](https://www.jlpt.jp/e/) before you register.

Data sources and their licences are listed in [`ATTRIBUTION.md`](ATTRIBUTION.md).
