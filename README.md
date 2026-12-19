# OpenCode Memory

Persistent Markdown memory for OpenCode, with native pickers in OpenCode Desktop and the terminal UI.

## Commands

- `/memory_add`: saves a supplied fact into the active project's memory. It infers the workspace and project scope; it does not ask for a scope picker.
- `/memory_recall`: opens a searchable scope picker, then asks what to find.
- `/memory_folder`: opens a scope picker and creates a project/topic folder.
- `/memory_capture`: opens a folder picker, then saves the conversation's main durable facts in the selected folder.

In the terminal, `/memory_recall` and `/memory_folder` open OpenCode's searchable TUI picker. `/memory_capture` lists saved memory folders and registered OpenCode projects, and can browse drives and folders anywhere on the computer. In Browse, **Enter selects the highlighted folder** and **Right Arrow opens it** to show its subfolders. Saved scopes and project entries target folders under the global memory root; choosing “Browse…” uses that exact directory as the destination. It also offers new project/topic folders. `/memory_add` uses the active project automatically. The terminal asks for the fact, search, or folder name when needed and submits the request to the active session using the `opencode-memory` skill.

Memory lives under `~/.config/opencode/memory/`; projects and topics are separate subfolders there, each with a `MEMORY.md` index and Markdown files.

## Install on Windows

Copy the GUI files to `%USERPROFILE%\.config\opencode\plugins\opencode-memory`, and copy `tui.ts` alongside them:

```powershell
$target = "$HOME\.config\opencode\plugins\opencode-memory"
New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item .\gui\* $target -Recurse -Force
Copy-Item .\tui.ts $target -Force
$skill = "$HOME\.config\opencode\skills\opencode-memory"
New-Item -ItemType Directory -Force $skill | Out-Null
Copy-Item .\skills\opencode-memory\SKILL.md "$skill\SKILL.md" -Force
```

Restart OpenCode. Enable **OpenCode Memory** under **Settings → Extensions → Plugins** for Desktop. In the terminal, the plugin is discovered from the global `plugins/opencode-memory/tui.ts`; then type `/memory_add`, `/memory_recall`, `/memory_folder`, or `/memory_capture` in a session. The first Desktop run may ask to enable the experimental GUI plugin.

### Prompt to install with OpenCode (Windows)

Paste this prompt into an OpenCode session and allow it to use the terminal:

```text
Install the public OpenCode Memory plugin and skill from https://github.com/Lore11-P/opencode-memory on this Windows computer.

Use PowerShell to clone the repository into a fresh temporary directory. Install the plugin globally by copying gui/* and tui.ts into %USERPROFILE%\.config\opencode\plugins\opencode-memory\, and copy skills/opencode-memory/SKILL.md into %USERPROFILE%\.config\opencode\skills\opencode-memory\SKILL.md. Create missing target directories. Do not copy commands/*.md into the active global commands directory, because the plugin already registers those slash commands and duplicates would appear. Do not modify or delete anything in %USERPROFILE%\.config\opencode\memory\.

After copying, verify that init.js parses and that tui.ts, gui/plugin.toml, and SKILL.md are present in their target locations. Tell me to restart OpenCode, then report the installed paths and the commands: /memory_add, /memory_recall, /memory_folder, /memory_capture. Do not save test facts to memory.
```

In OpenCode Desktop, use the plugin-provided slash commands. Do not also copy `commands/*.md` into the active global `commands/` directory: that creates duplicate slash entries, and choosing the Markdown fallback does not open the GUI picker. The Markdown files are only a fallback for clients that cannot load the GUI plugin.

## Install on macOS/Linux

```sh
mkdir -p ~/.config/opencode/plugins/opencode-memory
cp -R gui/* ~/.config/opencode/plugins/opencode-memory/
cp tui.ts ~/.config/opencode/plugins/opencode-memory/
mkdir -p ~/.config/opencode/skills/opencode-memory
cp skills/opencode-memory/SKILL.md ~/.config/opencode/skills/opencode-memory/SKILL.md
```

Restart OpenCode. Enable the plugin in **Settings → Extensions → Plugins** in Desktop. The CLI loads the TUI part from the same global plugin directory.

## Notes

The GUI plugin API is experimental and targets OpenCode Desktop. The standard Markdown slash commands are also provided under `commands/` as a fallback for clients that cannot load plugins. Keep the GUI/TUI plugin and Markdown fallback from using the same slash names in one OpenCode config.
