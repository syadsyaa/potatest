<p align="center">
  <img width="100%" src="assets/banner.jpg" alt="PotaTest — Think. Code. Prove it. Tato holds a clipboard with a check mark.">
</p>

<p align="center">
  <a href="#quick-test"><strong>Take the quick test</strong></a> ·
  <a href="#practice-locally">Practice locally</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="https://github.com/syadsyaa/potatest/issues/new">Suggest a question</a>
</p>

**PotaTest** is a JavaScript quiz project. Read a snippet, predict what happens, then open the answer to check your reasoning. Start here on GitHub without installing anything.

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

## Practice locally

Run each snippet separately in Node.js. To explore the two original examples, clone the repository and run these commands. There are no dependencies to install.

```sh
git clone https://github.com/syadsyaa/potatest.git
cd potatest
node console.js
node sort.js
```

[console.js](console.js) prints `hello world` twice. [sort.js](sort.js) sorts an already ordered array without printing it. Replace the values with `['3', '10', '2']` and add `console.log(sorting_stuff)` at the end to see question 2 in action.

## Roadmap

The quiz above is self-scored. The web platform is still in planning.

- [ ] Topic-based question sets with hints and explanations
- [ ] Debugging challenges with runnable tests
- [ ] Timed mock exams with a score breakdown

<p align="center">
  <a href="assets/tato.png"><img src="assets/tato.png" width="96" alt="Tato, the PotaTest mascot"></a><br>
  <strong>Meet Tato</strong><br>
  Have a tricky example? <a href="https://github.com/syadsyaa/potatest/issues/new">Send Tato a question</a> with the code, expected output and explanation.
</p>
