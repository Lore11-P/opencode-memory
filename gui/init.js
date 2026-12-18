const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

module.exports = plugin.defineWindow((ctx) => {
  const Dialog = ctx.GetService("Dialog")
  const Composer = ctx.GetService("Composer")

  const options = [
    { title: "Project memory", description: "Memory for the active workspace", value: "project", group: "Scopes" },
    { title: "Topic folder", description: "A reusable global subject", value: "topic", group: "Scopes" },
    { title: "Profile", description: "Stable user preferences and facts", value: "profile", group: "Scopes" },
  ]

  async function chooseScope(title) {
    return Dialog.Select({ title, placeholder: "Search memory scopes", options })
  }

  async function route(action) {
    const scope = action === "memory_add"
      ? "project"
      : await chooseScope("Choose memory scope")
    if (!scope) return
    const task = {
      memory_add: `Use opencode-memory to save the fact I provide to the active project's memory. The selected scope is ${scope}. First identify the project folder from the current workspace and memory index. Ask me for the fact if I have not supplied one.`,
      memory_recall: `Use opencode-memory to search the selected ${scope} memory scope. Ask what I want to find, then read the index and only relevant files.`,
      memory_folder: `Use opencode-memory to create a folder inside the selected ${scope} scope. Ask for the folder name and purpose if missing, then add it to the memory index.`,
    }[action]
    Composer.SetSelection(task)
    Composer.RevealCaret()
  }

  for (const action of ["memory_add", "memory_recall", "memory_folder"]) {
    ctx.AddCommand({
      id: action,
      title: `OpenCode Memory: ${action.replace("memory_", "")}`,
      slash: { name: action },
      run: () => route(action),
    })
  }
})
