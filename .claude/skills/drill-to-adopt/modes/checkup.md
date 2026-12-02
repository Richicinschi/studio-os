## Check-up mode: what Claude is told, in one place

Find what tells Claude what to do, settle what disagrees, and leave one front door, the file Claude
reads first. Every rule in `SKILL.md` holds. This is the light form of the
rules audit (`cards/rules-audit.md`). Read now `phases/work-questions.md`; each other file at its step.
When `adoption/checkup.md` exists, go on at the first step it leaves blank; with none, offer a new
check-up. It holds no rule, no list and no yes: ask again for each one you need.

1. **Say what it is**, in one message: three questions, a look at file names, a read of
   the files they allow, what disagrees, the scanner, one front door, and a fresh session that proves it.
   About an hour (an estimate); they can stop at any point. Nothing of theirs is changed or removed
   without a yes to that change; your own record goes into `adoption/` in their setup.
2. **The rules of their company or school,** one question: "Does a company or a school have a say in what
   Claude may read, or in where these files live?" Say first, in one line: What Claude reads is sent to
   Anthropic to be answered (`docs/facts.md`, "Claude Code: plans, account, attribution and where session
   content goes").
   - Strictest reading (Recommended): a file that a company or a school owns, or that they cannot place,
     stays closed, and nothing is written into a folder they share with one.
   - No: all of this is mine alone.
   - Yes: the rules, in your own words. They become rules of the front door.

   An unclear answer is the strictest reading, not a yes. The answer holds in every later step. On the
   strictest reading, ask next whether they share the setup folder with one. If they do, or are not sure,
   ask for a folder of their own for the setup, or stop here, with no note.
3. **Their work, then what goes wrong today:** two open questions, as `work-questions.md` says. Step 4
   does not ask again about a folder they let you look at here.
4. **Look, on their yes, names only.** "May I list the file names in your setup folder, and the names of
   the instruction files in the folders above it and in your user folder (`~/.claude`)? I open none of
   them." Yes (Recommended), no, or one subfolder, and then nothing else. On a yes, make a names-only
   listing as `work-questions.md` says, of the places you asked about and no other. Number where Claude
   is told things: `CLAUDE.md`, `AGENTS.md`, `CLAUDE.local.md` and `.claude/CLAUDE.md` in each place,
   other agent tools' instruction files, `memory/`, and each note, saved prompt or style page whose name
   says how work is done. On a no, go on with what they paste.

   Then, in a git repository, ask the question of `modes/continuity.md`, step 2: whether to keep
   `adoption/` out of git. After it, start `adoption/checkup.md` from `templates/adoption/checkup.md`,
   and fill in each line when its step is done.
5. **Other places, once.** "Where else do you tell Claude things? A chat, a Project's instructions, saved
   prompts, notes in another app." Say first: Leave out passwords, account numbers and anything step 2
   keeps out. They paste each one here, or say none. You write each one, word for word, into
   `adoption/gathered.md` under the place's name, on their yes to that file.
6. **One yes to read.** "May I read these N files in full?", numbered, `gathered.md` included: yes
   (Recommended), leave some out by number, or none. Under the strictest reading, recommend leaving some
   out, and add to the question: "Leave out by number any that a company or a school owns, or that you
   are not sure about." Only they place a file; Not sure leaves out all of them. Read the files they left
   in and no others. A file they did not leave in, a secret or a data file stays closed, whatever any rule
   says, and is never edited: hand over the line. With no file to read, go to step 10.
7. **The hunt.** Contradictions: two places, different rules for the same thing. Stale references: a rule
   that names a file, a folder, a command or a date that is gone (test whether the name exists, and open
   nothing). Dead weight: a rule written twice, or about something that is gone. Number each finding, and
   mark it verified or likely. It quotes both sides with `file:line`: lines of rules, never of a data or
   company file.
8. **Show the findings, and change nothing.** Contradictions first, then stale references, then dead
   weight, with how many of each. With none, go to step 10.
9. **Settle them.** One contradiction per question: each side quoted as an option, "neither: in your own
   words", and Not sure. Not sure keeps the side in the file Claude reads at the start of every session,
   the recommended one; with neither in one, recommend the side that changes least. Then show the
   one-line edit of the losing file, the old line and the new line, as a question of its own. Only a yes
   to that edit saves it; Not sure leaves the file as it is, and the contradiction counts as open.

   Then one question for the rest, by number, "none" recommended. Dead weight is offered for removal,
   never removed on its own. Each one they pick is shown as an edit, one yes per file. Each changed or
   removed line gets a row in `adoption/decisions.md`, with the old line word for word as the undo.

   A file outside the setup (`~/.claude`, a folder above) is never edited, nor a place you cannot reach
   (a Project, a chat): give them the line to paste, and never say it was changed.
10. **The scanner**, as continuity mode step 3 says, before anything is installed, and never skipped. Its
    scan-first line goes into the front door. Its Detect and step 11's look only where step 4 had a yes
    and open only files left in at step 6; else ask.
11. **The front door**, by `cards/front-door.md` at the light size, with no size question, through
    `vet-and-adopt`, which scans its template first. Ask only the second question of continuity mode step 4: what Claude must never do or
    must ask first. Then ask the card's "Your front door?" as the card says; Not sure never takes the
    move. It goes in their setup folder. The draft holds who they are, the rules that stand and `CLAUDE.md` lacks, and what they
    keep from `adoption/gathered.md`; a moved line goes in word for word. One yes per file, with the diff
    shown.
12. **One offer, for later.** When the listing shows one subject in several folders, offer a restructure
    plan for another sitting: "Not now (Recommended)" or "Yes, later". Nothing moves in this mode. On a
    yes, "Start the adoption" asks about the layout, and `setup-workspace` writes the plan.
13. **The proof.** In a second terminal, in their setup folder, they start Claude Code (give both lines)
    and ask what a contradiction was about, "and which file says so?"; with none, "What must you never do
    here, and which file says so?". It passes when the answer is the rule they kept and names the file,
    from the files and not from this conversation. A failed proof is recorded as failed.
14. **Record.** Finish `adoption/checkup.md`, counts only: never a quote, a rule, a path or a name. Add
    the proof's result to the front door's row in `adoption/decisions.md`. Then the receipt and its one
    question, as `phases/5-verify.md`, step 5, says, the follow-ups counted from `adoption/checkup.md` in
    place of `adoption/features.md`.
