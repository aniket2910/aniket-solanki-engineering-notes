---
title: Does ChatGPT Know, or Does It Guess?
summary: How a search engine and an LLM give you an answer in different ways, why an LLM can be wrong and still sound sure, and how tools help.
---

# 02. Does ChatGPT Know, or Does It Guess?

When I have a doubt, I can ask Google or I can ask ChatGPT. Both give me something useful, so it is easy to think they work in the same way. They don't. One finds information that already exists. The other writes a new answer.

This chapter gives the full picture in simple words. Topics like tokens, training, prompts and agents are big, so here I explain only what you need to follow along.

## Search engine and LLM

Suppose you want to know how to reverse a string in JavaScript.

- **Google** shows you links to pages where somebody has already explained it. You open a page, read it and decide if you trust it.
- **ChatGPT** writes an explanation for you, with code. It may not match any single page on the internet.

In one line: a **search engine retrieves** data that exists, and an **LLM (Large Language Model) generates** new text.

Think of a library. A search engine is the librarian who takes you to the right shelf. An LLM is a friend who has read a large number of books and answers from memory. The friend is faster and explains better, but can also remember something wrongly.

| | Search engine | LLM without tools |
| :--- | :--- | :--- |
| What it does | Finds existing pages | Writes a new answer |
| Where the answer comes from | An index of web pages | Patterns learned in training |
| Can you see the source? | Yes, you get the link | Not by default |
| New information | Yes, after the page is indexed | No, only up to its training data |
| How it can fail | The page itself is wrong or old | The generated text is wrong |

Today this line is less clear, because Google also shows AI answers and ChatGPT can also search the web. But inside, these are still two different jobs.

## How a search engine works

1. **Crawling:** programs called crawlers visit web pages and follow the links on them.
2. **Indexing:** the search engine stores which words and topics are on which page. It works like the index at the back of a book.
3. **Ranking:** when you search, it finds matching pages in the index and puts the most useful ones first. It looks at things like the meaning of your search, the quality of the page and how fresh it is.

So it does not read the whole internet when you press Enter. It searches the index it has already prepared.

## How an LLM writes an answer

An LLM writes its answer in small pieces. These pieces are called **tokens**. A token can be a full word or a part of a word.

1. The model reads your text.
2. It gives a probability to every token that can come next.
3. One token is picked.
4. That token is added to the text, and the same steps run again until the answer is complete.

For "The capital of France is", the probabilities can look like this. These numbers are made up to show the idea:

```text
Paris     92%
a          3%
located    2%
others     3%
```

The pick is not always the top one. Most chat tools allow some randomness, so the same question can give you a different answer next time. This is why people say that generation is **probabilistic**.

### A very small version in code

This code learns which word comes after which word, and then it guesses the next one. A real LLM is far more powerful, because it looks at the whole text before the gap and not only at the last word. But the loop is similar: predict, pick, repeat.

```ts
const text = 'the sky is blue . the sky is clear . the sky is blue . the sea is deep .';

// "Training": count which word comes after each word.
const counts = new Map<string, Map<string, number>>();
const words = text.split(' ');
for (let i = 0; i < words.length - 1; i++) {
  const next = counts.get(words[i]) ?? new Map<string, number>();
  next.set(words[i + 1], (next.get(words[i + 1]) ?? 0) + 1);
  counts.set(words[i], next);
}

// "Inference": pick the next word. A higher count means a higher chance.
function nextWord(word: string): string {
  const options = [...(counts.get(word) ?? new Map<string, number>())];
  const total = options.reduce((sum, [, count]) => sum + count, 0);
  let random = Math.random() * total;
  for (const [option, count] of options) {
    random -= count;
    if (random < 0) return option;
  }
  return '.';
}

let word = 'the';
const answer = [word];
while (word !== '.' && answer.length < 10) {
  word = nextWord(word);
  answer.push(word);
}
console.log(answer.join(' '));
```

Run it a few times. Sometimes you get "the sky is blue", which is fine. Sometimes you get "the sea is clear" or "the sky is deep". Those sentences are not in the text. The code joined known words in a new way, and it has no idea if the result is true.

### So does it know, or does it guess?

It predicts the next token, but it is not a random guess. To predict well, the model had to learn a lot of real patterns about language, facts and code. That is why it is right so often. But predicting the text and checking the truth are two different things, and the basic process does only the first one.

## Training and inference

- **Training** is when the model learns. It reads a huge amount of text and its internal numbers, called parameters, are adjusted. It takes a lot of time and money.
- **Inference** is when the trained model is used to produce an answer. It happens every time you send a message.

It is like studying for an exam and then writing the exam. During inference the parameters normally do not change. So if you correct ChatGPT in a chat, the model itself does not learn it at that moment. It only has your correction in the text of that chat. Some apps also save notes about you, and a company may use chats to train a later model, but these are separate steps.

## What is inside ChatGPT

ChatGPT is not only a model. It is a product built around a model:

```text
Base model           learned from a huge amount of text, continues any text
   +
Assistant training   learns to answer, follow instructions and be polite
   +
System instructions  rules given by the app before your message
   +
Guardrails           checks and limits for unsafe requests
   +
Tools                web search, code execution, files and more
   =
The chat assistant you use
```

- **Base model:** the model after the first big training. If you give it a question, it may continue with more questions, because it only learned to continue text.
- **Guardrails:** limits that stop harmful or unwanted output. Some are learned in training, and some are separate checks around the model.

### What knowledge does the model have?

The model does not keep a copy of the internet that it can open and read. Its knowledge is spread across its parameters as patterns. Common facts are usually strong, because they appeared many times. Rare facts are weak.

It also has a **knowledge cutoff**. This is the date after which its training data has little or nothing. If a library released a new version after that date, the model does not know about it unless somebody gives it that information.

So when ChatGPT tells you today's news, it did not remember it. The app searched the web, gave the results to the model, and the model wrote the answer from them.

## Hallucination

A **hallucination** is when the model gives false or made-up information as if it were true.

The dangerous part is the tone. A wrong answer can have the same good grammar and the same confidence as a correct one. I call this the illusion of certainty: the answer sounds sure, so you feel it is true.

This has caused real problems. In 2023, two lawyers in New York used ChatGPT for a court filing. It contained court cases that did not exist. They were fined 5,000 dollars.

### Why it happens

| Reason | What it means | Example |
| :--- | :--- | :--- |
| Limited knowledge | The topic was rare in the training data | A small library with very few users |
| Ambiguous question | The words have more than one meaning | "Tell me about Mercury": the planet or the metal? |
| Outdated knowledge | The fact changed after the cutoff | The latest version of a framework |
| False assumption | The question itself has a mistake | "Why did Einstein win the Nobel Prize for relativity?" He won it for the photoelectric effect. |
| Unreliable patterns | The training data had mistakes, or the pattern does not fit here | A common myth repeated on many websites |
| Made to give an answer | Training and tests often reward an answer more than "I don't know" | It is like a student who never leaves a question blank |
| Probabilistic generation | A less correct token can be picked, and the next tokens build on it | One wrong year, and then a full story around it |

### Types of hallucination

| Type | What it looks like |
| :--- | :--- |
| Invented facts | An event or a function that does not exist |
| Invented citations | A paper, a link or a court case that is not real |
| Invented combinations | Two real things joined wrongly, like a real author with a book they did not write |
| Outdated facts | Something that was true earlier, given as true today |
| False precision | "It improves speed by 37.4%", with no source for the number |
| Broken reasoning | The steps look logical, but one step is wrong, so the result is wrong |

As a developer, I watch for invented functions the most. The name looks exactly like something the library should have, and then the code fails.

## Why it sometimes says "I don't know"

If the model always predicts the next token, how does it refuse or say it is not sure? Because "I don't know" is also text that it can generate. These things make it more likely:

- **Assistant training:** people trained it with examples where the right reply is to admit it does not know.
- **System instructions:** the app may say, "Answer only from the given documents."
- **Weak patterns:** no answer is strong, so a reply that shows doubt becomes more likely.
- **Safety rules:** it may refuse a harmful request even when it has the information.
- **Tool requirements:** it needs live data, like today's weather, and has no tool to get it.
- **Your prompt:** you told it that "I don't know" is an acceptable answer.

So "I don't know" is not proof that the model checked its memory. And a confident answer is not proof that it is correct.

## How to cross-check an answer

| What you can say or do | How it helps | Its limit |
| :--- | :--- | :--- |
| "Are you sure?" | The model looks at the answer again and may find a mistake | It may also change a correct answer, only because you doubted it |
| "Answer only if you are sure, otherwise say you don't know" | It gives the model permission not to answer | It can still be wrong about how sure it is |
| "Tell me which parts are uncertain" | It shows you what to check first | The uncertainty is also generated text |
| "Give me the sources" | You get something you can verify | Sources can be invented, so open them |
| Use web search | The answer is based on real and recent pages | The page can be wrong, or the model can misread it |

The first four only change the prompt. They help, but they do not prove anything. For something important, like health, money, law or production code, check a trusted source yourself. For code, read the official docs and run it.

## How tools extend the model

A model alone can only produce text. It cannot open a website or look at your database. Tools give it these abilities:

| Tool | What it adds |
| :--- | :--- |
| Web search | Recent information |
| Calculator | Exact maths |
| Code execution | Runs code and sees the real output |
| Weather and location | Live data about a place |
| Email | Reads or sends messages |
| Database | Your application's data |
| Internal documents and files | Private information that was not in the training data |

The model does not run the tool itself. This is what happens:

```text
You: "Will it rain in Pune today?"
   |
Model writes a request:  getWeather("Pune")
   |
The app runs the tool and sends back:  "Rain, 24°C"
   |
Model writes the answer:  "Yes, rain is expected in Pune today. It is 24°C."
```

So the app is always in the middle, and it can decide which tools the model is allowed to use.

### Retrieval and generation together

Now join the two halves of this chapter. Search is good at finding facts. An LLM is good at writing a clear answer. If you use both, you get **RAG (Retrieval-Augmented Generation)**:

```text
question  ->  retrieve useful text  ->  give the text to the LLM  ->  answer based on it
```

- **Retrieval** brings the evidence from outside.
- **Generation** turns that evidence into a proper answer.

The text can come from the web, or from private data like your company's documents. It is like an open-book exam: the student does not depend only on memory.

**Important:** tools reduce errors, but they do not remove them completely. The search can bring a wrong page, the model can misread a correct page, or it can send the wrong input to a tool.

## Does the model know itself?

If you ask ChatGPT "Which model are you?" or "What is your knowledge cutoff?", it answers like a person who knows about themselves. But it cannot look inside itself to read these details. Its answer comes from four places:

- **Training:** text and examples about itself. This can be old, because much of the text was written before the model was released.
- **Context:** what was said earlier in this chat.
- **System instructions:** the app may tell it its name, today's date and its rules.
- **Tools:** the list of tools the app has given it.

So the same model can describe itself differently in two apps. If you need the exact model name or cutoff, check the official documentation.

## Everything together

| System | How it works | Good for | Main weakness |
| :--- | :--- | :--- | :--- |
| Search engine | Finds existing pages | Sources and recent facts | You have to read and compare the pages |
| Base model | Continues the text | A base to build an assistant on | Does not reliably follow instructions |
| Chat assistant | Base model with assistant training, instructions and guardrails | Explaining, writing, coding | Can hallucinate |
| LLM with web search or private data | Retrieves first, then generates | Answers that need recent or private facts | Depends on what was retrieved |

## Questions and answers

**1. What is the main difference between a search engine and an LLM?**

A search engine retrieves pages that already exist. An LLM generates new text from the patterns it learned in training.

**2. Does ChatGPT know the answer, or does it guess?**

It predicts the next token based on learned patterns. These patterns contain a lot of correct knowledge, so it is often right. But the basic process does not check if the answer is true.

**3. What is the difference between training and inference?**

In training, the model learns and its parameters change. In inference, the trained model is used to generate an answer, and its parameters normally stay the same.

**4. A model has a knowledge cutoff. Then how can ChatGPT tell me today's news?**

The app uses web search and gives the results to the model as text. The model writes the answer from that text.

**5. Why does a hallucination sound so confident?**

Because the model learned to write fluent text, and the tone does not depend on whether the fact is correct.

**6. You ask "Are you sure?" and the model changes its answer. Is the new answer correct?**

Not necessarily. It may have found a real mistake, or it may only be agreeing with your doubt. You need to check it from another source.

**7. Your company chatbot must answer from the leave policy, which is a private document. Is a better prompt enough?**

No. The policy was not in the training data, so the model cannot know it. The app has to find the right part of the document and give it to the model. This is RAG.

**8. If RAG gives the model real documents, can it still be wrong?**

Yes. The retrieval can bring the wrong or an old document, and the model can misread the right one. Showing the source with the answer helps the user verify it.

## Exercise

Pick a small library that you know well, and use an AI chat with web search turned off.

1. Ask three questions: one common, one about a rare option, and one about a function that does not exist. Ask the last one as if the function were real.
2. Check every answer in the official docs. For each wrong answer, name the type of hallucination from the table above.
3. Turn on web search and ask the same questions again. Note what improved and what is still wrong.

**Hint:** the third question has a false assumption inside it. See if the model corrects you or goes along with it.

## Recap

- A search engine retrieves. An LLM generates, one token at a time.
- The model learns during training and answers during inference. Its own knowledge stops at the cutoff.
- A hallucination is false information given as true. A confident tone does not mean the answer is correct.
- Prompts like "are you sure?" can help, but only a trusted source can confirm the answer.
- Tools give the model new information and abilities. Retrieval and generation together are called RAG.
- Tools reduce mistakes, but they do not remove all of them.
