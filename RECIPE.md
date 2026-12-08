# Herdr Tell

A fuzzy popup over your Herdr window: pick a running agent and insert a
ready-to-send routing instruction into your prompt. A small building block for
multi-agent orchestration and inter-agent communication: your agent hands the
request over with `hc send`, waits for the answer, and brings it back — no
terminal hopping, no copy-pasting agent IDs.

![Herdr Tell](preview.png)

## What you see

A centered popup anchored at the top of the window, 480 px wide, up to 60% of
the window height. A search field at the top, the agent list below, and a
one-line footer.

Each row has the shape `space · title` with the address at the right, matching
the Agents panel. The selected row uses the theme selection color; hover uses
the raised color. The footer reads `fuzzy · ↑/↓ · Enter inserts · Esc closes`
on the left and `★ Star` on the right, or `No agent matches`.

`preview.png` shows two states: the picker over the agents panel, and the
instruction inserted in the prompt, ready to send.

## How it behaves

- The search is fuzzy and case-insensitive, and strips diacritics. Every
  whitespace-separated term must match one field; the score prefers early and
  compact matches. Fields: address, space, tab, pane, title, program, app,
  terminal name, cwd, template and the `where` label.
- `↑`/`↓` move the selection, wrapping at both ends.
- Enter inserts. Esc closes without inserting.
- Inserting writes the instruction to the clipboard, closes the popup, focuses
  the terminal that had keyboard focus before the popup, and runs
  `terminal.paste`. The text is not submitted.
- The terminal that had focus before the popup is excluded from the list, so an
  agent cannot be told to message itself.
- The footer's `★ Star` opens the repository in the browser.
- The popup is available from the palette entry `Tell an agent` and from the
  expected key `ctrl-shift-y`.

## Built from

- `mods/tell/main.js`: a `View` from `gpui-kit`, `InputState` and `Input` from
  `gpui-base`. Live data comes from `agents()`, `terminals()` and `focused()`.
  Actions use `cx.write_to_clipboard`, `closeOverlay`, `run("pane.focus")` and
  `run("terminal.paste")`. The footer's `★ Star` link calls `cx.open_url` to
  the repository.
- `mods/tell/mod.json`: `place: none`, a top popup overlay, and a palette entry
  that runs `mod.open {name: "tell"}`.
- `keys.json`: the `ctrl-shift-y` binding, to merge into the user's file.
- `install.sh`: copies the mod into the app home, runs `herdr-app check`, and
  prints the binding.
- No network access, no `exec`, no file writes by the mod itself.

## Watch out

- The mod API has no pane geometry or drop hit-test, so the insertion target is
  the last focused terminal, not a pane under the pointer. Do not promise
  drag-and-drop onto a specific pane.
- `terminal.paste` targets the focused terminal. Focus the saved terminal first;
  closing an overlay alone is not enough if focus restoration is delayed.
- Pasting overwrites the clipboard and inserts at the cursor.
- The file mode path is `/tmp/herdr-tell/<address>.md`. On a remote target the
  file lives on that machine; read it with `hc file read --on <machine>`.
- The target may need an `external_directory` permission for `/tmp/herdr-tell/*`.
- `agents()` only lists terminals whose program reports a status; plain shells
  are intentionally absent.
- A timer started in `init` must be guarded with `checking()`: otherwise
  `herdr-app check` reports a stranded `cx.timer.after` on every run.

## Done when

- `herdr-app check mods/tell` passes.
- The popup opens from the palette and from the key.
- `acme-web` filters to the matching agent.
- Enter inserts the template into the focused composer without submitting.
- Selecting a target and sending ends with a tagged `hc send` reply, or a file
  path that the parent can read.
