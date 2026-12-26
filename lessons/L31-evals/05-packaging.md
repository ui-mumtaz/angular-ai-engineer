# Packaging — Lesson 31: Evals: a test for answers that are never the same twice

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE31-Evals.mp4` (19:54)
**Thumbnail:** `lessons/L31-evals/thumbnail/AAE31_thumb.png` (1280×720, from `t_l31.html`)
**Thumbnail text:** "MY OWN PROMPT FAILED ITS TEST" (real runs: `lab/runs/l31-same.txt` and, for the card, `lab/runs/l31-refunds.txt`)

## Title
Angular AI Engineer: My Own Prompt Failed Its Own Test. LLM Evals | Lesson 31

## Tags
llm evals, llm evaluation, prompt testing, llm as a judge, prompt regression, ai testing, golden dataset, recall and precision, ai quality, prompt engineering, eval driven development, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
A colleague changes one line in the prompt. Every test is green, two people say it looks better, and it goes live. Now, customers who ask when their money arrives get treated as if they wanted a new refund.

Lesson 31 of Angular AI Engineer builds the missing test: a small list of examples, a check for each part, and a gate that says no.

What you'll see, from live runs on 25 December 2026 with 34 invented cases:
• The nice new line: refunds fall from 100 to 90 percent, found in 40 seconds
• The same prompt, five times: between 79 and 88 percent
• 97 percent on average, and still a clear no (simulated numbers)
• Our own prompt fails its own test, and four lines repair it
• A second model as the judge: 13 of 20 at first, then 19 of 20

🧱 In this lesson
• Write the expected answer before you run anything
• Read the failures, not only the number
• Critical cases that no average can save
• Measure your judge before you trust it

⚠️ Honest note: all tickets were invented by me, also the fresh ones, and I haven't run the gate on a build server.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 5c79f83). Start without a key: npm run l31 -- average

⏱️ Chapters
0:00 One line in a prompt
0:38 Lesson 31: evals
1:11 Why our tests aren’t enough
1:50 Examples that tell you something
3:47 Checks, and three tries
4:40 Read the failures
6:30 Baseline and noise
7:58 What an average hides
9:09 The gate
9:40 Idea 1: never miss a refund
10:50 Idea 2: a very short prompt
11:31 Idea 3: say what urgent means
12:44 A model as the judge
14:29 A better judge
16:14 When to run it
17:46 Mistakes, interview questions, challenge
19:13 Recap and next: cost

#LLMEvals #PromptEngineering #AITesting #Angular #AIEngineering

## Pinned comment
🧪 How do you test your prompts today? Honest answers, please!
Your challenge: five more attacks, marked as critical.
Next: Lesson 32, what does one answer really cost? 🔔

## Community post (AI Learning Stack only)
🧪 You change one line in a prompt. How do you know that it's better?

🔹 It looks better
🔹 I try three examples
🔹 I have an eval
🔹 The customers tell me

Lesson 31 of Angular AI Engineer is live: a gate for your prompts.
