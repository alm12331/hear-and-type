# hear-and-type

The logic behind "listen and type" language exercises: play a sentence, let the
learner type what they heard, and show them what their ear missed.

It has no dependencies and no UI, so you can use it with any framework.

I made it as a small, separate version of the idea behind
[Hearo](https://listen.playhearo.workers.dev), my English listening game.
Hearo's own code is not in this repository.

## Try it

Clone the repository, then:

```sh
npm run demo   # serves the folder; open /demo in your browser
npm test
```

## Check a whole sentence

```js
import { check } from "./src/index.js";

check("He stepped on my foot.", "he stepped my food");
// {
//   correct: false,
//   accuracy: 0.6,
//   words: [
//     { expected: "he",      typed: "he",      status: "correct" },
//     { expected: "stepped", typed: "stepped", status: "correct" },
//     { expected: "on",      typed: null,      status: "missing" },
//     { expected: "my",      typed: "my",      status: "correct" },
//     { expected: "foot",    typed: "food",    status: "wrong" }
//   ]
// }
```

Case, punctuation and accents are ignored. One missing word does not make the
words after it wrong.

## Fill in a line letter by letter

```js
import { Line } from "./src/index.js";

const line = new Line("I'm in.");
line.type("im i");   // spaces and punctuation are optional
line.hint();         // fixes the first wrong letter, or adds the next one
line.isCorrect;      // true
line.hints;          // 1
line.view();         // what to draw: one entry per character
```

`demo/index.html` is a complete example.

## Limits

- Words are compared as whole words, so "foot" and "feet" are simply different.
- Languages written without spaces, such as Chinese or Japanese, count as one
  long word in `check`. `Line` still works for them.
- In Arabic, letters such as أ and ا are treated as the same letter.

## Contributing

Issues and pull requests are welcome, especially test cases from languages
other than English.

## License

MIT
