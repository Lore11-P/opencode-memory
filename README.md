# OpenCode Memory

Persistent Markdown memory for OpenCode, with an interactive GUI picker for OpenCode Desktop.

## Commands

- `/memory_add`: saves a supplied fact into the active project's memory. It infers the workspace and project scope; it does not ask for a scope picker.
- `/memory_recall`: opens a searchable scope picker, then asks what to find.
- `/memory_folder`: opens a scope picker and creates a project/topic folder.

Memory uses `~/.config/opencode/memory/` globally and `.opencode/memory/` within a project. Each scope has a `MEMORY.md` index and Markdown files beneath `projects/` or `topics/`.

## Install on Windows

Copy the plugin folder to `%USERPROFILE%\.config\opencode\plugins\opencode-memory`. The plugin is in `gui/` here; copy its contents so `plugin.toml` and `init.js` are directly inside `opencode-memory`:

```powershell
$target = "$HOME\.config\opencode\plugins\opencode-memory"
New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item .\gui\* $target -Recurse -Force
```

Restart OpenCode Desktop, enable **OpenCode Memory** under **Settings → Extensions → Plugins**, then type `/memory_add`, `/memory_recall`, or `/memory_folder` in a session. The first run may ask to enable the experimental GUI plugin.

## Install on macOS/Linux

```sh
mkdir -p ~/.config/opencode/plugins/opencode-memory
cp -R gui/* ~/.config/opencode/plugins/opencode-memory/
```

Restart OpenCode Desktop and enable the plugin in **Settings → Extensions → Plugins**.

## Notes

The GUI plugin API is experimental and targets OpenCode Desktop. The standard Markdown slash commands are also provided under `commands/` as a fallback for other clients.
