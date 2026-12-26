# Packaging — Lesson 25: Pictures as input: a screenshot becomes a checked ticket

**File:** `C:\AI\AI Video Editor\Export\Angular-AI-Engineer\AAE25-Image-Understanding.mp4` (19:47)
**Thumbnail:** `lessons/L25-image-understanding/thumbnail/AAE25_thumb.png` (1280×720, from `t_l25.html`)
**Thumbnail text:** "IT MADE UP THE CODE" (real runs: `lab/runs/l25-forced.txt` and `lab/runs/l25-blur.txt`)

## Title
Angular AI Engineer: The AI Invented an Error Code From My Screenshot | Lesson 25

## Tags
ai vision, image understanding, multimodal ai, openai vision, screenshot to ticket, gpt vision api, structured outputs, llm hallucination, angular file upload, image tokens, customer support ai, ocr vs llm, ai image input, angular ai, angular ai engineer, full stack ai engineer, ai engineering course, llm interview questions, typescript, node js, openai api, ai learning stack

## Description
It doesn't work, see the picture. I gave a blurred screenshot to a model and asked for the error code. Three tries, three different codes, and none of them was the right one.

Lesson 25 of Angular AI Engineer turns a screenshot into a ticket that our code has checked and a person has confirmed.

What you'll see, from live runs on 25 December 2026 with invented pictures:
• With required fields: E086, E1008, E1006, ECONNRESET. The truth was E3086
• With “I can't read this” allowed: 15 bad readings, 0 invented codes
• A note inside of the picture that gives orders to the AI, and the check that doesn't care
• One line in the browser code that made a sharp screenshot unreadable
• The price: about 0.00024 dollars for one screenshot

🧱 In this lesson
• Check a file by its first bytes, before you pay
• The model reads, our code decides
• A code is only trusted if the message next to it fits
• A draft in Angular that the customer corrects

⚠️ Honest note: all 14 pictures were made by me, and Claude is simulated, so how well it reads isn't tested.

✅ Code: github.com/ui-mumtaz/angular-ai-engineer (checkpoint 1e71657). Start without a key: npm run l25 -- files

⏱️ Chapters
0:00 “See the picture”
0:33 Lesson 25: image understanding
1:03 How a model sees, and the price
2:44 Check the file first
4:06 The model reads, it does not decide
5:29 Bad screenshots, invented codes
6:57 A mistake in my own code
7:32 Is the reading true?
8:59 Whose order is that?
9:33 Instructions inside of a picture
11:00 Private data in a screenshot
12:01 A draft, not a ticket
13:03 One line made it unreadable
14:12 Size, tokens, and detail
15:39 What pictures are bad for
17:39 Mistakes, interview questions, challenge
19:04 Recap and next: voice

#AIVision #MultimodalAI #Angular #OpenAI #AIEngineering

## Pinned comment
🖼️ What's the worst screenshot that a customer ever sent you?
Your challenge: black boxes that cover a password before the picture is sent. It has to work without a mouse, too.
Next: Lesson 26, our app learns to listen and to speak. 🔔

## Community post (AI Learning Stack only)
🖼️ The model can't read an error code in a blurred screenshot. What do you want to get back?

🔹 Its best guess
🔹 null
🔹 An error
🔹 A question to the customer

Lesson 25 of Angular AI Engineer is live: from a screenshot to a checked ticket.
