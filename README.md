# herdr-tell

A Herdr app mod: a picker that inserts a ready-to-send routing instruction into
the terminal you were in, so your agent can hand a request to another Herdr
agent over `hc`.

[![GitHub stars](https://img.shields.io/github/stars/R3iP-7c1/herdr-tell?style=social)](https://github.com/R3iP-7c1/herdr-tell)

![Tell](mods/tell/preview.png)

## What it does

- Opens a popup with the live agents reported by `agents()`, filtered with a
  fuzzy match on address, space, tab, pane, title, program, terminal name, cwd
  and template.
- Shows each row the way the Agents panel does: `space · title`, then the
  address.
- On Enter, writes a routing instruction to the clipboard, closes the popup,
  focuses the terminal that had the keyboard before it, and pastes.
- The paste does not submit: you append your request and press Enter yourself.

The inserted text:

```text
Route your next request to herdr terminal t7 (OpenCode · …).
Send it with: hc send t7 '<your request>'
Ask it to reply with: hc send t1 '<concise answer>'
If the answer is long, or the user asks for a file, tell it to write to
/tmp/herdr-tell/t7.md and send only that path.
Then read that file locally: /tmp/herdr-tell/t7.md
If nothing comes back, read its screen with: hc read t7 --lines 80

Request:
```

For a remote target (`vps/t8`), the file line names the machine and the read
line becomes `hc file read --on vps /tmp/herdr-tell/vps_t8.md`.

## Install

```sh
git clone https://github.com/R3iP-7c1/herdr-tell.git
cd herdr-tell
./install.sh
```

`install.sh` copies `mods/tell` into
`${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/tell`, runs
`herdr-app check`, and prints the keybinding to merge.

### With your agent

Read `~/.config/herdr-app/AGENTS.md`, then add this mod:

```text
https://github.com/R3iP-7c1/herdr-tell/tree/main
```

Add to `keys.json`, under `global` (merge, do not replace the file):

```json
"ctrl-shift-y": "mod.open:tell"
```

The palette entry is already declared in `mods/tell/mod.json`: `Ctrl+P`, type
`tell`, Enter.

## Requirements

- Herdr app with `hc` in `PATH`.
- Agents that can run `hc` (OpenCode, Claude Code, Codex, Pi, …).
- The mod targets local and remote terminals alike; a remote target receives
  the message through its core.

## File mode and permissions

The file mode writes outside the target project, in `/tmp/herdr-tell/`. With
the default OpenCode policy this is allowed; if the target asks, choose
**Allow once** or **Always allow** (the saved rule is project-scoped), or add
narrow rules to its `opencode.jsonc`:

```jsonc
{
  "permissions": [
    { "action": "external_directory", "resource": "/tmp/herdr-tell/*", "effect": "allow" },
    { "action": "read", "resource": "/tmp/herdr-tell/*", "effect": "allow" },
    { "action": "edit", "resource": "/tmp/herdr-tell/*", "effect": "allow" }
  ]
}
```

The parent reads the file with its `read` tool (local) or `hc file read --on
<machine>` (remote).

## Limits

- The target is the terminal that had keyboard focus before the popup, not
  necessarily the pane under the mouse. There is no pane hit-test in the mod
  API.
- The clipboard is overwritten and the text is inserted at the cursor; if the
  composer already holds text, the template lands in the middle.
- Nothing is submitted, so the user stays in control.
- `hc send` into the parent creates a new turn: replies arrive as tagged user
  messages.
- Screen fallback (`hc read --lines 80`) is unreliable while the target is
  still working; prefer the `hc send` or file reply.

## Files

```text
mods/tell/main.js    the view and the picker
mods/tell/mod.json   overlay, palette entry
keys.json            the key this mod expects (merge it)
install.sh           copy, check, print the keybinding
```

## License

MIT. See [LICENSE](LICENSE).

If this mod saves you a context switch, a star helps other Herdr users find
it: [★ Star herdr-tell](https://github.com/R3iP-7c1/herdr-tell).
