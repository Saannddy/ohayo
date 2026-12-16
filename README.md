# おはよう — API Waker

> **"Good Morning"** — A native desktop API scheduler and tester with a soft pastel morning theme, real-time stats, and a sleepy mascot with a bell who keeps your free-tier APIs awake.

Built with **Tauri 2** (Rust backend) + **React / TypeScript** frontend.

---

## Features

- **3 scheduling modes** — Once, Repeat N times, Continuous until HH:MM
- **HTTP, GraphQL, tRPC and gRPC** — every HTTP method; GraphQL query + variables; tRPC queries and mutations; gRPC unary and server-streaming calls from a `.proto` file or server reflection
- **API tests** — add an `expect` block (status, time, headers, JSON paths) to any request and run a folder or the whole collection; reports export as Markdown, JSON or JUnit XML
- **Custom headers** — Key/value editor per request
- **Request body** — Raw body for POST / PUT / PATCH
- **Live response log** — Color-coded by status (2xx / 3xx / 4xx / 5xx / ERR); export as Markdown or JSON, or **Copy for AI** to paste a diagnosis-ready summary (secrets redacted) into a chat
- **Response inspector** — Dedicated Logs page with full response body (pretty JSON) + headers
- **Real-time stats** — Total, success %, avg ms, last status code
- **Collections** — Bruno-style folders of `.ohy` request files in a folder you pick on disk
- **Import / Export** — Bundle a whole collection to a single `.ohy` file and back
- **Environment variables** — Per-collection environments; reference as `{{name}}` in URL, headers, body
- **Delete confirmation** — Modal shows exactly what will be removed
- **Morning / Night themes** — Pastel lavender-to-peach sky by day, deep plum by night; toggle in the sidebar (remembered, with a circular reveal)
- **Down / back-up alerts** — Desktop notification when your API stops answering, and when it wakes again
- **Shortcuts** — ⌘↵ send / stop, ⌘S save, ⌘N new request
- **Copy as cURL** (or grpcurl), duplicate requests, and save or move requests into any folder (drag-and-drop or picker)
- **Mini charts** — Recent-results strip and response-time sparkline in the stats row
- **Sunrise progress bar** — Shows the countdown to the next request

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18 + | [nodejs.org](https://nodejs.org) |
| Rust + Cargo | stable | `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \| sh` |
| npm | 9 + | bundled with Node |

> **macOS only:** Xcode Command Line Tools are required.
> ```bash
> xcode-select --install
> ```

> **Linux only:** Tauri needs system libraries (WebKitGTK, GTK, etc.) that are **not** installed by `npm install` or `cargo`. Install them from your distro before building.
>
> **Arch / Manjaro**
> ```bash
> sudo pacman -S --needed \
>   webkit2gtk-4.1 base-devel curl wget file openssl \
>   appmenu-gtk-module libappindicator-gtk3 librsvg
> ```
>
> **Debian / Ubuntu**
> ```bash
> sudo apt update && sudo apt install -y \
>   libwebkit2gtk-4.1-dev build-essential curl wget file \
>   libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
> ```
>
> **Fedora**
> ```bash
> sudo dnf install -y webkit2gtk4.1-devel openssl-devel curl wget file \
>   libappindicator-gtk3-devel librsvg2-devel && sudo dnf group install -y "C Development Tools and Libraries"
> ```
>
> See [Tauri prerequisites](https://tauri.app/start/prerequisites/) for other distros.

After installing Rust, reload your shell (or open a new terminal):
```bash
source "$HOME/.cargo/env"
```

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/Saannddy/ohayo.git
cd ohayo

# 2. Install JS dependencies
npm install

# 3. Run in development mode
npm run tauri dev
```

> **First run takes 5–10 minutes** — Rust compiles ~400 crates and caches them.
> Every subsequent run starts in under 10 seconds.

---

## Build (production binary)

```bash
npm run tauri build
```

Output: `src-tauri/target/release/bundle/`
- macOS → `.dmg` + `.app`
- Windows → `.msi` + `.exe`
- Linux → `.deb` + `.AppImage`

---

## Collections (`.ohy`)

A collection is just a folder you pick on disk. Each saved request is one
pretty-printed JSON file with the `.ohy` extension; subfolders group requests.
Environments live in an `environments/` subfolder.

```
MyCollection/
├── collection.ohy           # collection metadata
├── environments/
│   ├── dev.ohy              # { "name": "dev", "vars": { "host": "..." } }
│   └── prod.ohy
├── GitHub/
│   └── list-repos.ohy
└── health-check.ohy
```

Because it's plain files in a folder, collections are git-friendly and portable.
Use **Export** to bundle the whole tree into a single `.ohy` file, and **Import**
to reconstruct it elsewhere.

The full file format, including the protocols and the `expect` test block, is in
[docs/OHY_FORMAT.md](docs/OHY_FORMAT.md). It is written so you can hand it to an AI
assistant and have it write test files for your API. [examples/demo](examples/demo)
is a small working collection (HTTP, GraphQL and tRPC) to open and run.

## Testing

1. Open a request and add checks in its **Tests** tab (or write the `expect` block in the file).
2. Run tests from the flask button in the sidebar (whole collection), on a folder row (that folder), or **Run check** in the Tests tab (one request).
3. The **Tests** page shows each result. **Copy for AI** copies a Markdown report with every failed check, the request sent and the response received; **Export** saves Markdown, JSON or JUnit XML.

```json
{
  "url": "{{baseUrl}}/users/1",
  "expect": {
    "status": 200,
    "maxMs": 800,
    "json": { "$.id": 1, "$.email": { "matches": "@" } }
  }
}
```

---

## Project Structure

```
ohayo/
├── src/                        # React / TypeScript frontend
│   ├── App.tsx
│   ├── components/
│   │   ├── Sky.tsx             # Pastel sky: dot grid, sparkles, night stars
│   │   ├── Brand.tsx           # Logo + おはよう sticker wordmark
│   │   ├── Dropdown.tsx        # Themed select (method, environment, folder)
│   │   ├── FolderSelect.tsx    # Folder picker (save into / move to)
│   │   ├── TopNav.tsx          # Page tabs + env selector + Save Current
│   │   ├── Sidebar.tsx         # Collection tree + import/export + theme
│   │   ├── CollectionTree.tsx  # Recursive folder/request tree
│   │   ├── Modal.tsx           # Portal dialog (delete confirm, save, etc.)
│   │   ├── EnvSelector.tsx     # Active environment dropdown
│   │   ├── EnvironmentsPage.tsx# Manage environments + variables
│   │   ├── LogsPage.tsx        # Response inspector (body + headers)
│   │   ├── RequestBar.tsx      # Protocol / method / URL / Send button
│   │   ├── Tabs.tsx            # Send mode | Headers | Body | Tests
│   │   ├── tabs/               # SendMode, Headers, Body (HTTP + tRPC), Graphql, Grpc, Tests
│   │   ├── TestsPage.tsx, TestCaseDetail.tsx  # Test run results
│   │   ├── CopyForAI.tsx       # Markdown-to-clipboard button
│   │   ├── LogPanel.tsx        # Sunrise progress bar + compact log
│   │   ├── LogEntries.tsx, LogHeader.tsx, StatsRow.tsx
│   ├── hooks/
│   │   ├── useScheduler.ts     # Tauri event listeners + invoke
│   │   ├── useCollections.ts   # Collection / request / env CRUD
│   │   └── useTheme.ts         # Morning/night toggle
│   ├── lib/
│   │   ├── vars.ts             # {{name}} variable resolution
│   │   ├── alerts.ts           # Down / back-up desktop notifications
│   │   ├── curl.ts             # Copy request as cURL / grpcurl
│   │   ├── requestFile.ts      # .ohy ⇄ editor ⇄ send spec
│   │   ├── testing/            # expect matchers, JSON paths, folder runner
│   │   ├── report/             # Markdown / JSON / JUnit for tests and logs
│   │   ├── folders.ts          # Tree helpers (list folders, unique names)
│   │   └── shortcuts.ts        # ⌘↵ send · ⌘S save · ⌘N new request
│   ├── theme/                  # Design tokens (morning / night) + brand CSS
│   └── store/
│       ├── appStore.ts         # Zustand global state
│       ├── testStore.ts        # Test run state
│       └── prefsStore.ts       # Small persisted prefs (alerts)
│
├── docs/OHY_FORMAT.md          # .ohy reference (protocols, tests), AI-friendly
├── examples/demo/              # Sample collection with tests
├── src-tauri/                  # Rust backend
│   ├── src/
│   │   ├── main.rs, lib.rs     # Tauri commands
│   │   ├── scheduler.rs        # Async HTTP loop (tokio + reqwest)
│   │   ├── collections.rs      # `.ohy` folder/file store
│   │   ├── config.rs           # Last-opened collection
│   │   ├── protocols.rs        # HTTP / GraphQL / tRPC / gRPC dispatch
│   │   ├── grpc.rs, grpc_schema.rs, grpc_codec.rs  # Dynamic gRPC (tonic + prost-reflect + protox)
│   │   ├── http_client.rs      # HTTP execution (+ response body)
│   │   ├── request_file.rs     # Lenient .ohy request parsing
│   │   └── types.rs            # Shared types
│   └── tauri.conf.json
│
└── package.json
```

---

## Troubleshooting

**`cargo: command not found` or `failed to run cargo metadata`**
```bash
source "$HOME/.cargo/env"
# Then add to your shell profile permanently:
echo '. "$HOME/.cargo/env"' >> ~/.zshrc   # zsh
echo '. "$HOME/.cargo/env"' >> ~/.bashrc  # bash
```

**Linux build fails: `webkit2gtk` / `glib` / `gdk` not found (missing dependencies)**
System libraries are missing. `npm install` and `cargo` do **not** provide these — install them from your distro. See the **Linux only** note under [Prerequisites](#prerequisites). On Arch:
```bash
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg
```

**Window doesn't appear after `npm run tauri dev`**
First-time Rust compilation takes 5–10 minutes. Wait for:
```
Running app...
```
to appear in the terminal — the window opens right after.

**macOS security warning on built app**
```bash
xattr -d com.apple.quarantine "src-tauri/target/release/bundle/macos/Ohayo.app"
```

**Collection not reopening**
The last-opened collection path is remembered in `<config-dir>/ohayo/config.json`
(e.g. `~/Library/Application Support/ohayo/config.json` on macOS). If the folder was
moved or deleted, just open it again from the sidebar.

---

## License

MIT
