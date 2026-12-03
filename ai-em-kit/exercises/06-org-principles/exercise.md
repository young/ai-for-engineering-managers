# Exercise 6: Write your org's AI principles

Section: Organizations.

Principles tell people, and agents, what good looks like when nobody is there to ask. A principle only counts if you can tell whether it's being followed.

This file holds the full steps. You write your answers in **§6. Org AI principles** of `playbook.md`. There's no terminal step.

> Write about your real org, but keep examples to the shape of the work: a kind of PR, a kind of review, a kind of incident. Leave out names, customers and anything you wouldn't put in a shared doc. Your AI tool can read `playbook.md`.

## The six reference principles

These six are one org's. Yours will differ. Take what fits, change the words, and drop the rest.

1. **Respect Human Time.** AI makes content cheap, so success isn't PR volume or word count; curate, don't flood reviewers.
2. **You Ship It, You Own It.** Using AI doesn't transfer responsibility; the results are yours to answer for.
3. **Optimize for Reliability, Not Throughput.** AI is probabilistic, so make its output as deterministic as you can and verify before you merge.
4. **Standardize to Scale.** One right way per common task: enforce canonical patterns and reduce "snowflake" implementations, so agents can work across codebases.
5. **Focus on Differentiated Value.** Build apps, not harnesses: put engineering effort where your business creates specific value, and leave the plumbing to platform teams and vendors.
6. **Spend 80% on Planning, 20% on Execution.** Execution got cheap; write the plan and define the workflow before anyone, human or agent, writes code.

## Step 1. Write 2–3 principles for your org

Start from the list above, or write your own. Pick the ones where your org is weakest today, not the ones you agree with most. Rewrite each in your org's words, and add one example from your org: a real kind of PR, review or incident. "Be careful with AI" doesn't count as an example.

Write them in the Principle and Example columns of the table in §6.

## Step 2. For each, write how you'd know it's being followed

This is the hard step. Write a signal you could observe, not a feeling. Ask: what would I see in PRs, reviews, tickets or postmortems if this principle were working?

Write it in the last column of the table in §6.

## Example

A filled-in table for an imaginary org. Row 1 adapts reference principle 2, row 2 adapts principle 6, and row 3 adapts principle 1.

| # | Principle, in my org's words | One example from my org | How I'll know it's being followed |
|---|---|---|---|
| 1 | Whoever opens the PR owns every line in it, whoever wrote it | A large AI-written change merged because it "looked right", then broke an edge case in production | Postmortems never list "the AI" as a cause. Authors can explain any line when a reviewer asks |
| 2 | Big work starts with a written plan | A multi-day ticket where the agent built the wrong thing because the scope lived in one person's head | Every multi-day ticket links to a plan before its first PR |
| 3 | Don't flood reviewers | A reviewer gets a stack of very large AI-written PRs in one day and approves them unread | PR size stays small. Review time doesn't climb as AI use grows |

## Optional: ask your AI tool to test your signals

This costs tokens. The steps above don't need it.

**With an AI tool that reads files**, start it in the `ai-em-kit` folder and paste:

```text
Read the table in §6 of playbook.md. For each principle, tell me whether the
"How I'll know" column is something I could observe, or a feeling. Suggest one
sharper signal for each. Don't edit the file.
```

**Chat-only fallback:** copy your §6 table (no names) into your chat tool, and paste the same prompt with "the table below" in place of "§6 of playbook.md".

## Early finisher

Pick one principle you'd never adopt for your org, and say why. Write it under the table in §6.

## Fill in your playbook

Make sure **§6. Org AI principles** in `playbook.md` has 2–3 principles, each with an example and a signal.
