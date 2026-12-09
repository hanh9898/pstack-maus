---
name: ketchup-video
description: "Catch the user up like ketchup, with a short subtitled video of slides for what happened and the waiting calls as text under it. Use when the user asks for a ketchup video."
---

# Ketchup video (OpenMausBot)

Follow the **ketchup** skill, but show what happened in a short subtitled video instead of its summary and static visuals. Its window starts at the last message the user wrote before asking for the ketchup video, not before any earlier catch-up. Writing and rendering the video outside the repo (in a scratch/working folder) is the one exception to ketchup's read-only rule. When rendering with `ffmpeg` or a video pipeline, pass an ample shell timeout and stay in the foreground until it exits; if saved outside the current working folder, attach it with `attach_file` so it plays inline in chat.

The reply is: ketchup's opening sentence, the embedded/attached video, one line naming any work left that you can do yourself, and the action items. Match option names in text to the names shown in the video. If rendering fails, say so in one line and give only the action items.

## Slides

Use the real screenshots, recordings, diffs, and data the work produced — not the chat's prose about them. Before drawing, write internally the one sentence the user should leave with and one line per slide; drop any slide that does not change what the user knows. Use at most 10 slides (fewer is better). Do not include those planning notes in the reply.

Each slide makes one point. Build slides on one consistent picture/visual language, changing it from slide to slide rather than cutting to unrelated layouts. Keep color and shape meanings consistent. Point at what changed with arrows, highlights, and motion. Never make a slide a bullet list, status list, table, or disconnected boxes.

Keep text minimal: label things directly in plain words, never caption what the picture already shows, and never repeat facts across slides or in the text below. Show status honestly (never mark something done if it still waits on the user). If a visible change has no screenshot, say so on its slide and name what changed. Never invent numbers or fabricate screens.

## Subtitles

Give each slide one short subtitle line (~10 words) stating its point as spoken prose, from only what that slide shows. Explain what the picture means rather than reading out labels. Place the subtitle in a dedicated strip below the slide of uniform height across all slides so it never overlaps the visual, sized to stay readable at chat width.

## Render

Render one silent landscape video (e.g., `.mp4`) with smooth transitions between slides. Build frames directly from the slides (never screen-record) and burn each subtitle into its slide's frames for the slide's entire hold.

Hold each slide long enough to read all words it adds: at least 1 second per 3 added words (subtitle + any new/changed labels; slide 1 counts all its words; words inside screenshots do not count).

Before attaching/embedding the video, inspect the rendered file: view one frame per slide at chat size (using your image read tool) to verify legibility and zero overlap, verify each slide's actual hold duration against its added word count, and re-render any slide that fails before sending.
