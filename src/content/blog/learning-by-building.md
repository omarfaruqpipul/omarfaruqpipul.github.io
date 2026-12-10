---
# EDIT THIS ENTRY: filename is its stable URL. Quote titles containing a colon.
# draft: true hides the detail page, indexes, feeds, and résumé entry.
# sample: false marks your real work. Future blog dates publish on the next build after that date.
# Optional resources (repeat for each real URL; local files belong in public/):
# links:
#   - label: Paper / repository / related resource
#     url: https://your-real-url.example
#     icon: link
# Local PDF example: url: /documents/your-file.pdf (add that file before enabling).
# Optional résumé-only overrides (website body/description stays unchanged):
# resume:
#   enabled: true
#   selected: true
#   summary: A short, factual résumé summary.
#   highlights:
#     - A verified contribution or outcome.
# Optional cover: ../../assets/your-image.webp
# Optional coverAlt: A descriptive caption for the image.
title: Learning by building small things
description: Why a small, finished experiment can teach more than an ambitious plan that never leaves the notebook.
date: 2025-05-18
tags: [Learning, Engineering]
featured: true
sample: true
---

Learning a new technology often begins with a familiar ritual: open the documentation, bookmark a few tutorials, and sketch a project that could take months. There is another useful starting point—make something small enough to finish.

_This is an example article for the portfolio. Replace it with your own writing, or remove all examples through the shared profile setting._

## Give the experiment one question

A useful learning project does not have to look like a startup. It can answer one question: how does a browser store a preference? How do you make a form understandable with a keyboard? What happens when a network request fails?

The smaller the question, the easier it becomes to tell whether the experiment taught you something.

## Make the finish line visible

Write down what “done” means before adding features. For a reading list, that might mean adding an item, marking it complete, and finding it again after refreshing the page.

```ts
type ReadingItem = {
  title: string;
  url: string;
  completed: boolean;
};
```

This little shape already raises useful questions about validation, storage, and interaction. You can explore those questions without building an entire social platform.

## Keep a record of the surprises

The most valuable notes are often the ones you did not expect to write. Maybe an assumption about dates was wrong. Maybe a component became simpler after deleting a prop. Maybe the empty state needed more thought than the main view.

Write those observations down while they are fresh. They turn a project into a reference for your future self.

## Let the next step earn its place

Finishing a small experiment does not prevent it from growing. It gives the next step a firmer starting point. You can decide what to add based on something you have used rather than something you have only imagined.

Build one thing. Notice what happens. Then choose the next question.
