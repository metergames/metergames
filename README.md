# Ryan Morov

I'm a software developer in the Montréal area. I build AI tools, web apps and games, and I work on AI and computer vision as an intern at CAE.

**I'm looking for a summer 2027 internship** in applied AI, computer vision or developer tools. I finish my Computer Science DEC at John Abbott College in May 2027, then it's Computer Science at Concordia in the fall.

**[Portfolio](https://ryan.morov.ca)** · **[LinkedIn](https://www.linkedin.com/in/ryan-morov)**

## What I've made

<p>
  <a href="https://tightbay.com"><img src=".github/images/tightbay.webp" width="49%" alt="Tightbay: a tanker truck backing across railway tracks into a marked bay between shipping containers"></a>
  <a href="https://play.google.com/store/apps/details?id=ca.metergames.cipher"><img src=".github/images/cipher.webp" width="49%" alt="Cipher: four phone screens showing the daily puzzle, a letter grid, the lessons page and the Cosmos puzzle pack"></a>
</p>

- **[Tightbay](https://tightbay.com)** is a daily trailer-parking game in the browser. The physics gives the same result everywhere, so the server can replay each run from its steering and pedals and work out the time itself. *TypeScript, Three.js, Cloudflare Workers, 1,000+ automated tests*
- **[Cipher](https://play.google.com/store/apps/details?id=ca.metergames.cipher)** is a daily codebreaking game for Android, with a puzzle for every day through the end of 2027. *Kotlin, Jetpack Compose*
- **[Parker](https://metergames.itch.io/parker)** is a PC parking game with 46 cars. I wrote a Unity tool for it that cut the time to build a level from about 15 minutes to under 1. *C#, Unity*
- **[Pit Wall](https://metergames.github.io/f1-pit-wall/)** is a Formula 1 dashboard with race results, standings and driver pages ([code](https://github.com/metergames/f1-pit-wall)). *React, TypeScript*
- **[StudySnap](https://github.com/metergames/study-snap)** is a Windows flashcard app that turns PDF and Word notes into draft cards. It started as a school project. *C#, WPF*

The code for Tightbay and Cipher is private, but I'm happy to walk you through it.

## At CAE

I've been a software developer intern since June 2026.

- **Airport chart comparison, in daily use.** It finds what changed in Jeppesen airport charts. I took over the prototype, reworked it and put it into production. New charts arrive every two weeks, and it saves one to two hours per airport each time.
- **Roof recognition.** I trained a ResNet50 model in-house that recognizes roof types in satellite images with about 88% accuracy, so the 3D buildings CAE generates match the real ones.
- **Building textures, early stage.** I'm just starting on AI-generated textures for those buildings.

## Open source

I have [more than 30 merged pull requests](https://github.com/search?q=is%3Apr+is%3Amerged+author%3Ametergames+-user%3Ametergames&type=pullrequests) so far.

- **[PhoneBox](https://github.com/ersinkoc/phonebox)** turns an old phone into a control panel for a computer. My [25+ pull requests](https://github.com/ersinkoc/phonebox/pulls?q=is%3Apr+is%3Amerged+author%3Ametergames) in JavaScript, C# and Kotlin include drag-to-swap layout editing, a music visualizer page, custom phone vibrations when an AI session finishes, fixes for clipped displays, and UI tests split into six parallel jobs.
- **[Plannotator](https://github.com/backnotprop/plannotator)**: restored notes along with saved review drafts, and fixed search and launch bugs.
- **[ScreenToGif](https://github.com/NickeManarin/ScreenToGif)**: added a setting to hide its taskbar icons.
- **[Passman for Android](https://github.com/nextcloud/passman-android)**: added separate colours for letters, digits and symbols in revealed passwords.
- **[Markdown Reader](https://github.com/petertzy/markdown-reader)**: added keyboard shortcuts and a shortcut menu.

## How I work

I work with Claude Code, Codex and GitHub Copilot every day. I set the direction, test the results and decide what ships. On Tightbay, I run several agents in parallel, each in its own copy of the code. Written project rules, a log of more than 250 design decisions and automated tests keep them on track.

- **Languages:** Python, C#, Kotlin, TypeScript, JavaScript, SQL
- **AI and vision:** PyTorch, OpenCV, NumPy, OCR, QGIS
- **Web and apps:** React, Three.js, Cloudflare Workers, Docker, Android, .NET, WPF, Unity
