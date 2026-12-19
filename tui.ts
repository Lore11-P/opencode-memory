import { Plugin } from "@opencode/plugin/tui"
import { readdir, stat } from "node:fs/promises"
import { homedir } from "node:os"
import { basename, dirname, join, parse, resolve, sep } from "node:path"

const scopes = [
  {
    title: "Project memory",
    description: "Memory for the active workspace",
    value: "project",
    category: "Scopes",
  },
  {
    title: "Topic folder",
    description: "A reusable global subject",
    value: "topic",
    category: "Scopes",
  },
  {
    title: "Profile",
    description: "Stable user preferences and facts",
    value: "profile",
    category: "Scopes",
  },
]

export default Plugin.define({
  id: "opencode-memory",
  setup(context) {
    context.keymap.layer(() => ({
      mode: "global",
      commands: [
        {
          id: "opencode-memory.add",
          title: "OpenCode Memory: add",
          group: "OpenCode Memory",
          slash: { name: "memory_add" },
          run: async (input) => run("add", input),
        },
        {
          id: "opencode-memory.recall",
          title: "OpenCode Memory: recall",
          group: "OpenCode Memory",
          slash: { name: "memory_recall" },
          run: async (input) => run("recall", input),
        },
        {
          id: "opencode-memory.folder",
          title: "OpenCode Memory: folder",
          group: "OpenCode Memory",
          slash: { name: "memory_folder" },
          run: async (input) => run("folder", input),
        },
        {
          id: "opencode-memory.capture",
          title: "OpenCode Memory: capture conversation",
          group: "OpenCode Memory",
          slash: { name: "memory_capture" },
          run: async () => run("capture"),
        },
      ],
    }))

    async function run(action: "add" | "recall" | "folder" | "capture", input?: string) {
      const location = context.location ?? context.data.location.default()
      let scope: string | undefined
      let destination: { folder: string; workspace?: string } | undefined

      if (action === "add") scope = "project"
      else if (action === "capture") {
        destination = await chooseDestination(location.directory)
        if (!destination) return
      } else {
        scope = await context.ui.dialog.select({
            title: "Choose memory scope",
            options: scopes,
          })
      }

      if (action !== "capture" && !scope) return

      const labels = {
        project: `active project (${location.directory})`,
        topic: "global topic folder",
        profile: "global profile",
      }
      const operation = {
        add: "Save the supplied fact",
        recall: "Search for the requested information",
        folder: "Create a named folder in the selected memory scope and add it to the index",
        capture: "Extract and save the main durable facts from this conversation",
      }[action]
      const requested = action === "capture"
        ? undefined
        : input?.trim() || await context.ui.dialog.prompt({
            title: action === "add" ? "Fact to remember" : action === "recall" ? "What should I find?" : "Folder name and purpose",
            placeholder: action === "add" ? "Write one fact to save" : action === "recall" ? "Search memory" : "Name — purpose",
          })

      if (action !== "capture" && !requested?.trim()) return

      const route = context.ui.router.current() as { type?: string; sessionID?: string }
      if (route.type !== "session" || !route.sessionID) {
        context.ui.toast.show({ title: "OpenCode Memory", message: "Run this command inside an active session.", variant: "error" })
        return
      }

      const text = action === "capture"
        ? `Review the conversation history in this session. Extract only its main durable facts that the user explicitly stated, and save those facts in the selected memory folder: ${destination.folder}.${destination.workspace ? ` This folder is associated with the workspace directory ${destination.workspace}.` : ""} Use the opencode-memory skill, update the folder index and global index, avoid duplicates, and skip transient details, assumptions, and secrets. Do not ask the user to repeat facts. If there are no suitable facts, do not create empty files and report that.`
        : `${operation} in ${labels[scope as keyof typeof labels] ?? scope}. Use the opencode-memory skill. User input: ${requested}`
      const sessionClient = context.client.session as unknown as {
        prompt: (request: { sessionID: string; text: string }) => Promise<{ error?: unknown }>
      }
      const result = await sessionClient.prompt({ sessionID: route.sessionID, text })

      if (result.error) {
        context.ui.toast.show({ title: "OpenCode Memory", message: "Could not send the memory request to this session.", variant: "error" })
      }
    }

    async function chooseDestination(projectDirectory: string) {
      const root = join(homedir(), ".config", "opencode", "memory")
      const projectSlug = slug(projectDirectory.split(/[\\/]/).filter(Boolean).pop() || "project")
      const options: Array<{ title: string; value: string; description?: string; category?: string }> = []
      const seen = new Set<string>()
      const targets = new Map<string, { folder: string; workspace?: string }>()

      function add(relative: string, category: string, description = `Save conversation facts in ${relative}`) {
        const value = relative.replaceAll(sep, "/")
        if (seen.has(value)) return
        seen.add(value)
        targets.set(value, { folder: value })
        options.push({ title: value, value, description, category })
      }

      addProject("Active project", projectDirectory, `projects/${projectSlug}`, "Active project")
      try {
        await context.data.project.sync()
      } catch {
        // Keep the active project and memory folders available offline.
      }
      const projects = (context.data.project.list() ?? []) as Array<{ id?: string; name?: string; worktree?: string }>
      const currentPath = normalizePath(projectDirectory)
      for (const project of projects) {
        if (!project.worktree || normalizePath(project.worktree) === currentPath) continue
        const label = project.name || basename(project.worktree)
        const folder = `projects/${slug(label)}-${pathToken(project.worktree)}`
        addProject(label, project.worktree, folder, "OpenCode projects")
      }
      for (const area of ["projects", "topics", "conversations", "progetti", "temi"]) {
        await collectFolders(join(root, area), area, 0, add)
      }
      options.push(
        { title: "Create a folder in this project…", value: "new-project", category: "New folder" },
        { title: "Create a global topic folder…", value: "new-topic", category: "New folder" },
        { title: "Browse another folder on this computer…", value: "browse", category: "Choose another folder" },
      )

      const selected = await context.ui.dialog.select({ title: "Choose memory folder or project", options })
      if (!selected) return
      if (selected === "browse") {
        const workspace = await browseDirectory()
        if (!workspace) return
        return { folder: workspace, workspace }
      }
      if (selected === "new-project" || selected === "new-topic") {
        const name = await context.ui.dialog.prompt({ title: "New folder name", placeholder: "e.g. conversation notes" })
        if (!name?.trim()) return
        const parent = selected === "new-topic" ? "topics" : `projects/${projectSlug}`
        return { folder: `${parent}/${slug(name)}`, workspace: selected === "new-project" ? projectDirectory : undefined }
      }
      return targets.get(selected) ?? { folder: selected }

      function addProject(label: string, workspace: string, folder: string, category: string) {
        const key = JSON.stringify({ folder, workspace })
        options.push({
          title: `${label} — ${workspace}`,
          value: key,
          description: `Memory folder ${folder}; workspace ${workspace}`,
          category,
        })
        targets.set(key, { folder, workspace })
      }
    }

    async function browseDirectory() {
      const roots: string[] = []
      if (process.platform === "win32") {
        for (let code = 65; code <= 90; code++) {
          const drive = `${String.fromCharCode(code)}:${sep}`
          try {
            if ((await stat(drive)).isDirectory()) roots.push(drive)
          } catch {
            // Ignore drive letters that are not mounted.
          }
        }
      } else {
        roots.push(parse(homedir()).root || "/")
      }

      let current = roots[0]
      if (!current) return
      const driveChoice = await selectBrowseEntry("Choose a drive", roots.map((root) => ({ title: root, value: root, category: "Drives" })))
      if (!driveChoice) return
      if (driveChoice.action === "select") return driveChoice.path
      current = driveChoice.path

      while (true) {
        let entries
        try {
          entries = await readdir(current, { withFileTypes: true })
        } catch {
          context.ui.toast.show({ title: "OpenCode Memory", message: `Cannot read ${current}`, variant: "error" })
          return
        }
        const options: Array<{ title: string; value: string; description?: string; category?: string }> = [
          { title: "Use this folder", value: "__use", description: current, category: "Destination" },
        ]
        const parent = dirname(current)
        if (parent !== current) options.push({ title: "..", value: "__parent", description: parent, category: "Navigate" })
        for (const entry of entries) {
          if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
          if (current === parse(current).root && ["$RECYCLE.BIN", "System Volume Information"].includes(entry.name)) continue
          const child = join(current, entry.name)
          try {
            if (!(await stat(child)).isDirectory()) continue
          } catch {
            continue
          }
          options.push({ title: entry.name, value: child, description: child, category: "Folders" })
        }
        const selected = await selectBrowseEntry(`Browse folders — ${current}`, options)
        if (!selected) return
        if (selected.action === "select") {
          if (selected.path === "__use") return current
          if (selected.path === "__parent") return parent
          return selected.path
        }
        current = selected.path === "__parent" ? parent : selected.path
      }
    }

    async function selectBrowseEntry(
      title: string,
      options: Array<{ title: string; value: string; description?: string; category?: string }>,
    ): Promise<{ action: "select" | "open"; path: string } | undefined> {
      let opened: string | undefined
      const selected = await context.ui.dialog.select({
        title,
        options,
        actions: [
          {
            bind: "right",
            title: "Open folder",
            onTrigger: (value: string) => {
              if (!value || value === "__use") return
              opened = value
              context.ui.dialog.clear()
            },
          },
        ],
      } as any)
      if (opened) return { action: "open", path: opened }
      if (selected) return { action: "select", path: selected }
      return undefined
    }

    async function collectFolders(
      directory: string,
      relative: string,
      depth: number,
      add: (relative: string, category: string) => void,
    ) {
      if (depth > 3) return
      let entries
      try {
        entries = await readdir(directory, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const child = `${relative}/${entry.name}`
        add(child, relative.startsWith("projects/") || relative === "projects" || relative.startsWith("progetti/") ? "Projects" : "Topics")
        await collectFolders(join(directory, entry.name), child, depth + 1, add)
      }
    }

    function normalizePath(value: string) {
      return resolve(value).toLowerCase()
    }

    function pathToken(value: string) {
      let hash = 2166136261
      for (const char of value.toLowerCase()) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
      return (hash >>> 0).toString(36)
    }

    function slug(value: string) {
      return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "memory"
    }
  },
})
