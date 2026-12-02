/**
 * How the before-tool guards read a command line: as the simple commands it
 * RUNS. A quoted argument stays an argument, so `git commit -m "gh pr merge"` merges nothing;
 * the body of `bash -c`, `pwsh -Command` or -EncodedCommand,
 * `cmd /c` (`//c` too), `eval`, `trap` and `iex` is read as commands too, in its own shell's rules, and so
 * is `$( )`, a backtick pair (sh), `( )` and `{ }`. Every line is a command; a heredoc body,
 * a here-string and a comment are not. Env assignments and wrapper words (time, nohup, sudo, env,
 * timeout N, xargs, nice, exec, command, builtin, winpty, setsid, flock FILE) come off the front;
 * `env -S '<words>'` puts its words back as env does, `flock FILE -c '<cmd>'` is read as `sh -c`,
 * the folders `env -C` gives are its `chdir` (in order: a nested env starts from the one before),
 * and `wrapped` says a program, not the shell, runs it. `prog` is the program's file name in
 * lower case without .exe/.cmd/.bat, so `"C:\Program Files\GitHub CLI\gh.exe"` is gh. Under sh a
 * backslash outside quotes before a letter is kept in the word (a Windows path stays a path), but
 * bash drops it (`g\it` runs git): such a command is read a second time as bash reads it, and
 * both readings carry `reread`. The words inside an arithmetic span carry `arith` (they are no
 * command); past the reading depth a text is one entry with `tooDeep`.
 *
 * Three rule sets: 'sh' (Git Bash, macOS), 'ps' (PowerShell: backslash is literal, a backtick
 * escapes and continues a line, `<# #>` is a comment) and 'cmd' (`^` escapes, no single quotes).
 * The top level's comes from the tool that runs it (the hook passes Bash or PowerShell). Unicode
 * spaces separate words everywhere.
 *
 * Each command also says what feeds its stdin (`pipe`, `heredoc`, `herestring`, `file`), where
 * its output goes (`redirs`), whether it runs in a subshell or substitution (`scoped`: a cd there
 * does not move what follows), and whether it reads its PROGRAM from stdin (`stdinProgram`: a shell
 * or interpreter given no script, `-`, `-s` or `-Command -`). `mode` is the rule set it was read
 * in, `pipeline` is set when it is one of several commands joined by `|`, `bg` when its list
 * ends in a single `&` (sh, and PowerShell 7 after a command; in cmd `&` only separates), `op` is
 * the `&&` or `||` before it in its and-or list (null for the list's first; the commands of one
 * pipeline share it), `list` numbers that list (equal for the commands that share one), `nested`
 * marks a command of a nested reading (a substitution, a -c body; a substitution's carry `host`,
 * the list and operator of the command whose words held it), `called` one PowerShell's call
 * operator (&) runs, an entry with `defines` (and no argv) a function definition `name()`, and
 * `grouped` is set inside `{ }` (a group, a function body, a PowerShell
 * script block) or an if/while/until/for/case/select body.
 *
 * Not seen (a floor, not a boundary): what a variable, brace expansion or `$'...'` expands to, a
 * program named by a substitution, aliases defined outside the line, wrappers not in WRAPPERS, and
 * code a program runs itself (`node -e`, `Start-Process`).
 */

const MAX_DEPTH = 6;
let lists = 0; // numbers the and-or lists read, so two commands tell whether they share one
// sh: outside quotes a backslash escapes these; before anything else it is kept (C:\path stays a path).
const ESCAPABLE = ' \t"\'\\$`;&|<>(){}#*?[]~!';
const SPACE = /[\s\u200b]/;
const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', 'fi', 'done', 'esac']);
const OPENERS = new Set(['if', 'while', 'until', 'for', 'case', 'select']); // sh compound commands
const CLOSERS = new Set(['fi', 'done', 'esac']);
// Wrappers that run what follows in the shell itself (a cd after them moves it); the others start a program.
const IN_SHELL = new Set(['command', 'builtin', 'time']);
// Wrapper words and their options that take the next word as a value.
const WRAPPERS = {
  time: ['-f', '-o'], nohup: [], exec: ['-a'], nice: ['-n'], stdbuf: ['-i', '-o', '-e'], command: [], builtin: [],
  sudo: ['-u', '-g', '-h', '-p', '-C', '-D', '-r', '-t', '-U'], doas: ['-u', '-C'],
  timeout: ['-s', '-k', '--signal', '--kill-after'], winpty: [], setsid: [], coproc: [],
  xargs: ['-I', '-n', '-P', '-L', '-d', '-a', '-E', '-s', '--max-args', '--max-procs', '--delimiter', '--arg-file'],
  // flock [options] FILE command..., or FILE -c 'command'; its options stop at the first word that is not one.
  flock: ['-w', '--timeout', '--wait', '-E', '--conflict-exit-code'],
};
// env's options (GNU coreutils, BSD): the long ones that take a value, those whose value is optional (only after =),
// and the short ones that take a value. env accepts an unambiguous prefix of a long option, as getopt does.
const ENV_LONG = { '--argv0': 1, '--chdir': 1, '--split-string': 1, '--unset': 1, '--block-signal': 0, '--default-signal': 0,
  '--ignore-signal': 0, '--debug': 0, '--ignore-environment': 0, '--list-signal-handling': 0, '--null': 0, '--help': 0, '--version': 0 };
const ENV_SHORT_VALUE = 'aCPSu';
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const PS_VALUE = ['-executionpolicy', '-windowstyle', '-workingdirectory', '-version', '-inputformat', '-outputformat',
  '-configurationname', '-settingsfile', '-psconsolefile', '-custompipename'];

/** A program's name as the guards compare it: the file name, lower case, without .exe/.cmd/.bat/.com. */
export const progOf = (word) => String(word).split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|com)$/, '');

/** The guards' rule set for a tool: PowerShell's for the PowerShell tool, sh's otherwise. */
export const modeOf = (shell) => (/^powershell$/i.test(shell || '') ? 'ps' : 'sh');

/**
 * [{ argv, env, prog, stdin, redirs, scoped, stdinProgram }] for every simple command `text`
 * runs, in the order they start. `mode` is 'sh', 'ps' or 'cmd'.
 */
export function commands(text, mode = 'sh', depth = 0) {
  const top = readings === null;
  if (top) readings = budgetFor(text);
  try {
    const out = [];
    const entry = (costly) => ({ argv: [], prog: '', env: {}, stdin: undefined, redirs: [], scoped: true, nested: true, mode, tooDeep: true, ...(costly ? { costly } : {}) });
    // A blank text past the depth runs nothing; past the budget the entry is left even for a blank one, since the rest
    // of the line then goes unread.
    const deep = (costly) => { if (costly || String(text).trim()) out.push(entry(costly)); };
    // Past the reading depth (eval, bash -c and other bodies nested 7 deep; a $( ) is read at any depth), or past the
    // budget of readings for one text (then also `costly`), the text is not read: one entry says so, `tooDeep`, which a
    // guard refuses (git-guardrails' guard.mjs does) as a command whose act and folder cannot be told. Every reading
    // is charged, those past the depth limit too, and once the budget is spent the reading stops everywhere.
    const wasSpent = readings.spent === true;
    readings.chars -= String(text).length;
    if (readings.spent || readings.left-- <= 0 || readings.chars < 0) { readings.spent = true; deep(true); }
    else if (depth > MAX_DEPTH) deep(false);
    else parse(String(text), 0, { mode, depth, out, close: false, memo: { text: String(text), at: null } });
    // The reading the budget ran out in (a heredoc's search for its end can spend it mid-parse) and the outermost
    // reading each answer with the entry that refuses, whatever path spent it.
    if ((top || !wasSpent) && readings.spent && !out.some((c) => c.costly)) out.push(entry(true));
    return out;
  } finally {
    if (top) readings = null;
  }
}

// The nested readings one text may cost. A word-`{ ` is read twice (a word and the group it may open), so k of them
// cost a number of readings that grows roughly as the seventh power of k (502 at k = 10); the most any of 12,231 real commands
// took was 30 (2026-11-28). Each reading also costs its length: ten groups stay under the count but each re-reads the
// rest of the line, so the characters read are charged too, against the larger of MIN_CHARS and CHARS_PER_CHAR times
// the line. The most any real command read was 7,423 characters, and at most 2.9 times its own length.
const MAX_READINGS = 1000;
const MIN_CHARS = 50_000;
const CHARS_PER_CHAR = 4;
let readings = null;
const budgetFor = (text) => ({ left: MAX_READINGS, chars: Math.max(MIN_CHARS, CHARS_PER_CHAR * String(text).length) });

/**
 * Runs `fn` under one budget for the line `text`: every `commands()` call inside it, of `text` or of a text read out of
 * it (a launched program's words), is charged to that budget instead of starting its own. Called inside a budget
 * already running, it joins that one and `text` sets nothing. { value, spent }.
 */
export function oneBudget(text, fn) {
  const top = readings === null;
  if (top) readings = budgetFor(text);
  try {
    const value = fn();
    return { value, spent: readings.spent === true };
  } finally {
    if (top) readings = null;
  }
}

/**
 * Inside `oneBudget`, adds `chars` to what the line may read, for a caller that reads a text out of the line on purpose
 * (a launched program's words, then its body): the line keeps the allowance it has without that text.
 */
export function credit(chars) {
  if (readings && !readings.spent) readings.chars += chars;
}

/** Reads `text` from `i` into `out`; with `close`, stops after the `)` that closes a `$(` and returns the index after it. */
function parse(text, i, { mode, depth, out, close, heredocs: pending, arith: inArith = false, memo: given }) {
  const memo = given?.text === text ? given : { text, at: null }; // this text's paren table, built once and shared with its $( )
  const n = text.length;
  const sh = mode === 'sh';
  const ps = mode === 'ps';
  const cmd = mode === 'cmd';
  let words = [];
  let w = null;            // the word being read; null between words
  let drops = null;        // where in w bash drops a backslash (sh, outside quotes, before a letter)
  let alts = [];           // the words as bash reads them, where that differs
  let redir = null;        // the next word is this redirection's target
  let parens = 0;          // ( ) opened inside this span
  let meta = { stdin: undefined, redirs: [] };
  let listStart = out.length; // the first command of the and-or list being read
  let pipeStart = out.length; // the first command of the pipeline being read
  let piped = false;          // that pipeline has a |
  let op = null;              // the && or || before the pipeline being read; null at the start of a list
  let list = ++lists;         // the and-or list being read, by a number unique to this process
  let group = 0;              // { } blocks and if/while/until/for/case/select bodies open here
  let joined = false;         // a &&, || or | waits for its next command
  let lost = false;           // a heredoc with no terminator: bash reads the rest of the text as its body
  let call = false;           // PowerShell's call operator (&) stands before the command being read
  const arithCloses = [];     // where each arithmetic `(( ))` open here ends: a `<<` inside one is a shift, not a heredoc
  const arithCmds = [];       // the same for true arithmetic commands only, whose words are no command (`arith`)
  let cmdStart = out.length;  // the first entry pushed while the command being read was read (its substitutions)
  // Delimiters whose bodies start at the next newline (sh). A `$( )` closed on the line it opens one in hands it out.
  const heredocs = pending ?? [];
  const nested = (body, m = mode) => { for (const c of commands(body, m, depth + 1)) out.push({ ...c, scoped: true }); };
  const endWord = () => {
    if (w === null) return;
    if (redir) { if (redir !== '<<<' && redir !== '<') meta.redirs.push({ op: redir, target: w }); redir = null; } else {
      if (drops) { let s = ''; for (let k = 0; k < w.length; k++) if (!drops.has(k)) s += w[k]; alts[words.length] = s; }
      words.push(w);
    }
    w = null;
    drops = null;
  };
  const endCommand = () => {
    endWord();
    // A compound command's keywords open and close a group (sh); the command that opens one is in it.
    for (const x of sh ? words : []) {
      if (!KEYWORDS.has(x) && !OPENERS.has(x)) break;
      if (OPENERS.has(x)) group++;
      else if (CLOSERS.has(x)) group = Math.max(0, group - 1);
    }
    // A substitution in this command's words ran before it, in its list: its commands, at any depth, carry the list of
    // this line's own reading they run in (set here, at the top, so a $( ) inside a $( ) gets it too).
    if (depth === 0) for (let k = cmdStart; k < out.length; k++) if (out[k].host === undefined) out[k].host = { list, op };
    const first = out.length;
    if (words.length || meta.redirs.length) {
      simple(words, meta, out, depth, mode, depth > 0 || parens > 0 || lost, alts); // a bare `> file` writes too
      joined = false;
    }
    // Inside an arithmetic span the words are no command (bash: `((echo hi))` is an arithmetic error): `arith`.
    while (arithCmds.length && arithCmds[arithCmds.length - 1] < i) arithCmds.pop();
    const arith = inArith || arithCmds.length > 0;
    for (let k = first; k < out.length; k++) {
      if (out[k].op === undefined) out[k].op = op;
      if (out[k].list === undefined) out[k].list = list;
      if (group > 0) out[k].grouped = true;
      if (call && k === first) out[k].called = true;
      if (arith) out[k].arith = true;
    }
    if (out.length > first) call = false;
    words = [];
    alts = [];
    meta = { stdin: undefined, redirs: [] };
    cmdStart = out.length;
  };
  const endPipeline = () => {
    if (piped) for (let k = pipeStart; k < out.length; k++) out[k].pipeline = true;
    piped = false;
    pipeStart = out.length;
  };
  const endList = (bg) => {
    endPipeline();
    if (bg) for (let k = listStart; k < out.length; k++) out[k].bg = true;
    listStart = out.length;
    op = null;
    list = ++lists;
  };
  // `$( )` runs its commands, read with a heredoc queue of its own: a heredoc it opens and does not reach a newline for
  // is handed back (its body follows this line), and none of this line's heredocs is taken by a newline inside it.
  // `$(( ))` is read the same way, its text as commands too (bash runs it as subshells when it is no arithmetic), but a
  // `<<` in it is a shift.
  const sub = (j) => {
    const inner = [];
    const e = parse(text, j + 2, { mode, depth: depth + 1, out, close: true, heredocs: inner, arith: sh && arithmetic(memo, j + 1) > 0, memo });
    heredocs.unshift(...inner); // bash reads them before the line's own (measured, bash 5.3)
    w = `${w ?? ''}$(…)`;
    return e;
  };
  // The `$( )` spans inside an expandable PowerShell string or here-string run too.
  const subsIn = (s) => { for (let k = s.indexOf('$('); k >= 0; k = s.indexOf('$(', k + 2)) parse(s, k + 2, { mode, depth: depth + 1, out, close: true }); };
  // `name()` or `function name()`: a function definition, read as a marker that names it, not as a command.
  const mark = (name) => out.push({ argv: [], prog: '', env: {}, stdin: undefined, redirs: [], scoped: depth > 0 || parens > 0, mode,
    defines: name.toLowerCase(), op, list, ...(depth > 0 ? { nested: true } : {}), ...(group > 0 ? { grouped: true } : {}) });
  const define = (name) => { mark(name); w = null; drops = null; words = []; alts = []; };

  // A spent budget stops the reading here too: the entry that says so is already in `out`.
  while (i < n && !readings.spent) {
    const c = text[i];
    if (c === '\n') {
      endCommand();
      if (!joined) endList(false); // after &&, || or | the list goes on on the next line
      i++;
      for (const { tag, dash, quoted } of heredocs.splice(0)) {
        let j = i;
        let end = -1;
        let bodyEnd = n;
        while (j < n) {
          const from = j;
          const e = text.indexOf('\n', j);
          const line = text.slice(j, e < 0 ? n : e).replace(/\r$/, '');
          j = e < 0 ? n : e + 1;
          if ((dash ? line.replace(/^\t+/, '') : line) === tag) { end = j; bodyEnd = from; break; }
        }
        // The scan for the terminator is charged too: each unclosed heredoc scans the rest of the text, and every
        // re-reading scans it again. A spent budget stops here; the entry that refuses is left by the outermost reading.
        readings.chars -= j - i;
        if (readings.chars < 0) { readings.spent = true; break; }
        // No terminator: bash reads the rest as the body. The rest is still read, as commands that move no folder.
        if (end < 0) { lost = true; continue; }
        // An unquoted delimiter: bash expands the body, so its `$( )` and backtick spans run.
        if (!quoted && sh) {
          const body = text.slice(i, bodyEnd);
          const bodyMemo = { text: body, at: null }; // one paren table for the whole body
          const spansRead = new Set(); // where the structured walk opened a backtick span; the raw pass skips those
          // In order, so an escaped backtick (a literal one here) never pairs with the next real one, and a `$( )` is
          // read as the code it is: its quotes, comments and heredocs may hold a backtick that opens nothing.
          for (let k = 0; k < body.length && !readings.spent; k++) {
            if (body[k] === '\\') { k++; continue; }
            if (body[k] === '$' && body[k + 1] === '$') { k++; continue; } // `$$` is the process id: its `(` is text
            if (body[k] === '$' && body[k + 1] === '(') {
              k = parse(body, k + 2, { mode, depth: depth + 1, out, close: true, heredocs: [], arith: arithmetic(bodyMemo, k + 1) > 0, memo: bodyMemo }) - 1;
              continue;
            }
            if (body[k] !== '`') continue;
            const s = backtickSpan(body, k);
            if (!s) break;
            spansRead.add(k);
            nested(s.body);
            k = s.end;
          }
          // And the raw readings, kept from before the walk above. Where the reader ends a `$( )` or a quote where bash does not
          // (`$'\''`, a `case` pattern's `)`, `${x:-)}`), the walk above can miss a span or a `$( )` after it; these find
          // it from the raw text. They can only refuse more. Every `$(` is read from where it starts, as it was before that walk, and
          // what each reading scans is charged to the budget. None is skipped for a `\` or a `$` before it: which of those
          // bash runs depends on backslashes before the `$` run and on whether a backtick span holds it.
          for (let k = body.indexOf('$('); k >= 0 && !readings.spent; k = body.indexOf('$(', k + 2)) {
            const e = parse(body, k + 2, { mode, depth: depth + 1, out, close: true, heredocs: [], memo: bodyMemo });
            readings.chars -= e - k;
            if (readings.chars < 0) readings.spent = true;
          }
          for (let k = 0; k < body.length && !readings.spent; k++) {
            if (body[k] === '\\') { k++; continue; }
            if (body[k] !== '`') continue;
            const s = backtickSpan(body, k);
            if (!s) break;
            if (!spansRead.has(k)) nested(s.body);
            k = s.end;
          }
        }
        i = end;
      }
      continue;
    }
    if (sh && c === '\\' && text[i + 1] === '\n') { i += 2; continue; } // a continued line, before a word as inside one
    if (SPACE.test(c)) { endWord(); i++; continue; }
    if (ps && c === '`') {
      if (text[i + 1] === '\n' || (text[i + 1] === '\r' && text[i + 2] === '\n')) { i += text[i + 1] === '\r' ? 3 : 2; continue; }
      w = (w ?? '') + (text[i + 1] ?? '');
      i += 2;
      continue;
    }
    if (cmd && c === '^') {
      if (text[i + 1] === '\n') { i += 2; continue; }
      w = (w ?? '') + (text[i + 1] ?? '');
      i += 2;
      continue;
    }
    if (!cmd && w === null && c === '#') { while (i < n && text[i] !== '\n') i++; continue; }
    if (ps && w === null && c === '<' && text[i + 1] === '#') { const e = text.indexOf('#>', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === ')') {
      endCommand();
      i++;
      if (parens === 0 && close) { endList(false); return i; }
      parens = Math.max(0, parens - 1);
      continue;
    }
    if (c === '&' && text[i + 1] === '>') { endWord(); i += text[i + 2] === '>' ? 3 : 2; redir = '>'; continue; }
    if (c === '|') {
      const pipe = text[i + 1] !== '|';
      endCommand();
      i += pipe ? (text[i + 1] === '&' ? 2 : 1) : 2;
      if (pipe) { meta.stdin = 'pipe'; piped = true; } else { endPipeline(); op = '||'; } // the next command reads it; || ends a pipeline
      joined = true;
      continue;
    }
    if (c === '&') {
      if (text[i + 1] === '&') { endCommand(); endPipeline(); op = '&&'; joined = true; i += 2; continue; }
      // A single & runs the list before it in the background: in sh, and in PowerShell 7 after a command (at the
      // start of one, or after `=`, it is PowerShell's call operator); in cmd it only separates commands.
      const last = w ?? words[words.length - 1];
      endCommand();
      i++;
      if (sh || (ps && last !== undefined && !last.endsWith('='))) endList(true);
      else if (cmd) endList(false);
      else call = true;
      continue;
    }
    // An arithmetic `(( ... ))` is read as the two subshells it is to this parser (its text as commands that move
    // nothing, as bash runs it when it is no arithmetic); only a `<<` in it is a shift, not a heredoc.
    // Two readings, each on its safe side. A `<<` is a shift inside any `((` the paren table matches, wherever it stands
    // (`if((1<<2))`, `then((`, `coproc ((`): reading more lines as commands is safe. Its words are no command (`arith`,
    // which keeps them from moving the folder) only in a true arithmetic command, where a command or `for` starts and
    // not right after `<` or `>`: a process substitution `<((cd x; ...))` is a subshell, whose cd counts.
    if (sh && c === '(' && text[i + 1] === '(') {
      const k = arithmetic(memo, i);
      if (k > 0) {
        arithCloses.push(k);
        if (w === null && text[i - 1] !== '<' && text[i - 1] !== '>' && (leads(words) || (words.length === 1 && words[0] === 'for'))) arithCmds.push(k);
      }
    }
    if (sh && c === '(' && /^[ \t]*\)/.test(text.slice(i + 1, i + 40))) {
      // `name ()`, `function name ()`, and zsh's `name1 name2 () { }`, which defines each name. A reserved word among
      // them (`if f () { :; }; then ...; else cd x; fi`, `then cd () { :; }`) is no name: it opens its compound command,
      // so the words are read as before, and each other name is marked defined all the same (`then cd ()` defines cd).
      const names = [...words, ...(w !== null ? [w] : [])].filter((x, k) => !(k === 0 && x === 'function'));
      const isReserved = (x) => KEYWORDS.has(x) || OPENERS.has(x) || ['time', 'coproc', '{', '}', '!'].includes(x);
      if (names.length && !names.some(isReserved) && names.every((x) => /^[\w.:-]+$/.test(x))) {
        for (const x of names) define(x);
        i = text.indexOf(')', i) + 1;
        continue;
      }
      for (const x of names) if (!isReserved(x) && /^[\w.:-]+$/.test(x)) mark(x);
    }
    if (c === ';' || c === '(') { endCommand(); if (c === '(') parens++; else endList(false); i++; continue; }
    // A group, a function body or a PowerShell script block. In sh `{` and `}` are reserved words where a command starts
    // (after nothing, a reserved word such as then, do, !, time, or `function NAME`): `{` followed by a space, `}` by a
    // space or an operator. `{a,b}`, `{cd`, `{}` and `echo }` are words. A `{ ` after another word (coproc NAME, zsh's
    // `if [[ ]] {`, `git branch { -D x`) is read both ways: as a word of its command, which keeps its options, and as
    // the group it may open, whose commands are read as commands that move nothing.
    if (sh && c === '{' && w === null && !leads(words) && SPACE.test(text[i + 1] ?? '')) nested(text.slice(i + 1, groupEnd(text, i + 1)));
    const brace = ps ? w === null : w === null && leads(words)
      && (c === '{' ? SPACE.test(text[i + 1] ?? '') : /^($|[\s;&|)])/.test(text.slice(i + 1, i + 2)));
    if (!cmd && (c === '{' || c === '}') && brace) {
      if (c === '{' && words.length >= 2 && /^(function|filter|workflow)$/i.test(words[0])) for (const x of words.slice(1)) define(x);
      endCommand();
      if (c === '}') group = Math.max(0, group - 1);
      else group++;
      i++;
      continue;
    }
    // Inside an arithmetic span (by index: the spans end where the paren table says) a `<<` is a shift.
    while (arithCloses.length && arithCloses[arithCloses.length - 1] < i) arithCloses.pop();
    if (sh && c === '<' && text.startsWith('<<', i) && text[i + 2] !== '<' && !inArith && !arithCloses.length) {
      const d = delimiter(text, i + 2);
      if (d) { endWord(); heredocs.push(d); meta.stdin = 'heredoc'; i = d.end; continue; }
    }
    if (c === '<' || c === '>') {
      const fd = w !== null && /^\d+$/.test(w);
      if (fd) w = null; // a file descriptor, as in 2>&1
      endWord();
      // A process substitution: the ( is next. It is the target of a redirection before it (`cat < <(cd x; ...)`), so
      // that redirection takes no word from inside it.
      if (text[i + 1] === '(') { redir = null; i++; continue; }
      let op = c;
      i++;
      while (i < n && '<>&|'.includes(text[i])) op += text[i++];
      if (op.startsWith('<<<')) { meta.stdin = 'herestring'; redir = '<<<'; } else if (op.startsWith('<')) { meta.stdin = meta.stdin ?? 'file'; redir = '<'; } else redir = fd ? `2${op}` : op.replace(/[&|]$/, '');
      continue;
    }
    // A word character.
    if (ps && c === '@' && w === null && (text[i + 1] === "'" || text[i + 1] === '"') && /^\r?\n/.test(text.slice(i + 2, i + 4))) {
      const q = text[i + 1];
      const start = text.indexOf('\n', i) + 1;
      const end = text.indexOf(`\n${q}@`, start);
      w = text.slice(start, end < 0 ? n : end); // a here-string: one word
      if (q === '"') subsIn(w);
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (w === null) w = '';
    if (c === "'" && !cmd) {
      let j = i + 1;
      for (;;) {
        const e = text.indexOf("'", j);
        if (e < 0) { w += text.slice(j); j = n; break; }
        w += text.slice(j, e);
        if (ps && text[e + 1] === "'") { w += "'"; j = e + 2; continue; } // '' inside a PowerShell string
        j = e + 1;
        break;
      }
      i = j;
      continue;
    }
    if (c === '"') {
      i++;
      while (i < n) {
        const d = text[i];
        if (d === '"') {
          if (ps && text[i + 1] === '"') { w += '"'; i += 2; continue; }
          break;
        }
        if (sh && d === '\\' && '"\\$`\n'.includes(text[i + 1] ?? '')) { if (text[i + 1] !== '\n') w += text[i + 1]; i += 2; continue; }
        if (ps && d === '`') { w += text[i + 1] ?? ''; i += 2; continue; }
        if (!cmd && d === '$' && text[i + 1] === '(') { i = sub(i); continue; }
        if (sh && d === '`') {
          const s = backtickSpan(text, i, true);
          if (s) { nested(s.body); w += '`…`'; i = s.end + 1; continue; }
        }
        w += d;
        i++;
      }
      i++;
      continue;
    }
    if (sh && c === '\\') {
      const d = text[i + 1];
      if (d === '\n') { i += 2; continue; }
      if (d !== undefined && ESCAPABLE.includes(d)) { w += d; i += 2; continue; }
      if (d !== undefined) (drops ??= new Set()).add(w.length); // kept here, dropped by bash
      w += c;
      i++;
      continue;
    }
    if (!cmd && c === '$' && text[i + 1] === '(') { i = sub(i); continue; }
    if (sh && c === '`') {
      const s = backtickSpan(text, i);
      if (s) { nested(s.body); w += '`…`'; i = s.end + 1; continue; }
    }
    w += c;
    i++;
  }
  endCommand();
  endList(false);
  return n;
}

/**
 * The backtick span that opens at `i`, as bash reads it: inside it a backslash before `` ` ``, `\` or `$` (and `"`
 * when the span sits in double quotes, `dq`) comes off, so `` \` `` opens a span nested in this one, and the first
 * other backtick closes it, whatever quotes come before it. { body, end } with `end` at the closing backtick; null when
 * none closes it.
 */
function backtickSpan(text, i, dq = false) {
  let body = '';
  for (let k = i + 1; k < text.length; k++) {
    const ch = text[k];
    if (ch === '\\' && k + 1 < text.length && (dq ? '`\\$"' : '`\\$').includes(text[k + 1])) { body += text[k + 1]; k++; continue; }
    if (ch === '`') return { body, end: k };
    body += ch;
  }
  return null;
}

/**
 * A heredoc's delimiter after `<<` (at `j`), as bash reads it: an optional `-`, then one word whose quotes and
 * backslashes come off (`E\OF` and `E"O"F` are both `EOF`). { tag, dash, end } or null.
 */
function delimiter(text, j) {
  const dash = text[j] === '-';
  if (dash) j++;
  while (text[j] === ' ' || text[j] === '\t') j++;
  let tag = '';
  let quoted = false; // any quoting: bash then leaves the body as it is (no $( ) runs in it)
  for (; j < text.length && !/[\s;&|<>()]/.test(text[j]); j++) {
    const c = text[j];
    if (c === "'") { const e = text.indexOf("'", j + 1); if (e < 0) return null; tag += text.slice(j + 1, e); j = e; quoted = true; continue; }
    if (c === '"') {
      let k = j + 1;
      for (; k < text.length && text[k] !== '"'; k++) tag += text[k] === '\\' && '"\\$`'.includes(text[k + 1]) ? text[++k] : text[k];
      if (k >= text.length) return null;
      j = k;
      quoted = true;
      continue;
    }
    if (c === '\\') { if (j + 1 < text.length) tag += text[++j]; quoted = true; continue; }
    tag += c;
  }
  return tag ? { tag, dash, end: j, quoted } : null;
}

/**
 * Where an arithmetic `((` at `i` closes (the index of its last `)`), or -1. bash reads `((` as arithmetic only when
 * the `)` that closes the second `(` is followed at once by `)`; otherwise it is two subshells (`((true); git stash)`).
 */
function arithmetic(memo, i) {
  const { text } = memo;
  const m = parens(memo)[i + 1];
  return m >= 0 && text[m + 1] === ')' ? m + 1 : -1;
}

/**
 * For each `(` of the memo's text, the index of the `)` that closes it (-1 when none), from one pass that skips what
 * bash's matcher skips: single-quoted text, a backslash's next character, backtick spans, and double-quoted text
 * except a `$( )` in it, which is read as code again until its `)`. Built once per text.
 */
function parens(memo) {
  if (!memo.at) {
    const { text } = memo;
    const at = new Int32Array(text.length).fill(-1);
    const open = []; // [index of the `(`, whether it was opened by a `$(` inside double quotes]
    let dq = false;
    const skip = (k, q) => { const e = text.indexOf(q, k + 1); return e < 0 ? text.length : e; };
    for (let k = 0; k < text.length; k++) {
      const c = text[k];
      if (c === '\\') { k++; continue; }
      if (c === '`') { const s = backtickSpan(text, k); k = s ? s.end : text.length; continue; }
      if (dq) {
        if (c === '"') dq = false;
        else if (c === '$' && text[k + 1] === '(') { open.push([k + 1, true]); dq = false; k++; }
        continue;
      }
      if (c === "'") { k = skip(k, "'"); continue; }
      if (c === '"') { dq = true; continue; }
      if (c === '(') open.push([k, false]);
      else if (c === ')' && open.length) { const [o, inDq] = open.pop(); at[o] = k; if (inDq) dq = true; }
    }
    memo.at = at;
  }
  return memo.at;
}

/** Where a group opened before `j` would end: the next `}` that starts a word and ends one; the text's end when none. */
function groupEnd(text, j) {
  const re = /[\s;&]\}(?=$|[\s;&|)])/g;
  re.lastIndex = Math.max(0, j - 1);
  const m = re.exec(text);
  return m ? m.index + 1 : text.length;
}

/** True when the words read so far leave a command's start open: none, reserved words, `time [-p]`, `function NAME`. */
const leads = (words) => words.every((x) => KEYWORDS.has(x) || x === 'time' || x === '-p')
  || (words.length >= 2 && words[0].toLowerCase() === 'function'); // zsh's `function a b { }` defines both

/**
 * One simple command: keywords, env assignments and wrapper words off the front; a shell's body read too. `alts`
 * holds, by index, the words bash reads without a backslash the word keeps: the command is then read again so.
 */
function simple(words, meta, out, depth, mode, scoped, alts = [], reread = false) {
  const a = [...words];
  const env = {};
  let stdin = meta.stdin;
  const chdir = [];        // each env -C, in order: a nested env resolves its folder from the one before
  let wrapped = false;     // a program (not the shell) runs the command: a cd there moves no shell
  for (;;) {
    while (a.length && KEYWORDS.has(a[0])) a.shift();
    while (a.length && /^[A-Za-z_]\w*=/.test(a[0])) {
      const x = a.shift();
      env[x.slice(0, x.indexOf('='))] = x.slice(x.indexOf('=') + 1);
    }
    const p = a.length ? progOf(a[0]) : '';
    if (p === 'env') {
      a.shift();
      const d = envOptions(a);
      if (d !== undefined) chdir.push(d);
      wrapped = true;
      continue;
    }
    if (!Object.hasOwn(WRAPPERS, p) || (p === 'command' && /^-[vV]$/.test(a[1] || ''))) break;
    if (!IN_SHELL.has(p)) wrapped = true;
    a.shift();
    while (a.length && a[0].startsWith('-') && a[0] !== '-') {
      const f = a.shift();
      if (f === '--') break;
      if (WRAPPERS[p].includes(f)) a.shift();
    }
    if (p === 'timeout' && a.length) a.shift(); // its duration
    if (p === 'xargs') stdin = undefined;       // xargs turns stdin into arguments
    if (p === 'flock') {
      a.shift();                                // its lock file (or descriptor)
      if (a[0] === '-c' || a[0] === '--command') a.splice(0, 2, 'sh', '-c', a[1] ?? '');
      else if (a[0]?.startsWith('--command=')) a.splice(0, 1, 'sh', '-c', a[0].slice(10));
    }
  }
  // `reread`: true on the reading as written, 'bash' on the one bash makes.
  const again = reread || alts.length > 0;
  const shown = { env, stdin, redirs: meta.redirs, scoped, mode, ...(depth > 0 ? { nested: true } : {}), ...(chdir.length ? { chdir } : {}),
    ...(wrapped ? { wrapped } : {}), ...(again ? { reread: again } : {}) };
  if (!a.length) {
    if (Object.keys(env).length || meta.redirs.length) out.push({ argv: [], prog: '', stdinProgram: false, ...shown });
  } else {
    // A program named by a variable or a substitution may be empty or a wrapper (`$X git stash`, `env "$X" git stash`
    // with X=command): the words after it are read as a command too, first, in the same folder (sh).
    if (mode === 'sh' && a.length > 1 && /[$`]/.test(a[0])) simple(a.slice(1), meta, out, depth, mode, scoped, [], true);
    const prog = progOf(a[0]);
    const body = bodyOf(prog, a);
    out.push({ argv: a, prog, stdinProgram: body === STDIN || readsStdin(prog, a), ...shown });
    // A trap's command runs later, wherever the shell is then: `deferred`.
    if (body && body !== STDIN) for (const c of commands(body.text, body.mode, depth + 1)) out.push({ ...c, scoped: true, ...(prog === 'trap' ? { deferred: true } : {}) });
  }
  if (alts.length) simple(words.map((x, k) => alts[k] ?? x), meta, out, depth, mode, scoped, [], 'bash');
  // A PowerShell assignment runs what is on its right: that is read as a command of its own too, after it.
  if (mode === 'ps') {
    const rhs = psAssigned(words);
    if (rhs?.length) simple(rhs, meta, out, depth, mode, scoped);
  }
}

/**
 * The words on the right of a PowerShell assignment, or null: the targets are `$x`, `$x.y`, `[type]$x`, `[type] $x`
 * and comma lists (`$a, $b`), the operator `=` (or `+=`, `??=` ...) stands alone or is glued to either side
 * (`$x =git`, `$x= git`, `$x=git`).
 */
function psAssigned(words) {
  if (!/^[$[]/.test(words[0] ?? '')) return null;
  for (let k = 0; k < words.length && k < 8; k++) {
    const x = words[k];
    const lead = /^(?:[-+*/%]|\?\?)?=(?!=)([\s\S]*)$/.exec(x);
    if (lead && k > 0) return [lead[1], ...words.slice(k + 1)].filter(Boolean);
    const glued = /^((?:\[[^\]]*\])*\$[^=\s]*?|\[[^\]]*\])(?:[-+*/%]|\?\?)?=(?!=)([\s\S]*)$/.exec(x);
    if (glued && !/[=!<>]$/.test(glued[1])) return [glued[2], ...words.slice(k + 1)].filter(Boolean);
    if (!/^(?:\[[^\]]*\])*\$|^\[[^\]]*\]$|^,$|,$/.test(x)) return null;
  }
  return null;
}

/**
 * Reads env's options off the front of `a`, as env does: `-S`/`--split-string` puts the words of its string back in
 * front (they may hold more options), `-C`/`--chdir` names the folder the command starts in. Returns that folder
 * (env keeps the last one given), or undefined.
 */
function envOptions(a) {
  let dir;
  const value = (name, v) => {
    if (name === 'C' || name === '--chdir') dir = v ?? '';
    if (name === 'S' || name === '--split-string') a.unshift(...splitString(v ?? ''));
  };
  while (a.length && a[0].startsWith('-')) {
    const x = a.shift();
    if (x === '--') break;
    if (x === '-') continue; // -i
    if (x.startsWith('--')) {
      const eq = x.indexOf('=');
      const given = eq < 0 ? x : x.slice(0, eq);
      const names = Object.hasOwn(ENV_LONG, given) ? [given] : Object.keys(ENV_LONG).filter((k) => k.startsWith(given));
      const name = names.length === 1 ? names[0] : given;
      if (ENV_LONG[name] === 1) value(name, eq < 0 ? a.shift() : x.slice(eq + 1));
      continue;
    }
    for (let j = 1; j < x.length; j++) {
      if (!ENV_SHORT_VALUE.includes(x[j])) continue;
      value(x[j], x.slice(j + 1) || a.shift());
      break;
    }
  }
  return dir;
}

/**
 * The words of `env -S`'s string, split as env splits them: spaces separate; single quotes keep all but \\ and \';
 * double quotes and bare text read \" \\ \$ \# \' \_ (a space in double quotes, a separator outside) and \t \n \r \f \v;
 * \c ends the string, and so does a # that starts a word. `${VAR}` is left as written (not expanded, as elsewhere).
 */
function splitString(s) {
  const out = [];
  let w = null;
  let q = '';
  const ESC = { t: '\t', n: '\n', r: '\r', f: '\f', v: '\v', '"': '"', '\\': '\\', $: '$', '#': '#', "'": "'" };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!q && /\s/.test(c)) { if (w !== null) out.push(w); w = null; continue; }
    if (!q && c === '#' && w === null) break;
    if (c === "'" && q !== '"') { q = q ? '' : "'"; w ??= ''; continue; }
    if (c === '"' && q !== "'") { q = q ? '' : '"'; w ??= ''; continue; }
    if (c === '\\' && i + 1 < s.length) {
      const d = s[++i];
      if (q === "'") { w = (w ?? '') + (d === '\\' || d === "'" ? d : `\\${d}`); continue; }
      if (d === 'c') break;
      if (d === '_') { if (q) w = `${w ?? ''} `; else { if (w !== null) out.push(w); w = null; } continue; }
      w = (w ?? '') + (ESC[d] ?? d);
      continue;
    }
    w = (w ?? '') + c;
  }
  if (w !== null) out.push(w);
  return out;
}

const STDIN = Symbol('stdin');

/** The command text a shell, PowerShell, cmd, eval, iex or wsl runs ({ text, mode }), STDIN when it reads it from stdin, or null. */
function bodyOf(prog, a) {
  if (SHELLS.has(prog)) {
    let c = false;
    let s = false;
    for (let i = 1; i < a.length; i++) {
      const x = a[i];
      if (x === '-') return c ? null : STDIN;
      if (x === '--') return c ? (a[i + 1] ? { text: a[i + 1], mode: 'sh' } : null) : a[i + 1] ? null : STDIN;
      if (/^-[A-Za-z]*c[A-Za-z]*$/.test(x)) { c = true; continue; }
      if (/^-[A-Za-z]*s[A-Za-z]*$/.test(x)) s = true;
      if (/^[-+][oO]$/.test(x) || ['--rcfile', '--init-file'].includes(x)) { i++; continue; }
      if (/^[-+]/.test(x)) continue;
      return c ? { text: x, mode: 'sh' } : s ? STDIN : null;
    }
    return c ? null : STDIN;
  }
  if (prog === 'pwsh' || prog === 'powershell') {
    if (a.length === 1) return STDIN;
    for (let i = 1; i < a.length; i++) {
      const x = a[i].toLowerCase();
      const is = (name) => x.length >= 2 && name.startsWith(x);
      if (x === '-') return STDIN;
      if (!x.startsWith('-')) return { text: a.slice(i).join(' '), mode: 'ps' };
      if (is('-command')) return a[i + 1] === '-' ? STDIN : { text: a.slice(i + 1).join(' '), mode: 'ps' };
      if (is('-encodedcommand') || x === '-ec') {
        // Not wrapped in try: base64 decoding does not throw, and an error here (out of stack) must reach the guard.
        return { text: Buffer.from(a[i + 1] || '', 'base64').toString('utf16le'), mode: 'ps' };
      }
      if (is('-file')) return a[i + 1] === '-' ? STDIN : null;
      if (['-ep', '-ex', '-wd', '-of', '-if', '-v', '-w'].includes(x) || PS_VALUE.some((p) => x.length >= 3 && p.startsWith(x))) i++;
    }
    return null;
  }
  if (prog === 'cmd') {
    const i = a.findIndex((x, k) => k > 0 && /^\/\/?[ck]$/i.test(x)); // Git Bash writes /c as //c (no path conversion)
    return i > 0 ? { text: a.slice(i + 1).join(' '), mode: 'cmd' } : STDIN;
  }
  if (prog === 'eval') return { text: a.slice(1).join(' '), mode: 'sh' };
  if (prog === 'trap') { // trap '<cmd>' SIGNAL...: the command runs later, in this shell
    const x = a.slice(1).find((y) => !y.startsWith('-'));
    return x && a.length > 2 ? { text: x, mode: 'sh' } : null;
  }
  if (prog === 'iex' || prog === 'invoke-expression') {
    const rest = a.slice(1).filter((x) => !/^-command$/i.test(x));
    return rest.length ? { text: rest.join(' '), mode: 'ps' } : STDIN;
  }
  if (prog === 'wsl') {
    for (let i = 1; i < a.length; i++) {
      const x = a[i];
      if (x === '-e' || x === '--exec' || x === '--') return { text: a.slice(i + 1).join(' '), mode: 'sh' };
      if (['-d', '--distribution', '-u', '--user', '--cd'].includes(x)) { i++; continue; }
      if (!x.startsWith('-')) return { text: a.slice(i).join(' '), mode: 'sh' };
    }
  }
  return null;
}

/** True when node or python takes its program from stdin: `-`, or no script, -e, -c or -m. */
function readsStdin(prog, a) {
  const args = a.slice(1);
  if (prog === 'node') {
    if (args.includes('-')) return true;
    return !args.some((x) => !x.startsWith('-') || /^(-e|--eval|-p|--print|--test|-v|--version|-h|--help|-c|--check|-i|--interactive)(=|$)/.test(x));
  }
  if (/^python(3(\.\d+)?)?$/.test(prog)) {
    if (args.includes('-')) return true;
    return !args.some((x) => !x.startsWith('-') || /^-[cm]/.test(x) || /^(-V|--version|-h|--help)$/.test(x));
  }
  return false;
}
