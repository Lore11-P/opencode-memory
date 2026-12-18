# OpenCode Memory

Skill OpenCode per gestire una memoria persistente in file Markdown, attivata solo quando la richiami. Include i comandi slash `/memory_add`, `/memory_recall` e `/memory_folder`.

## Come funziona

La memoria vive nella cartella globale `~/.config/opencode/memory/` e contiene `MEMORY.md` come indice, più file tematici in Markdown. La skill si usa su richiesta: non richiede la lettura automatica della memoria a ogni sessione. Non salvare credenziali, segreti o dati personali sensibili.

- `/memory_add <fatto>` salva un fatto esplicito, dopo aver controllato l'indice e i duplicati.
- `/memory_recall <argomento>` cerca nell'indice e apre solo i file pertinenti.
- `/memory_folder <ambito>` crea un file tematico e lo collega all'indice.

## Installazione manuale su Windows

Apri PowerShell nella cartella del repository ed esegui:

```powershell
$base = "$HOME\.config\opencode"
New-Item -ItemType Directory -Force "$base\skills\opencode-memory", "$base\commands" | Out-Null
Copy-Item .\skills\opencode-memory\SKILL.md "$base\skills\opencode-memory\SKILL.md"
Copy-Item .\commands\*.md "$base\commands\"
```

Riavvia OpenCode se i comandi non compaiono subito. I file comando globali sono in `~/.config/opencode/commands/`.

## Installazione manuale su macOS/Linux

Dalla cartella del repository:

```sh
mkdir -p ~/.config/opencode/skills/opencode-memory ~/.config/opencode/commands
cp skills/opencode-memory/SKILL.md ~/.config/opencode/skills/opencode-memory/SKILL.md
cp commands/*.md ~/.config/opencode/commands/
```

## Struttura

- `skills/opencode-memory/SKILL.md`: istruzioni della skill.
- `commands/`: definizioni dei comandi slash globali.
