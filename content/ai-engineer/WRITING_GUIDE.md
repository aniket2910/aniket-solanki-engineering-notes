# Writing guide for the AI Engineer course

Read this before writing or editing any chapter. It keeps the whole course in one voice.

## Voice

- Write in simple, correct English, the way I would explain it to a friend at work.
- Keep sentences short, with one idea in each.
- Say the reason directly, with "because" and "so".
- Use "I" for my own learning and experience, and "you" for the reader. Do not use "we".
- Do not use idioms, slogans, clever one-liners or rare words.
- Simple does not mean wrong grammar. Never add mistakes to make it sound casual.

Example of the voice:

- **Too polished:** "Tokenization is the unsung hero that quietly underpins every modern language model."
- **Right:** "A model does not read words directly. It first breaks the text into small pieces, and these pieces are called tokens."

## Order inside a chapter

1. The problem: what people were not able to do before this.
2. The story: who worked on it, when, and what they were thinking.
3. The idea in simple words, with one real-life example.
4. How it works inside, step by step.
5. Code in TypeScript or JavaScript, when the topic needs code.
6. Where it goes wrong, and when not to use it.
7. Questions and answers, from basic to deep.
8. One small exercise.
9. A short recap.

## Rules

- A chapter must be complete by itself. The reader should not need another link to understand it.
- Check every date, name, paper and number before writing it. If something is not certain, say so or leave it out.
- Give the full form at the first use, in the same sentence. For example: LLM (Large Language Model).
- Explain with original examples, structure and diagrams. Do not copy sentences, examples or slides from any video, course or article.
- Do not name a course or an instructor inside the chapters.
- Do not use blockquotes (lines that start with `>`). Use a bold label and a normal paragraph.
- Do not include private details, such as salary, applications or internal work of a company.

## Files

- One file for each chapter: `NN-chapter-name.md`, for example `01-evolution-of-ai.md`.
- Start the file with `title` and `summary` between two `---` lines. The app shows them at the top of the chapter.
- After adding a chapter, update the table in `README.md`.
- Add a chapter only after I have learned the topic. Do not write chapters in advance.
