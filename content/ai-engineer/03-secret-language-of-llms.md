---
title: The Secret Language of LLMs
summary: What tokens are, how a tokenizer splits your text, why the same sentence can cost more in another language, and what the context window really holds.
---

# 03. The Secret Language of LLMs

In the last chapter I said that an LLM (Large Language Model) writes its answer one token at a time. But I did not explain what a token really is. This chapter does that.

It looks like a small topic, but it explains many things you will face while building with AI: why an API bill is higher than you expected, why a Hindi prompt can use more tokens than an English one, and why a chat forgets what you said earlier.

## Computers work with numbers

A neural network is a lot of maths. It multiplies and adds numbers. It cannot multiply the word "engineer". So the text has to become numbers before it reaches the model.

This happens in two steps:

1. The text is split into small pieces. Each piece is a **token**.
2. Each token is replaced with its number. This number is the **token ID**.

The program that does this is called a **tokenizer**. Here is a real example, with the tokenizer that OpenAI uses for GPT-4o and GPT-5:

```text
Text:       Asha Rao is a Software Engineer

Tokens:     [A] [sha] [ Rao] [ is] [ a] [ Software] [ Engineer]

Token IDs:  32  20531  171935  382  261  7564  40602
```

Look at two things. The name "Asha" became two tokens, but "Software" is one. And the space is not lost. It is joined to the start of the next word, so " Rao" with a space is one token.

When the model answers, the same thing happens in the other direction. The model gives token IDs, and the tokenizer changes them back into text.

```text
your text  ->  tokenizer  ->  token IDs  ->  model  ->  token IDs  ->  tokenizer  ->  answer
```

## Try it yourself

Type anything here and click the button. Try your own name, a word in capital letters, an emoji, and a line of code. Then change the tokenizer and see what happens to the same text.

```widget
tokenizer
```

These are OpenAI's tokenizers, because OpenAI has made them public. Other companies have their own. So the numbers here are correct for these models only.

## What is a token?

**A token is a unit of text, and the tokenizer decides what that unit is.**

That is the full definition. A token can be a word, a part of a word, a single character, a space, a punctuation mark, or even a part of an emoji. There is no fixed rule like "one word is one token".

| | Unit | "unbelievable!" becomes |
| :--- | :--- | :--- |
| Words | Split at spaces | `unbelievable!` (1) |
| Characters | Every letter and sign | `u n b e l i e v a b l e !` (13) |
| Tokens | Depends on the tokenizer | `un` `bel` `ievable` `!` with GPT-4o (4) |

For normal English, one token is about four characters, or about three quarters of a word. Use this only for a quick estimate. For a real number, count with the tokenizer of your model.

### Different models, different tokens

The same word can be split in different ways:

| Text | GPT-2 | GPT-4 | GPT-4o and GPT-5 |
| :--- | :--- | :--- | :--- |
| `unbelievable` | `un` `bel` `iev` `able` | `un` `belie` `vable` | `un` `bel` `ievable` |
| `strawberry` | `st` `raw` `berry` | `str` `aw` `berry` | `st` `raw` `berry` |

A new model version may come with a new tokenizer, or it may keep the old one. So when you change the model, count the tokens again. Also, a token ID from one tokenizer has no use in another one. The ID 32 means "A" in the three tokenizers above, but most other IDs are different.

The word "strawberry" also explains a known problem. Older models often gave the wrong count for the letter "r" in it. One reason is that the model does not receive ten letters. It receives three token IDs.

## Why not simply use words or characters?

This was the real problem people had. Both simple options have a weakness.

**Option 1: one number for each word.** Language has too many words. There are names, spelling mistakes, new words, and forms like "play", "plays", "played". The list would become huge, and a word that is not in the list could not be read at all.

**Option 2: one number for each character.** Now the list is small and no word is unknown. But every text becomes very long, and the model has to do more work to learn that `p`, `l`, `a`, `y` together mean something.

**The middle way is subword tokenization.** Common words stay as one token, and rare words are built from smaller pieces. It is like a box of building blocks. You have some big ready-made blocks for the things you build often, and small blocks for everything else.

The main benefit is that the pieces are **reusable**:

```text
tokenization          ->  [token] [ization]
internationalization  ->  [international] [ization]
```

The piece `ization` is stored once and used in many words. So the model can also read a word it has never seen before, because it knows the pieces.

## Vocabulary and token IDs

Every tokenizer has a **vocabulary**. It is the full list of tokens it knows, and each one has an ID. You can think of it as a big table with two columns:

| Token ID | Token |
| :--- | :--- |
| 2860 | `ization` |
| 10346 | `token` |
| 24912 | `hello` |

These IDs are from the GPT-4o tokenizer. The sizes are different for each one:

| Tokenizer | Used by | Vocabulary size |
| :--- | :--- | :--- |
| `r50k_base` | GPT-2, GPT-3 | About 50,000 |
| `cl100k_base` | GPT-4 | About 100,000 |
| `o200k_base` | GPT-4o, GPT-5 | About 200,000 |

**Is the token ID the meaning of the word?** No. It is only a position in the table, like a roll number in a class. Roll number 20 is not "more" than roll number 10. The model uses the ID to pick a list of numbers that it learned in training, and that list carries the meaning. It is called an **embedding**, and it is a topic for a later chapter.

**Is a bigger vocabulary always better?** No. A bigger vocabulary can give shorter token lists, which is good. But the model has to store more, and it has to choose the next token from a longer list. Very rare tokens also get less practice in training. So it is a balance.

## Byte Pair Encoding

How is the vocabulary made? Nobody writes it by hand. A method learns it from a large amount of text. The one used by the GPT models is **BPE (Byte Pair Encoding)**.

BPE started in 1994 as a method to compress files, by Philip Gage. Around 2015, researchers working on machine translation used it to split rare words into pieces, and later the GPT models used it too.

The idea is simple: **find the two neighbouring pieces that appear together most often, and join them into one. Then repeat.**

1. Start with the smallest pieces.
2. Count every pair of neighbours.
3. Join the most common pair. Add it to the vocabulary.
4. Repeat until the vocabulary has the size you want.

Suppose the training text has only these six words: play, playing, played, player, playing, reading. This code runs five steps:

```ts
const words = ['play', 'playing', 'played', 'player', 'playing', 'reading'];

// Start with single characters.
let pieces = words.map((word) => [...word]);

function mostCommonPair(list: string[][]): [string, string, number] | undefined {
  const counts = new Map<string, number>();
  for (const word of list) {
    for (let i = 0; i < word.length - 1; i++) {
      const pair = `${word[i]} ${word[i + 1]}`;
      counts.set(pair, (counts.get(pair) ?? 0) + 1);
    }
  }
  const [best] = [...counts].sort((a, b) => b[1] - a[1]);
  if (!best) return undefined;
  const [left, right] = best[0].split(' ');
  return [left, right, best[1]];
}

function merge(word: string[], left: string, right: string): string[] {
  const result: string[] = [];
  for (let i = 0; i < word.length; i++) {
    if (word[i] === left && word[i + 1] === right) {
      result.push(left + right);
      i++; // the right piece is already used
    } else {
      result.push(word[i]);
    }
  }
  return result;
}

for (let step = 1; step <= 5; step++) {
  const pair = mostCommonPair(pieces);
  if (!pair) break;
  const [left, right, count] = pair;
  pieces = pieces.map((word) => merge(word, left, right));
  console.log(`${step}. "${left}" + "${right}" (${count} times) -> "${left + right}"`);
}
console.log(pieces.map((word) => word.join('|')).join('  '));
```

The output:

```text
1. "p" + "l" (5 times) -> "pl"
2. "pl" + "a" (5 times) -> "pla"
3. "pla" + "y" (5 times) -> "play"
4. "i" + "n" (3 times) -> "in"
5. "in" + "g" (3 times) -> "ing"
play  play|ing  play|e|d  play|e|r  play|ing  r|e|a|d|ing
```

Nobody told the code that "play" is a word or that "ing" is an ending. It found them only by counting. And "read" is still in single letters, because it appeared only once.

**Why "byte"?** My code starts with characters, to keep it simple. The GPT tokenizers start with **bytes**, which are the small units a computer uses to store text. There are only 256 possible bytes, and any text in any language can be written with them. So no text is ever unknown to the tokenizer.

### Other methods

| Method | How it builds the vocabulary | Example of use |
| :--- | :--- | :--- |
| **BPE** | Joins the most frequent pair, again and again | GPT models |
| **WordPiece** | Also joins pairs, but picks the pair that makes the training text most likely, and not only the most frequent one | BERT, from Google |
| **Unigram** | Goes the other way: starts with a large list and removes the pieces that are least useful | T5, from Google |

You don't have to remember the maths. Just remember that there is more than one way, and the way decides the tokens.

## Token boundaries are not meaning boundaries

It is easy to think that a tokenizer splits words by meaning, like a grammar teacher. It does not. It follows what was frequent in its training text.

- `ization` looks like a proper ending. That is because it is frequent, not because the tokenizer knows grammar.
- `unbelievable` in GPT-4 becomes `un` `belie` `vable`. The meaningful split would be `un` `believe` `able`.

One more example is the word "bank". In "river bank" and "money bank", the token ` bank` has the same ID both times, 6922 in GPT-4o. The meaning is different, but the token is the same. The model finds the meaning later, from the words around it.

## What changes the number of tokens

These are real counts:

| Text | GPT-2 | GPT-4 | GPT-4o and GPT-5 | What it shows |
| :--- | :--- | :--- | :--- | :--- |
| `hello` | 1 | 1 | 1 | A common word |
| `HELLO` | 3 | 2 | 2 | Capital letters can cost more |
| `!!!???` | 2 | 2 | 2 | Repeated signs can be joined |
| `1234567890` | 4 | 4 | 4 | Long numbers are split |
| `a    b` (four spaces) | 5 | 3 | 3 | Spaces are also tokens |
| `const total = a + b;` | 7 | 7 | 7 | Every sign in code counts |
| 👍 | 2 | 3 | 1 | One emoji is not always one token |
| 👨‍👩‍👧‍👦 | 14 | 18 | 11 | One visible emoji, many tokens |

The family emoji looks like one character, but inside it is four people joined with invisible characters. That is why it needs so many tokens.

`hello`, `Hello` and ` hello` with a space in front are also three different tokens, with three different IDs.

### Tokenization fertility

**Tokenization fertility** tells you how many tokens are needed for one unit of language, normally one word. If a sentence has 10 words and becomes 15 tokens, the fertility is 1.5.

It is different for each language. I took one English sentence and the same sentence in Hindi:

| Sentence | Words | GPT-2 | GPT-4 | GPT-4o and GPT-5 |
| :--- | :--- | :--- | :--- | :--- |
| I am learning how language models read text. | 8 | 9 | 9 | 9 |
| मैं सीख रहा हूँ कि भाषा मॉडल टेक्स्ट कैसे पढ़ते हैं। | 11 | 81 | 56 | 15 |

The older tokenizers learned mostly from English text, so Hindi was broken into very small parts. The newer one has many more Hindi pieces.

This matters in real work. APIs normally charge by tokens. So if your users write in Hindi, Tamil or Arabic, test with their language, and not only with English.

## Context window

A model does not have unlimited memory. The **context window** is the maximum number of tokens it can work with in one request.

Think of a desk. You can read only the papers that are on the desk now. If the desk is full and you need a new paper, you have to remove something.

These things share the same desk:

- System instructions, which are the rules given by the app
- Your current prompt
- Previous messages in the chat
- Uploaded documents
- Retrieved information, for example from a web search
- Results that come back from tools
- The answer that the model is writing

Many people forget the last one. In most models, the answer also uses space in the window. So if your input fills almost everything, there is little space left for the answer.

Every model has a **maximum context length**. Some have a few thousand tokens, and some have a million or more. Many also have a separate, smaller limit for the output. These numbers change often, so check the documentation of your model.

### What happens when it is full?

The model does not decide this. The application does. And different applications do different things:

| What the app can do | The problem with it |
| :--- | :--- |
| Reject the request with an error | The user has to fix it |
| Cut some part of the input | An important part may be lost |
| Remove the oldest messages | The chat forgets how it started |
| Summarise the old messages | Small details are lost |
| Retrieve only the relevant sections | It may pick the wrong section |
| Ask the user to shorten the input | Extra work for the user |
| Split the work into many requests | Slower, and the results have to be joined |

In a real product you often use two or three of these together. For example, keep the last few messages as they are, and summarise everything before them.

### The chat you see is not always what the model sees

When you scroll up in a chat app, you can see every old message. It feels like the model also remembers all of them. But the app may have removed or summarised some of them to save space.

So the conversation on your screen and the text in the model's context are not always the same. If something from the start is important, write it again in your new message.

### A long prompt is not always a better prompt

If the window is large, why not send everything? There are three reasons:

1. **Cost:** you pay for every token you send.
2. **Speed:** more input takes more time.
3. **Quality:** the useful line can get lost between many lines that are not useful. Research has shown that models can miss information placed in the middle of a long input.

If a teammate asks you why a test fails, you send the error and the related file. You don't send the full repository. Do the same with a model: give everything it needs, and leave out what it does not need.

## Common misunderstandings

| What people think | What is true |
| :--- | :--- |
| One token is one word | A word can be one token or many |
| Every model uses the same tokenizer | Different models can split the same text differently |
| The token ID shows the meaning | It is only a position in the vocabulary |
| One emoji is one token | It can be one token or more than ten |
| A larger vocabulary is always better | It is a balance between shorter text and a bigger model |
| A larger context window means perfect memory | The model can still miss things, and the app may remove old messages |
| More tokens always give a better answer | Relevant tokens help. Extra ones add cost and can confuse the model |

## Questions and answers

**1. What is a token?**

It is a unit of text defined by the tokenizer. It can be a word, a part of a word, a character, a space or a sign.

**2. Why does a model need token IDs?**

Because a neural network works only with numbers. The tokenizer changes the text into IDs before the model, and changes the IDs back into text after it.

**3. Why do models use subwords and not full words?**

With full words, the vocabulary becomes huge and new words cannot be read. With subwords, common words stay short, and a new word can be built from known pieces.

**4. How does BPE build a vocabulary?**

It starts with the smallest pieces, finds the neighbouring pair that appears most often, and joins it into a new token. It repeats this until the vocabulary reaches the needed size.

**5. Does a token boundary show where the meaning changes?**

No. It comes from frequency in the training text. Sometimes it matches a real word part, and sometimes it does not.

**6. You move your app to a new model, and the same prompts now give a different bill. The price per token is the same. What could be the reason?**

The new model may use a different tokenizer, so the same text becomes a different number of tokens. The new model may also write longer answers. I would count the input and output tokens separately to find which one changed.

**7. Your app works well in English, but Hindi users reach the limit much earlier. Why?**

The tokenizer may need more tokens for each Hindi word, so the same message takes more space. I would measure it with real Hindi messages, and then compare with a model whose tokenizer handles Hindi better.

**8. A user says, "I told the bot my order number at the start, and now it has forgotten it." The message is still visible in the chat. What happened?**

The app probably removed or summarised the old messages to fit the context window. The screen shows the full history, but the model gets only what the app sends. A good fix is to store important facts like the order number separately, and send them with every request.

**9. Your document fits inside the context window. Should you always send the full document?**

Not always. It costs more, it is slower, and the model can miss the important part. If the question needs only one section, send that section. If it needs the full document, such as a summary, then send all of it.

## Exercise

Use the tokenizer in this chapter.

1. Write your full name in small letters, then in capital letters. Compare the number of tokens.
2. Write one sentence in English and the same sentence in your own language. Note the tokens per word for both, and then repeat it with the GPT-2 tokenizer.
3. Copy the BPE code and add the words "reader" and "reads" to the list. Before you run it, guess which pairs will be joined. Then increase the steps to 8 and check your guess.

**Hint:** for the third one, count how many times "r" is followed by "e" now. In the first run it was only once, so "read" stayed in single letters.

## Recap

- A model reads numbers. A tokenizer changes text into tokens, and each token has an ID.
- The tokenizer decides what a token is. It is not always a word, and it is not the same in every model.
- Subwords are the middle way: common words stay whole, and rare words are built from reusable pieces.
- BPE builds the vocabulary by joining the most frequent neighbours again and again.
- Token boundaries come from frequency, not from meaning.
- The context window is the limit for one request, and it is shared by the instructions, the history, the documents and the answer.
- When the window is full, the application decides what to remove. So the chat on your screen may not be what the model sees.
