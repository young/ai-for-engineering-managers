# Example: one sentence changes the answer

The same Slack search results and the same task go to the model twice. The second prompt adds one sentence that says which data counts, and the answer goes from wrong to right.

## The task

Both prompts start with this:

```text
Here are the results of a Slack search for "atlas". Write a short status update for Project Atlas: the current launch date, the open blockers, and who owns each.
```

The second prompt adds this sentence:

```text
Only use messages from #proj-atlas. Ignore bot messages. A thread reply updates the message it replies to.
```

After the task, paste the contents of [slack-search.json](slack-search.json) (or attach the file).

## What's in the data

`slack-search.json` is a mock Slack search response with ten messages, sorted by relevance rather than time, as real search results are. It has these traps:

- The launch date was locked for Tue Dec 8. A **thread reply** later says "we're pushing a week".
- A **bot** still posts "ON TRACK, 0 blockers".
- One blocker was **fixed** in a thread reply.
- A post from **#atlas-mobile**, a different project, says "launch slips to Dec 22".

**The right answer:** launch Tue Dec 15. The open blockers are legal sign-off on the ToS copy (Kim, handed over from Dev) and the checkout p95 regression (Marco).

## Try it

**In any chat tool:** paste the first prompt and the JSON, and read the answer. Start a new chat, paste the second prompt and the JSON, and compare.

**With a script.** This needs the Claude Code CLI, and it costs tokens. From this folder:

```text
node run.mjs 5 haiku
```

It runs each prompt variant five times and prints a score for each check. `ONLY=plain,D_scope node run.mjs 5` runs only those two variants. The automatic date check is lenient, because it passes any answer that mentions Dec 15, so read the answers in `results/` too.

`node make-data.mjs` rebuilds `slack-search.json`. Edit the dates in it to move the story.

## Results

See [RESULTS.md](RESULTS.md). In short, the plain prompt got the launch date wrong in all 10 runs (Haiku and Sonnet, 5 each). The one added sentence got it right in all 10. The generic rule "if messages disagree, the most recent one wins" made it worse: every run picked Dec 22, the newest date, which came from the wrong project.

**The tip:** tell it which data counts: the source to use, what to ignore, and how updates work.
