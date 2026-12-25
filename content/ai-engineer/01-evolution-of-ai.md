---
title: The Evolution of AI
summary: How AI started in 1950, what each stage could not do, and how it reached large language models and agents.
---

# 01. The Evolution of AI

I use AI tools almost every day as a developer. But for a long time I did not know how AI reached this point. It looked like everything started with ChatGPT in 2022. That is not true. The main question behind AI is more than 75 years old.

In this chapter I go through that story from the start. The pattern is simple: people tried one idea, it worked up to some point, then it hit a limit. The next idea came to solve that limit. If you remember the limits, you don't have to memorise the dates.

## What is Artificial Intelligence?

Think about some things people do every day. You recognise a friend's face. You understand a sentence. You drive through traffic. You suggest a movie to someone because you know their taste. All of these need intelligence.

**Artificial Intelligence (AI)** is the field of making machines do tasks that normally need human intelligence.

This definition does not say how the machine does it. One machine can follow rules written by a person. Another machine can learn from examples. Both come under AI. This is important, because the "how" is the part that kept changing over the years.

## 1950: Can a machine think?

The first electronic computers were built in the 1940s. They could calculate much faster than people. So a natural question came up: if a machine can calculate, can it also think?

Alan Turing, a British mathematician, wrote about this in 1950, in a paper called "Computing Machinery and Intelligence". He saw one problem with the question. Nobody agrees on what "think" means, so nobody can answer it. So he replaced it with a test, and he called it the imitation game. Today it is known as the **Turing Test**.

It works like this:

```text
              Judge (a person)
             types the questions
              /              \
             /                \
        Player A            Player B
        a person            a machine
             \                /
              \              /
          both reply only in text

   The judge has to say which one is the machine.
```

The judge cannot see or hear the players. If the judge cannot reliably tell which one is the machine, the machine passes the test.

The useful part of this idea is that it checks behaviour. It does not try to look inside the machine. But this is also its weakness. A machine can sound like a person and still not understand what it is saying. People still argue about this today with chatbots.

## 1956: The field gets a name

In 1950, the name "Artificial Intelligence" did not exist. John McCarthy and three other researchers used it in 1955, in a proposal for a summer workshop. The workshop happened in 1956 at Dartmouth College in the United States. Most people take it as the start of AI as a research field.

The proposal had one bold belief: if you can describe any part of learning or intelligence exactly enough, then a machine can be made to simulate it.

This belief decided the direction for many years. If intelligence can be described exactly, then the job is to write that description down. And in a computer, a written description is a set of rules.

## 1950s to 1980s: Rule-based AI

In this period, a lot of AI work was about writing rules by hand. As a developer, you already know the basic form of it: `if` and `else`.

Suppose you want to stop spam emails. You can write this:

```ts
const spamWords = ['free', 'lottery', 'winner'];

function isSpamByRules(message: string): boolean {
  const words = message.toLowerCase().split(/\W+/);
  return words.some((word) => spamWords.includes(word));
}

isSpamByRules('You are a lottery winner');              // true
isSpamByRules('Click today to claim your reward');      // false, but it is spam
```

The second message is spam, but no rule catches it. So you add the word "reward". Then the spammer writes "prize". You add "prize", and now a real email about a school prize goes to the spam folder. This work never ends.

**Expert systems** were the serious version of this idea. Engineers talked to an expert, such as a doctor, and wrote the expert's knowledge as rules. Two known examples:

- **MYCIN**, built at Stanford University in the 1970s, had around 600 rules. It suggested which bacteria could be causing an infection, and which medicine to give.
- **XCON**, used at a computer company called DEC (Digital Equipment Corporation) from 1980, checked customer orders and chose the right computer parts. It gave real business value.

But XCON also showed the limit. By 1987 it had grown to about 6,200 rules, and around half of them had to change every year. It became very hard to maintain.

There was one more limit, and it was bigger. People cannot write rules for everything they know. You can recognise a cat in one second. Now try to write the exact rules for it. Pointed ears? Some cats have folded ears. Four legs? The cat may be sitting. You know the answer, but you cannot describe how you know it.

## The AI winters

An **AI winter** is a period when interest and funding for AI dropped. It happened because the promises were big and the results were small. There were two major ones:

| Period (approximate) | What happened |
| :--- | :--- |
| 1974 to 1980 | Early promises were not met. A 1973 report for the UK Parliament strongly criticised the results, and funding was cut. |
| 1987 to the 1990s | The special computers made for AI lost their market, and expert systems were too costly to maintain. |

People did not stop working on AI in these years. Important research continued, but with less money and less attention.

There were three practical reasons behind the slow progress: computers were weak, there was not enough digital data, and the methods were limited. Keep these three in mind: **computing power, data and algorithms**. When all three improved, AI also improved.

## A small question: is it artificial or synthetic?

In the 1980s, the philosopher John Haugeland raised a question about the word "artificial". He compared two kinds of diamonds. A simulated diamond only looks like a diamond. A synthetic diamond is made in a lab, but it is a real diamond.

So what is machine intelligence? Is it only an imitation, or is it real intelligence that was made in a different way? People who believe the second one prefer the name **synthetic intelligence**.

It is a question about meaning, and it does not have a settled answer. The term does not mean that machines are already smarter than humans. In daily work, everyone uses the name AI, and I use the same in this course.

## 1997: Deep Blue beats the chess champion

In 1997, a computer from IBM (International Business Machines) called **Deep Blue** played six games against Garry Kasparov, the world chess champion. Deep Blue won the match with 3½ points against 2½. It was news all over the world.

Did it think like Kasparov? No. Deep Blue looked at a huge number of possible moves, around 200 million positions in one second. It gave a score to each position and picked the move with the best result. A lot of its chess knowledge was put in by people.

So was it AI? Yes, by the definition at the start of this chapter, because playing chess at that level normally needs human intelligence. But it was not learning from examples, the way modern AI does. And it could do only one thing. It could beat the world chess champion, but it could not play even a simple card game. This is called **narrow AI**.

## Machine Learning: learn from examples

The next idea changes the job of the programmer. **Machine Learning (ML)** means you don't write the rules. You give the machine many examples, and it finds the patterns by itself.

```text
Rule-based:         rules + data      ->  answers
Machine learning:   data + answers    ->  a model (the learned pattern)
```

The idea was not new. Arthur Samuel from IBM used the term "machine learning" in 1959, when he worked on a program that got better at the game of checkers. But it became widely useful from the 1990s, when more data and better computers were available.

Here is the same spam problem, but now the code learns from examples:

```ts
type Example = { text: string; spam: boolean };

const examples: Example[] = [
  { text: 'claim your reward today', spam: true },
  { text: 'you won a cash reward', spam: true },
  { text: 'urgent click to claim cash', spam: true },
  { text: 'meeting moved to today', spam: false },
  { text: 'your invoice is attached', spam: false },
  { text: 'lunch at one today', spam: false },
];

const wordsOf = (text: string) => text.toLowerCase().split(/\W+/).filter(Boolean);

// Training: +1 when a word is seen in spam, -1 when it is seen in a normal message
function train(data: Example[]): Map<string, number> {
  const scores = new Map<string, number>();
  for (const { text, spam } of data) {
    for (const word of wordsOf(text)) {
      scores.set(word, (scores.get(word) ?? 0) + (spam ? 1 : -1));
    }
  }
  return scores;
}

// Prediction: add the scores of all the words
function isSpamByLearning(message: string, scores: Map<string, number>): boolean {
  const total = wordsOf(message).reduce((sum, word) => sum + (scores.get(word) ?? 0), 0);
  return total > 0;
}

const scores = train(examples);
isSpamByLearning('Click today to claim your reward', scores);   // true
isSpamByLearning('Your meeting is today', scores);              // false
```

I never wrote a rule that says "reward" is a bad word. The code found it from the examples. If the spammers change their words, I add new examples and train again. The code stays the same.

This is a very small version. Real systems use better maths and much more data, but the main idea is the same.

**The limit:** in classic machine learning, a person still had to decide what the machine should look at. In my code, I decided that it should count words. For an image, someone had to choose things like edges, colours and shapes. These are called **features**. For images and speech, choosing good features by hand was very difficult.

## Deep Learning: the machine finds the features also

Your brain has billions of cells called neurons, and they are connected to each other. Researchers took a simple idea from this and made the **neural network**. It has many small units connected in layers. Each connection has a number, called a **weight**. The weight decides how strongly one unit affects the next one.

```text
 image  ->  [ layer 1 ]  ->  [ layer 2 ]  ->  [ layer 3 ]  ->  "cat"
             edges           ears, eyes       full face
```

This picture is simplified, but it shows the main point. The first layers find simple things, and the later layers join them into bigger things. Nobody tells the network to look for ears. It finds the useful features during training.

Training is a loop:

1. Show the network an image, and let it guess.
2. Compare the guess with the correct answer.
3. Change the weights a little, so the next guess is less wrong.
4. Repeat this with a very large number of examples.

**Deep Learning** is machine learning that uses neural networks with many layers. The word "deep" only means many layers. It does not mean deep understanding. And the network is inspired by the brain, but it does not work the same way as a real brain.

This idea is also old. Frank Rosenblatt presented an early neural network, called the perceptron, in the late 1950s. In 1986, a well-known paper showed how to train networks with more layers, using a method called backpropagation. So why did it take so long to become popular? Because of the same three things from before:

- **Data:** the internet produced a very large amount of text, images and video.
- **Computing power:** a GPU (Graphics Processing Unit) was made for games, and it can do many small calculations at the same time. Neural networks need exactly this kind of work.
- **Algorithms:** researchers found better ways to train deep networks.

Here is how the three terms fit together:

```text
+--------------------------------------------+
| Artificial Intelligence                    |
|   +------------------------------------+   |
|   | Machine Learning                   |   |
|   |   +----------------------------+   |   |
|   |   | Deep Learning              |   |   |
|   |   +----------------------------+   |   |
|   +------------------------------------+   |
+--------------------------------------------+
```

All deep learning is machine learning, and all machine learning is AI. But it is not true the other way. MYCIN was AI, and it was not machine learning.

## 2012: Machines start to see

**Computer vision** is the part of AI that works with images and video. It needed one thing badly, and that was a large set of labelled images. Fei-Fei Li started working on this in 2006, and her team built **ImageNet**. It has more than 14 million images in more than 20,000 categories, and people labelled them by hand.

There was also a yearly competition based on ImageNet. In 2012, Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton entered it with a deep neural network called **AlexNet**. For the competition, it was trained on about 1.2 million images from 1,000 categories, using two gaming GPUs.

The network gave five guesses for every image. The correct answer was missing from those five guesses only 15.3% of the time. The second-best team was more than 10 percentage points behind.

After this result, many researchers moved to deep learning. Today the same family of ideas is used in face unlock, in reading X-ray images, in self-driving systems and in shopping apps that search by photo.

In 2016, there was one more big moment. **AlphaGo**, built by DeepMind (a Google company), beat Lee Sedol, one of the best players of the board game Go, by 4 games to 1. Go has far too many possible positions to check the way Deep Blue checked chess. So AlphaGo used neural networks to decide which moves were worth checking. It learned from human games, and also by playing against itself.

## Why language was difficult

**Natural Language Processing (NLP)** is the part of AI that works with human language. Text looks easier than images, because it is only words. But the same words can mean different things.

**Example 1: one word, two meanings.** "This bag is light." "Please switch on the light." The word "light" is the same, but the meaning is different. You know it only from the words around it.

**Example 2: one sentence, two meanings.** "I called the customer from Delhi." Is the customer from Delhi, or was I in Delhi when I called? Even a person cannot be sure without more information.

So to understand language, a machine needs **context**. This is how the methods improved:

| Method | What it does | Where it fails |
| :--- | :--- | :--- |
| **Bag of words** | Counts the words in a text | It forgets the order. "Dog bites man" and "man bites dog" look the same. |
| **N-gram** | Looks at a few words together, such as 2 or 3 | It sees only the nearby words. |
| **RNN** (Recurrent Neural Network) | Reads one word at a time and carries a memory forward | The memory of early words becomes weak in long text. |
| **LSTM** (Long Short-Term Memory, 1997) | An RNN with better control over what to keep and what to forget | It is better with long text, but still struggles when the text is very long. It also reads one word after another, so training is slow. |

My spam code above is a bag of words. So now you also know its main weakness.

You can compare an RNN with a person who listens to a two-hour meeting without taking notes. At the end, they remember the last part well, but the first ten minutes are not clear.

## 2017: Transformers

In 2017, eight researchers working at Google published a paper called "Attention Is All You Need". It introduced a new design for neural networks, called the **Transformer**.

The main idea is **attention**. For every word, the model checks which other words in the text are important for it. Attention was already used together with RNNs from around 2014. The new step was to remove the RNN part and build the model mainly on attention.

Look at these two sentences:

- "The laptop did not fit in the bag because **it** was too big."
- "The laptop did not fit in the bag because **it** was too small."

Only one word changed. But in the first sentence "it" is the laptop, and in the second one "it" is the bag. You did this without any effort. With attention, a model can connect "it" with the right word, because it can look at all the words together.

If the RNN is the person without notes, then the Transformer has the full written record of the meeting on the table. It can go directly to any line.

There are two big benefits:

1. **Better context.** A word can connect directly to a word that is far away.
2. **Faster training.** The model does not have to read the training text one word after another. It can process many words at the same time, and this suits GPUs very well. So it became possible to train on much more data.

Most of the well-known AI chat tools today are built on the Transformer or on designs that came from it. It deserves its own chapter, so here I am covering only the idea.

## Large Language Models

A **Large Language Model (LLM)** is a very large neural network, usually a Transformer, that is trained on a huge amount of text.

The basic training task is surprisingly simple: look at some text, and predict what comes next. For "The capital of France is", a good prediction is "Paris". To do this well on billions of sentences, the model has to pick up grammar, facts, writing styles, and also how code is written.

GPT stands for **Generative Pre-trained Transformer**. OpenAI introduced the first one in 2018. GPT-3 came in 2020 with 175 billion **parameters**. Parameters are the numbers inside the model that are set during training, mostly the weights.

Training a model like this needs a lot of data, thousands of GPUs, electricity and skilled people. So only a limited number of companies and countries can build the largest models from the start. But you don't have to build one. You can use an existing model through an API, and build your product on top of it. That is the main work of an AI Engineer.

**The limit:** an LLM predicts text that is likely. Likely text is not always true. So a model can give a wrong answer in a very confident way. This is called a **hallucination**.

## Generative AI

Earlier, most AI systems were made to choose or predict something:

- **Classification:** is this email spam or not?
- **Prediction:** how many orders will come next week?
- **Recommendation:** which movie should this user watch next?

**Generative AI** creates new content, such as text, images, audio, video or code. An LLM is one type of generative AI, for text. When one model can work with more than one type of content, for example text and images, it is called **multimodal**.

One thing to be careful about: generated content is not automatically free from copyright. The laws are different in each country, and many questions are still open. So check this before you use generated content in a product.

## November 2022: ChatGPT

OpenAI released **ChatGPT** on 30 November 2022. The technology behind it was already there for some time. Developers could use GPT-3 from 2020, first through a waiting list. So why did ChatGPT change everything?

Because now anyone could use it. You open a page, type in normal language, and get an answer. OpenAI had also trained the model with feedback from people, so it was better at following instructions and having a conversation. It got one million users in five days, and an estimated 100 million users in about two months.

After that, many companies moved fast. In 2023, Anthropic released Claude, Google released Bard (now called Gemini), and xAI released Grok. In January 2025, the Chinese company DeepSeek got worldwide attention with its R1 model.

As a developer, I take one lesson from this. The model was important, but the simple product around it brought it to everyone.

## Now: Agentic AI

A chatbot gives you an answer. An **AI agent** can also take actions to finish a task. It uses an LLM to decide the next step, and it uses tools to do that step.

```text
goal  ->  decide the next step  ->  use a tool  ->  check the result
               ^                                        |
               |________ not finished yet ______________|
```

Suppose you ask, "Why is this test failing?" A simple chatbot can only guess from the text you give. A coding agent can open the files, run the test, read the error, change the code and run the test again.

The tools can be a web search, a database, an API or a terminal. This became a major focus of the industry around 2025.

Agents also make mistakes. And a wrong action is more serious than a wrong answer, because it can delete data or send a wrong email. So limits, checks and human approval are an important part of building agents.

## The full timeline

| Year | What happened | Why it matters |
| :--- | :--- | :--- |
| 1950 | Alan Turing describes the imitation game | It gave a way to test machine intelligence |
| 1956 | Dartmouth workshop | AI became a research field |
| 1950s to 1980s | Rule-based AI and expert systems | Showed the value and the limit of rules written by hand |
| 1974 to 1980 | First AI winter | Funding dropped because the results were less than the promises |
| 1986 | Backpropagation becomes well known | It made training networks with more layers practical |
| 1987 to the 1990s | Second AI winter | Expert systems were too costly to maintain |
| 1997 | Deep Blue beats Garry Kasparov | Strong search and computing power won at chess |
| 1990s to 2000s | Machine learning grows | Machines learn patterns from data |
| 2012 | AlexNet wins the ImageNet competition | Deep learning became the main direction |
| 2016 | AlphaGo beats Lee Sedol | Learning and search together won at Go |
| 2017 | The Transformer paper | It is the base of modern LLMs |
| 2022 | ChatGPT is released | AI reached the general public |
| Around 2025 | Agentic AI becomes a major focus | AI starts to take actions with tools |

And here is the same story as a chain of limits:

```text
Rules            ->  limit: nobody can write a rule for everything
Machine learning ->  limit: a person has to choose the features
Deep learning    ->  limit: RNNs lose context in long text, and train slowly
Transformers     ->  made very large language models practical
LLMs             ->  limit: they only reply with text
Agents           ->  can use tools, but need limits and checks
```

A new idea did not fully remove the old one. Rules are still useful. If the condition is clear and fixed, a simple `if` is faster, cheaper and easier to test than any model.

## Questions and answers

**1. What is AI, in one sentence?**

It is the field of making machines do tasks that normally need human intelligence.

**2. What is the difference between AI, machine learning and deep learning?**

AI is the full field. Machine learning is a part of AI where the machine learns patterns from data. Deep learning is a part of machine learning that uses neural networks with many layers.

**3. Why did Turing create a test, and not answer "can machines think?" directly?**

Because there is no agreed meaning of "think". A test on behaviour can be checked, so it is more useful than an argument about a word.

**4. If a chatbot passes the Turing Test, does it understand what it says?**

Not necessarily. The test only checks if its replies look human. It does not show what is happening inside.

**5. Why did rule-based systems fail for problems like recognising a cat?**

Because people cannot fully describe how they recognise a cat. If you cannot describe it, you cannot write it as rules. Also, a large set of rules becomes very hard to maintain.

**6. Was Deep Blue machine learning?**

It was AI, but not machine learning in the modern sense. It mainly searched a huge number of chess positions and scored them, using a lot of knowledge given by people.

**7. Neural networks are an old idea. Why did deep learning become popular only around 2012?**

Because three things came together: large data from the internet, GPUs with enough computing power, and better training methods. AlexNet showed the result clearly.

**8. What problem in RNNs did the Transformer solve?**

An RNN reads one word after another, so it loses early context in long text, and its training is slow. A Transformer uses attention to connect any two words directly, and it can process many words at the same time during training.

**9. Why can an LLM give a wrong answer with full confidence?**

Because it is trained to predict likely text. It does not check by itself if the text is true.

**10. What is the difference between a chatbot and an agent?**

A chatbot replies. An agent also decides steps and uses tools to finish a task.

**11. What happens if you use an LLM for a problem that has a clear and fixed rule?**

It may work, but it will be slower, it will cost more, and the answer may change from one run to another. A normal `if` condition is the better choice there.

## Exercise

Copy the spam example with learning into a TypeScript file and run it. Then do these three things:

1. Write a spam message that the code marks as normal. Find out why it failed.
2. Fix it only by adding new examples. Do not change the functions.
3. Now test "Your cash reward from the company is attached", which can be a real email from an office. See what the code says, and think about what information it is missing.

**Hint:** for the third one, look at the table of language methods again. The code only counts words, so think about what it cannot see.

## Recap

- AI is an old field. The Turing Test came in 1950, and the field got its name around the 1956 workshop.
- Each stage came to solve the limit of the earlier one: rules, then machine learning, then deep learning, then Transformers.
- Progress depended on three things: computing power, data and algorithms.
- An LLM is a very large model, usually a Transformer, trained to predict text. It can be wrong and still sound confident.
- An AI Engineer mostly does not train these large models. The work is to build reliable products on top of them.
