# Exercise 5: Audit, then sketch a pipeline

Section: Teams, Shared foundations.

A team gets the most from agents when there's one right way to do each common task. A pipeline is that way, written down: a process kept as a versioned file, where each stage hands a checked artifact to the next, and work waits at a gate until a check or a person says yes. Exercise 4 built your personal skills. This exercise is the team layer.

This file holds the full steps. You write your answers in **§5. Shared foundations** of `playbook.md`. There's no terminal step.

> Use your real team's tasks, but describe them as work, not people. Leave out names, customer details and anything you wouldn't put in a shared doc. Your AI tool can read `playbook.md`.

## The parts of a pipeline

| Part | What it is | Ask yourself |
|---|---|---|
| Trigger | What starts the work | What event, file or request kicks this off? |
| Stage | One step, done by an agent, a script or a person | Could one agent do this step well with the right context? |
| Artifact | What a stage hands to the next one | Could someone check it without asking the author? |
| Gate | Where work waits until someone or something says yes | Is the yes a check (tests, lint, a script) or a person? |
| Owner | Who keeps the pipeline file up to date | Who fixes it when it breaks? |

## Step 1. Audit

In the **Audit** table in §5, list about five tasks your team does often. For example: code review, a dependency upgrade, a docs update, support triage, onboarding a new engineer, an incident write-up.

For each one, note how often it happens and whether the team does it one way or many ways. Tasks done often, and in many ways, are the best candidates.

## Step 2. Pick 2–3 and sketch each as a pipeline

Write why you picked them. Then, for each task, fill in a **Pipeline sketch** in §5:

- the trigger and the owner;
- the stages, in order;
- each stage's input and its artifact (output);
- each gate: who or what says yes.

Start with the worked example below if a blank table is hard to start from.

## Step 3. Mark the human gates, and find the next bottleneck

- Mark the gates that stay human, and say why in one line. Judgment, accountability and risk are good reasons. "We've always done it" isn't.
- Look at your sketch as if every agent stage got much faster. Where does work pile up now? That's where the bottleneck moves. It's often review.

Write both in the last two lines of §5.

## Worked example: bug report to shipped fix

A generic ticket → PR pipeline. Agents do most stages; people hold the gates marked **[H]**. Gates marked **[C]** are automatic checks.

**Trigger:** a bug report is filed in the tracker with the `bug` label.
**Owner:** the team that owns the service. The pipeline file lives in the repo, next to `AGENTS.md`.

```text
 bug report filed
        |
        v
 [1] Triage (agent) ------> triaged ticket ------> [H] on-call confirms severity and owner
        |
        v
 [2] Reproduce (agent) ---> failing test --------> [C] test fails on main, for the reported reason
        |
        v
 [3] Fix (agent) ---------> branch with change --> [C] the failing test now passes
        |
        v
 [4] Tests (agent + CI) --> green build ---------> [C] full suite, lint and types pass
        |
        v
 [5] Review (person) -----> approved PR ---------> [H] reviewer approves the PR
        |
        v
 [6] Ship (pipeline) -----> deployed fix --------> [H] owner decides to release; [C] deploy checks
        |
        v
 ticket closed, with links to the test and the PR
```

| # | Stage | Done by | Input | Artifact (output) | Gate |
|---|---|---|---|---|---|
| 1 | Triage | Agent | Bug report | Triaged ticket: severity, component, likely duplicates, suggested owner | **[H]** On-call engineer confirms severity and owner |
| 2 | Reproduce | Agent | Triaged ticket, repo context files | A failing test that shows the bug | **[C]** The test fails on main, for the reason in the report |
| 3 | Fix | Agent | Failing test, repo context files | A branch with the smallest change that fixes it | **[C]** The failing test passes |
| 4 | Tests | Agent and CI | Branch | Green build | **[C]** Full test suite, lint and type checks pass |
| 5 | Review | Person, with an optional agent pre-review | PR with the ticket, the test and the diff | Approved PR | **[H]** A reviewer approves |
| 6 | Ship | Deploy pipeline | Approved PR | Deployed fix; ticket closed with links | **[H]** The owner decides to release; **[C]** deploy checks pass |

**The gates that stay human:** triage (severity is a judgment call), review (someone answers for the change) and release (someone owns the risk).

**Where the bottleneck moves:** once stages 1 to 4 speed up, fixes arrive faster than people can review them, so work piles up at stage 5. Ways to ease it: keep PRs small, make the failing test the evidence a reviewer reads first, and let an agent pre-review so the person checks judgment, not style.

## Optional: ask your AI tool to poke holes

This costs tokens. The steps above don't need it.

**With an AI tool that reads files**, start it in the `ai-em-kit` folder and paste:

```text
Read the pipeline sketches in §5 of playbook.md. For each one, list:
1. any stage whose artifact couldn't be checked without asking its author;
2. any gate with no clear yes;
3. where work would pile up if the agent stages got much faster.
Don't rewrite my sketches. Ask before changing any file.
```

**Chat-only fallback:** copy one pipeline sketch table from §5 (no names) into your chat tool, and paste the same prompt with "the pipeline sketch below" in place of "§5 of playbook.md".

## Stuck?

- **Can't think of five tasks:** look at last week's calendar, your team's channel and the tickets closed last sprint. What came up more than once?
- **Every stage feels like it needs a person:** split the stage. Often the agent can draft and a person can approve, which is a stage plus a human gate.
- **Your team does a task several ways:** sketch the way you'd want it done. Agreeing on that one way is part of the work.

## Fill in your playbook

Make sure **§5. Shared foundations** in `playbook.md` has the audit, your picks, 2–3 sketches, the human gates and the next bottleneck.
