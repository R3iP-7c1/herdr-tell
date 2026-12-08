// A shortcut picker: choose a herdr agent, then insert a routing instruction
// into the terminal that had the keyboard before the popup (your prompt).
import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { agents, terminals, focused, run, closeOverlay, props, theme, checking } from "herdr";

const REPO = "https://github.com/R3iP-7c1/herdr-tell";

// Lowercase and strip diacritics so "acme" also matches "acmé".
function norm(value) {
  const text = String(value ?? "").toLowerCase();
  try {
    return text.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  } catch {
    return text;
  }
}

// Subsequence match. Returns null when the term is not there, else a score:
// lower is better (early and compact matches win).
function fuzzyScore(haystack, term) {
  let at = 0;
  let first = -1;
  let gaps = 0;
  for (const ch of term) {
    const i = haystack.indexOf(ch, at);
    if (i === -1) return null;
    if (first === -1) first = i;
    gaps += i - at;
    at = i + 1;
  }
  return first + gaps;
}

// One agent as a list of searchable fields, so a term cannot match across
// two unrelated fields ("acme" in the space and "web" in the title).
function fields(agent, meta) {
  return [
    agent.address,
    agent.space_name,
    agent.tab_name,
    agent.pane_name,
    agent.title,
    agent.program?.name,
    agent.app,
    meta?.name,
    meta?.cwd,
    meta?.template,
    meta?.where,
    meta?.labels?.where,
  ]
    .map(norm)
    .filter(Boolean);
}

export default class Tell extends View {
  init(_props, cx) {
    this.from = focused()?.terminal ?? null;
    this.query = "";
    this.at = 0;
    this.input = InputState.new({ placeholder: "Tell an agent…" });
    this.input.on("change", (_e, cx) => {
      this.query = this.input.value();
      this.at = 0;
      cx.notify();
    });
    this.input.on("submit", (_e, cx) => this.pick(this.selected(), cx));
    this.input.focus();
    // The host may take focus after init; refocus later, but never leave a
    // pending task behind during `herdr-app check`.
    if (!checking()) cx.timer.after(600, () => this.input.focus());
    this.handle = cx.focus_handle();
  }

  selected() {
    const rows = this.rows();
    if (!rows.length) return undefined;
    return rows[Math.min(this.at, rows.length - 1)];
  }

  rows() {
    const query = norm(this.query).trim();
    const all = agents().filter((a) => a.address !== this.from);
    if (!query) return all;

    const terms = query.split(/\s+/).filter(Boolean);
    const meta = new Map(terminals().map((t) => [t.address, t]));

    return all
      .map((agent, index) => {
        const list = fields(agent, meta.get(agent.address));
        let total = 0;
        for (const term of terms) {
          let best = null;
          for (const field of list) {
            const score = fuzzyScore(field, term);
            if (score !== null && (best === null || score < best)) best = score;
          }
          if (best === null) return { agent, index, score: null };
          total += best;
        }
        return { agent, index, score: total };
      })
      .filter((row) => row.score !== null)
      .sort((left, right) => left.score - right.score || left.index - right.index)
      .map((row) => row.agent);
  }

  close() {
    closeOverlay(props().overlay);
  }

  instruction(agent) {
    const program = agent.program?.name ?? agent.app ?? "agent";
    const label = [program, agent.title || agent.pane_name].filter(Boolean).join(" · ");
    const file = `/tmp/herdr-tell/${agent.address.replace(/[^a-zA-Z0-9_-]/g, "_")}.md`;
    const machine = agent.address.includes("/") ? agent.address.split("/")[0] : null;
    return [
      `Route your next request to herdr terminal ${agent.address} (${label}).`,
      `Send it with: hc send ${agent.address} '<your request>'`,
      this.from
        ? `Ask it to reply with: hc send ${this.from} '<concise answer>'`
        : "Ask it to reply with hc send to your own terminal id.",
      `If the answer is long, or the user asks for a file, tell it to write to ${file} and send only that path.`,
      machine
        ? `That file is on ${machine}; read it with: hc file read --on ${machine} ${file}`
        : `Then read that file locally: ${file}`,
      `If nothing comes back, read its screen with: hc read ${agent.address} --lines 80`,
      "",
      "Request: ",
    ].join("\n");
  }

  pick(agent, cx) {
    if (!agent) return;
    cx.write_to_clipboard(this.instruction(agent));
    this.close();
    if (this.from) run("pane.focus", { terminal: this.from });
    run("terminal.paste");
  }

  key(e, cx) {
    const rows = this.rows();
    if (e.key === "escape") this.close();
    else if (e.key === "down") this.at = rows.length ? (this.at + 1) % rows.length : 0;
    else if (e.key === "up") this.at = rows.length ? (this.at + rows.length - 1) % rows.length : 0;
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  render(cx) {
    const f = focused();
    if (f?.terminal) this.from = f.terminal;
    const t = theme();
    const rows = this.rows();
    const at = rows.length ? Math.min(this.at, rows.length - 1) : -1;
    return v_flex()
      .id("tell")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .w_full()
      .min_h(0)
      .p(14)
      .gap(8)
      .bg(t.popover)
      .text_color(t.foreground)
      .text_size(13)
      .child(
        h_flex()
          .items_center()
          .child(div().flex_1().text_size(15).font_semibold().child("Tell an agent"))
          .child(
            div()
              .id("tell-esc")
              .px(6)
              .py(2)
              .rounded(5)
              .text_size(11)
              .text_color(t.dim)
              .cursor_pointer()
              .hover((s) => s.bg(t.hover).text_color(t.foreground))
              .on_click(() => this.close())
              .child("Esc"),
          ),
      )
      .child(
        h_flex()
          .h(34)
          .flex_none()
          .px(9)
          .items_center()
          .rounded(8)
          .border_1()
          .border_color(t.accent)
          .bg(t.background)
          .child(Input.new(this.input).flex_1().h_full().text_size(12.8)),
      )
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .overflow_y_scrollbar()
          .gap(1)
          .children(
            rows.map((a, i) =>
              h_flex()
                .id(`tell-${a.address}`)
                .gap(8)
                .px(6)
                .py(3)
                .rounded(6)
                .when(i === at, (el) => el.bg(t.selected))
                .hover((s) => s.bg(t.raised))
                .on_click(() => this.pick(a, cx))
                .child(
                  div()
                    .flex_none()
                    .text_color(t.foreground)
                    .child(a.space_name || a.pane_name || a.program?.name || a.address),
                )
                .child(div().flex_none().text_color(t.dim).child("·"))
                .child(
                  div()
                    .flex_1()
                    .truncate()
                    .text_color(t.muted)
                    .child(a.title || a.program?.name || a.pane_name || ""),
                )
                .child(div().flex_none().text_color(t.dim).child(a.address)),
            ),
          ),
      )
      .child(
        h_flex()
          .items_center()
          .gap(8)
          .child(
            div()
              .flex_1()
              .text_size(11)
              .text_color(t.dim)
              .child(rows.length ? "fuzzy · ↑/↓ · Enter inserts · Esc closes" : "No agent matches"),
          )
          .child(
            div()
              .id("tell-star")
              .flex_none()
              .text_size(11)
              .text_color(t.dim)
              .cursor_pointer()
              .hover((s) => s.text_color(t.foreground))
              .on_click((_e, cx) => cx.open_url(REPO))
              .child("★ Star"),
          ),
      );
  }
}
