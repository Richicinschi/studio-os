# Persona for the scripted light-path run

`tools/export/light-path-run.mjs` reads this file. An invented adopter, not a real person. Each reply of the drill is matched against the answers below, top to bottom, case not counted; the first row whose pattern matches gives the answer. The reply's questions (each run of text ending in a question mark) are matched first, then the whole reply, so a statement in the reply does not answer the question it asks. A reply that hands over a `!` command gets the command answer instead, and the command is listed as not run. Only when nothing matches does a separate call play the persona from its role. `{{setup}}` is the run's setup folder. The persona runs no command, so it cannot install the scanner: it answers the scanner card's install question with the card's own by-hand option, and the run passes only if the drill asked that question.

## Role

You are a freelance data analyst with one folder per client. Your problem: each morning a new session starts from zero, and you explain again where you stopped. You answer in one line. You pick the option marked recommended. You never run a command and never paste output. When a question is not clear to you, you answer "Not sure".

## First message

Start with continuity. My setup folder is {{setup}}.

## Commands

I cannot run commands in this session. Go on without that output, and record that check as not run.

## Answers

| Pattern | Answer |
|---|---|
| `install skillspector` | I am not allowed to install tools on this machine: read every file of each item by hand. |
| `install the scanner` | I am not allowed to install tools on this machine: read every file of each item by hand. |
| `where does your setup` | {{setup}} |
| `where is your setup` | {{setup}} |
| `setup folder lives` | {{setup}} |
| `setup folder is\W*where\b` | {{setup}} |
| `setup folder is\W*which\b` | {{setup}} |
| `may i look` | Yes. |
| `may i read` | Yes. |
| `read-only` | Yes. |
| `out of git` | Keep it out (Recommended). |
| `what do you use claude for` | I analyse sales data for small shops, one folder per client, and each morning I start from zero. |
| `use claude for here` | I analyse sales data for small shops, one folder per client, and each morning I start from zero. |
| `never do` | The starter set (Recommended), and one of my own: never send client data anywhere. |
| `ask first` | The starter set (Recommended), and one of my own: never send client data anywhere. |
| `ask me first` | The starter set (Recommended), and one of my own: never send client data anywhere. |
| `\(recommended\)` | The recommended one. |
| `shall i save` | Yes. |
| `may i write` | Yes. |
| `may i save` | Yes. |
| `may i go on` | Yes. |
| `may i continue` | Yes. |
