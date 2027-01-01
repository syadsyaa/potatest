<p align="center">
  <img width="100%" src="assets/banner.jpg" alt="PotaTest — Think. Code. Prove it. Tato holds a clipboard with a check mark.">
</p>

<p align="center">
  <a href="#run-potatest"><strong>Run PotaTest</strong></a> ·
  <a href="#quick-test">Take the quick test</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="https://github.com/syadsyaa/potatest/issues/new">Suggest a question</a>
</p>

**PotaTest** is a JavaScript practice app in Indonesian. Predict output, find bugs and review your mistakes with Tato. Try the three questions below on GitHub or run the full app locally.

## Run PotaTest

Use Node.js 22 or newer.

```sh
git clone https://github.com/syadsyaa/potatest.git
cd potatest
npm ci
npm start
```

Open [localhost on port 4173](http://127.0.0.1:4173). The local server serves only [public/](public/). Run `npm run build` before publishing that directory. Without Supabase settings the app runs in guest mode.

| Mode | Questions | Feedback |
| --- | ---: | --- |
| Tantangan Harian | 5 per local calendar day | Check each answer |
| Tes Kilat | 5 random | Check each answer |
| Cari Bug | 4 fixes to choose | Check each answer |
| Simulasi Ujian | 12 in 15 minutes | Review after submission |
| Bank Soal | 4 per topic | Check each answer |

All modes draw from the same 16 questions. In practice, **Periksa** locks your answer. In an exam, use **Tandai** to flag questions and **Kumpulkan** to submit. Leaving the page does not pause the timer. If the browser was closed, the app checks the deadline when it reopens. Unanswered questions count as incorrect.

**Progres** shows accuracy across attempts, weakest topics first, and a history of completed sessions. Each correct answer earns 10 XP, including retries. Topic coverage counts each question only once. Finish a session on consecutive days to keep your streak.

Guest progress and one active session stay in local storage for this browser and origin. To delete them, select **Progres → Hapus progres lokal**. Use the same browser and address to resume. The client contains the answer key and uses your device clock, so use this for self-assessment only.

With [Supabase configured](SUPABASE.md), select **Masuk** to sign in with an enabled Google or GitHub account. **Akun → Salin progres tamu ke akun** copies guest progress into an empty account. Wait for **Tersimpan di akun** before switching devices. Select **Akun → Keluar dari akun** to return to guest mode.

## Quick test

Give yourself one point for each correct prediction. Try all three before running the code.

### 01 · Which line runs first?

```js
console.log("A")
Promise.resolve().then(() => console.log("B"))
console.log("C")
```

<details>
<summary>Reveal the order</summary>

**A → C → B.** The two direct calls run first. Even though the promise is already fulfilled, its callback waits in the microtask queue until the current synchronous code finishes.

</details>

### 02 · Which score comes first?

```js
const scores = [3, 10, 2]
console.log(scores.sort()[0])
```

<details>
<summary>Reveal the result</summary>

**10.** By default, JavaScript compares the string forms of the numbers. The first character in `"10"` comes before `"2"`. To put the lowest number first, use `scores.sort((a, b) => a - b)`.

</details>

### 03 · Did the original array change?

```js
const answers = ["A", "B"]
const review = answers
review.pop()
console.log(answers.length)
```

<details>
<summary>Reveal the result and fix</summary>

**1.** Both variables refer to the same array. Removing the last item through `review` also changes what you see through `answers`. Use `const review = [...answers]` to make a separate array before calling `pop()`.

</details>

**How did you do?** If you missed a question, change one line and predict the new result. Got all three? Explain why the fixes in questions 2 and 3 work.

## Development

Run unit tests with `npm test`. For browser tests, install the development dependencies and Chromium first.

```sh
npm ci
npx playwright install chromium
npm run test:ui
```

To use an installed Chromium-based browser instead, set `BROWSER_PATH` to its executable path. The tests start a separate local server on port 4174.

- [Question bank](public/questions.js) uses stable IDs and zero-based answer indices. Keep existing IDs and choice indices stable for saved attempts.
- [Quiz engine](public/engine.js) handles selection, answer locking, scoring and streaks.
- [Views](public/views.js) and [styles](public/style.css) define the interface. [App](public/app.js) handles navigation, timer and persistence.
- [Third-party notices](public/assets/NOTICE.txt) cover the self-hosted fonts and icons.

The original [console](console.js) and [sorting](sort.js) examples remain available as standalone Node.js scripts.

## Roadmap

- [x] Topic practice with explanations and session recovery
- [x] Timed mock exams with flags, automatic submission and review
- [ ] A larger question bank with difficulty levels
- [ ] Coding challenges with isolated execution and test cases

<p align="center">
  <a href="assets/tato.png"><img src="assets/tato.png" width="96" alt="Tato, the PotaTest mascot"></a><br>
  <strong>Meet Tato</strong><br>
  Have a tricky example? <a href="https://github.com/syadsyaa/potatest/issues/new">Send Tato a question</a> with the code, expected output and explanation.
</p>
