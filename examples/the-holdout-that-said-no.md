---
title: The holdout that said no
studio_sources:
  - .studio/identity/SOUL.md
---

# The holdout that said no

## What happened

A research project in the studio went looking for a repeatable effect in historical data. Before the first run it wrote down a plan that fixed three things.

- **The candidates.** A short list, each one frozen in the plan. There was no parameter search: nothing would be tuned to find its best setting.
- **The bars.** One bar a candidate had to clear on the training data, and a separate bar for the holdout. Each asked for the effect on most slices of the data, not only on the total.
- **The split.** By date: everything before a cut-off for training, everything after it sealed. The code would read the sealed part only with an explicit switch, tied to that exact version of the plan, and only once.

One family of candidates was registered with a control: the same rule, applied at random times.

On the training data, that family did badly at the chosen times, and worse at random ones, and it was ruled out there. From the other family, one candidate survived. Its result was strong, consistent from one period of the training data to the next, and it held up when each slice of the data was left out in turn.

Then the holdout was opened. It found no effect for the survivor: the result was negative on every slice. The verdict went into the project's record as its result.

A later review of the run found that the plan had been kinder to the survivor than it looked:

- **The margin of error was too narrow.** It counted every observation as independent evidence, though many of them overlapped in time. Counted in blocks of time instead (one, seven or thirty days, each block one piece of evidence), the survivor fell below its training bar every time. With an honest margin of error, nothing would have reached the holdout.
- **The seal leaked.** The sealed months had been looked at while the ideas were formed. The random-time control drew its times from the whole span, sealed months included. And with no gap at the cut-off, observations that began just before it ended on sealed data. The project's verdict stands all the same: no effect.
- **The control was not matched in time.** Its random times came from the whole span, not the same stretch as the chosen times, so it could not show whether the chosen times mattered.
- **The holdout's check was weak, and its seal was a file.** The check had about a one-in-five chance of passing a real effect of the size training had suggested. A bare fail of it would have said little; a result negative on every slice says more. And its open-only-once rule was a result file in a folder git ignored, not committed code. The project now refuses the spent holdout in its code.

It was not the first time a seal had said no. In an earlier research campaign, the studio's best candidate was judged once on its sealed holdout, with its configuration pinned before the seal was broken, and it failed both of its bars. Under the rules written in advance, its title as the best was withdrawn and the campaign closed with nothing to deploy. The winner joined the list of ideas the evidence had ruled out, and the entry that had announced its win was kept, word for word, marked as superseded.

## What it cost, or would have

The project spent its search and found nothing to use. That is the cost of the method, and the studio records it as a result.

Without the seal, the survivor would have looked like a finding: it had passed every check the plan set for the training data, including the ones meant to catch a fluke. The holdout found no effect. An honest margin of error, counting overlapping observations once, would have stopped it on the training data already.

## The rule it produced

- **A strong training result can be a condition of its period, not a mechanism.** Consistency over time and robustness to leaving a slice out did not tell the two apart; the sealed holdout did. An honest margin of error would have shown that the training result was too weak to go on.
- **Count overlapping evidence once.** Events or measurements that overlap in time are not independent. Write into the plan, with the bars, how the margin of error is counted: in blocks of time, each block one piece of evidence.
- **Match each control in time.** Register a control for every mechanism, drawn from the same stretch of time as what it controls and never from the sealed part. A control drawn from the whole span cannot show whether the chosen times mattered.
- **Leave a gap at the cut-off, and keep out of the sealed part.** Nothing that starts before the cut-off may read data after it, and the sealed months are not looked at while ideas are formed.
- **Know what the holdout can see.** Before opening it, work out how often it would pass a real effect of the size training suggests. A bare fail of a check that misses most real effects says little; look at how far the result falls.
- **A holdout is spent once it is opened, and committed code enforces it.** A marker in an ignored results file is not a guard. A later review of another plan added that a hash of the plan alone is not one either: pin the code that applies the plan too, and commit each attempt with a hash of its output before anyone reads the output, since a result that binds only once someone commits it can be run again quietly. The next ideas on the project's list wait for new data that can serve as their holdout.
- **A no is a result.** The studio's values put it plainly: a falsified hypothesis stated plainly is worth more than a flattering one left unexamined, and a candidate declared dead is recorded as a real result, not as a failure. If the honest answer is "nothing survived", that is the answer.

## How to apply it

- Write the plan before the first run: the candidates, a bar for the training data and a separate one for the holdout, how the margin of error is counted when observations overlap, the split with a gap at the cut-off, and a control for each mechanism, matched in time. Keep it where its date and wording can be checked later, such as a commit.
- Keep the holdout where your code cannot read it without a switch, and pin the configuration you will judge before you open it. The refusal of a spent holdout belongs in committed code.
- Search a short, fixed list. A grid scored again and again on the same data finds what fits that data.
- When the answer is no, write it down where a yes would have gone, and add the idea to a list of what was ruled out, with the data it was ruled out on.
- In claude.ai: keep the holdout out of the Project until one final chat, and ask for the verdict against each bar before any explanation.
- The cards: [success criteria before the run](../cards/success-criteria-first.md), [a sealed holdout](../cards/sealed-holdout.md), [a baseline before any claim](../cards/baseline-before-claim.md), [negative results recorded as results](../cards/negative-results.md).
