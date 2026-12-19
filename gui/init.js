const plugin = require("@opencode/plugin")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")

module.exports = plugin.defineWindow((ctx) => {
  const Dialog = ctx.GetService("Dialog")
  const Composer = ctx.GetService("Composer")

  const options = [
    { label: "Project memory", description: "Memory for the active workspace", value: "project", group: "Scopes" },
    { label: "Topic folder", description: "A reusable global subject", value: "topic", group: "Scopes" },
    { label: "Profile", description: "Stable user preferences and facts", value: "profile", group: "Scopes" },
  ]

  async function chooseScope(title) {
    return Dialog.SelectAsync({ title, placeholder: "Search memory scopes", options })
  }

  async function chooseDestination(projectDirectory) {
    const root = path.join(os.homedir(), ".config", "opencode", "memory")
    const projectSlug = slug(projectDirectory.split(/[\\/]/).filter(Boolean).pop() || "project")
    const destinations = []
    const seen = new Set()

    function add(relative, group) {
      const value = relative.replace(/\\/g, "/")
      if (seen.has(value)) return
      seen.add(value)
      destinations.push({ label: value, description: `Save conversation facts in ${value}`, value: JSON.stringify({ folder: value }), group })
    }

    function collect(directory, relative, depth) {
      if (depth > 3) return
      let entries
      try {
        entries = fs.readdirSync(directory, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const child = `${relative}/${entry.name}`
        add(child, relative.startsWith("projects/") || relative === "projects" || relative.startsWith("progetti/") ? "Projects" : "Topics")
        collect(path.join(directory, entry.name), child, depth + 1)
      }
    }

    add(`projects/${projectSlug}`, "Active project")
    for (const area of ["projects", "topics", "conversations", "progetti", "temi"]) {
      collect(path.join(root, area), area, 0)
    }
    destinations.push(
      { label: "Create a folder in this project…", description: "Choose a name for a new project folder", value: "new-project", group: "New folder" },
      { label: "Create a global topic folder…", description: "Choose a name for a new global folder", value: "new-topic", group: "New folder" },
      { label: "Browse another folder on this computer…", description: "Navigate to a project folder anywhere on this computer", value: "browse", group: "Choose another folder" },
    )

    const selected = await Dialog.SelectAsync({ title: "Choose memory folder or project", placeholder: "Search folders", options: destinations })
    if (!selected) return
    if (selected === "browse") {
      const workspace = await browseDirectory()
      if (!workspace) return
      // A browsed directory is the exact destination; named memory scopes remain under memory/.
      return { folder: workspace, workspace }
    }
    if (selected === "new-project" || selected === "new-topic") return selected
    try {
      return JSON.parse(selected)
    } catch {
      return { folder: selected }
    }
  }

  async function browseDirectory() {
    const roots = []
    if (process.platform === "win32") {
      for (let code = 65; code <= 90; code++) {
        const drive = `${String.fromCharCode(code)}:${path.sep}`
        try {
          if (fs.statSync(drive).isDirectory()) roots.push(drive)
        } catch {
          // Ignore drive letters that are not mounted.
        }
      }
    } else {
      roots.push(path.parse(os.homedir()).root || "/")
    }

    let current = await Dialog.SelectAsync({
      title: "Choose a drive",
      placeholder: "Search drives",
      options: roots.map((root) => ({ label: root, value: root, group: "Drives" })),
    })
    if (!current) return

    while (true) {
      let entries
      try {
        entries = fs.readdirSync(current, { withFileTypes: true })
      } catch {
        return
      }
      const options = [
        { label: "Use this folder", value: "__use", description: current, group: "Destination" },
      ]
      const parent = path.dirname(current)
      if (parent !== current) options.push({ label: "..", value: "__parent", description: parent, group: "Navigate" })
      for (const entry of entries) {
        if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
        if (current === path.parse(current).root && ["$RECYCLE.BIN", "System Volume Information"].includes(entry.name)) continue
        const child = path.join(current, entry.name)
        try {
          if (!fs.statSync(child).isDirectory()) continue
        } catch {
          continue
        }
        options.push({ label: entry.name, value: child, description: child, group: "Folders" })
      }
      const selected = await Dialog.SelectAsync({ title: `Browse folders — ${current}`, placeholder: "Search folders", options })
      if (!selected) return
      if (selected === "__use") return current
      current = selected === "__parent" ? parent : selected
    }
  }

  function slug(value) {
    return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "memory"
  }

  function pathToken(value) {
    let hash = 2166136261
    for (const char of value.toLowerCase()) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
    return (hash >>> 0).toString(36)
  }

  async function route(action) {
    const projectDirectory = Composer.Directory()
    const scope = action === "memory_add" || action === "memory_capture"
      ? "project"
      : await chooseScope("Choose memory scope")
    if (!scope) return

    let destination
    if (action === "memory_capture") {
      destination = await chooseDestination(projectDirectory)
      if (!destination) return
      if (destination === "new-project" || destination === "new-topic") {
        const name = await Dialog.PromptAsync({ title: "New folder name", placeholder: "e.g. conversation notes" })
        if (!name?.trim()) return
        const parent = destination === "new-topic" ? "topics" : `projects/${slug(projectDirectory.split(/[\\/]/).filter(Boolean).pop() || "project")}`
        destination = { folder: `${parent}/${slug(name)}`, workspace: destination === "new-project" ? projectDirectory : undefined }
      }
    }

    const task = {
      memory_add: `Use opencode-memory to save the fact I provide to the active project's memory. The selected scope is ${scope}. The active workspace is ${projectDirectory}. Ask me for the fact if I have not supplied one.`,
      memory_recall: `Use opencode-memory to search the selected ${scope} memory scope. Ask what I want to find, then read the index and only relevant files.`,
      memory_folder: `Use opencode-memory to create a folder inside the selected ${scope} scope. Ask for the folder name and purpose if missing, then add it to the memory index.`,
      memory_capture: `Use the opencode-memory skill to review this conversation and save its main durable facts explicitly stated by the user to the selected memory folder: ${destination.folder}.${destination.workspace ? ` This folder is associated with the workspace directory ${destination.workspace}.` : ""} Update the folder index and global index, avoid duplicates, and skip transient details, assumptions, and secrets. Do not ask the user to repeat facts. If there are no suitable facts, do not create empty files and report that.`,
    }[action]

    Composer.InsertText(task)
    Composer.Focus()
    Composer.RevealCaret()
  }

  for (const action of ["memory_add", "memory_recall", "memory_folder", "memory_capture"]) {
    ctx.AddCommand({
      id: action,
      title: `OpenCode Memory: ${action.replace("memory_", "")}`,
      slash: { name: action },
      run: () => route(action),
    })
  }
})
