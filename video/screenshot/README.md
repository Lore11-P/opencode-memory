# Prove UI OpenCode Memory

Acquisite dal desktop OpenCode il 19/12/2026. Le immagini pubblicate sono ritagli reali del picker, senza il contenuto della conversazione sottostante. Gli screenshot completi restano locali e non vengono pubblicati perché includono conversazioni e percorsi personali non pertinenti.

- `memory-recall-picker.png`: `/memory_recall` selezionato nell’autocomplete; il picker mostra Project memory, Topic folder e Profile.
- `memory-folder-picker.png`: `/memory_folder` apre lo stesso picker.
- La schermata del prompt `/memory_add` non è inclusa nel repository pubblico perché mostra il percorso utente locale; il test è stato annullato senza salvare dati di prova.

Per non avere comandi duplicati, i comandi Markdown fallback sono stati spostati da `%USERPROFILE%\\.config\\opencode\\commands` a `%USERPROFILE%\\.config\\opencode\\plugins\\opencode-memory\\commands-fallback`. Ora l’autocomplete mostra una singola voce per comando; scegliendola, Recall e Folder aprono il picker.

## Verifica TUI/terminale

Provato con `opencode v2.6.4` in una sessione CLI reale il 19/12/2026. `/memory_recall` e `/memory_folder` compaiono nell'autocomplete e aprono il dialogo nativo `Choose memory scope` con Project memory, Topic folder e Profile. Selezionando un ambito, Recall apre il prompt per la ricerca e invia la richiesta alla sessione; la traccia ha mostrato l'attivazione della skill e una lettura/ricerca nella memoria. `/memory_add` apre direttamente il prompt per il fatto, senza mostrare il picker; il prompt è stato annullato senza salvare dati di prova. Il picker di Folder è stato annullato dopo la verifica.

La prova CLI è avvenuta in una PTY; qui non è stato possibile acquisire un'immagine della finestra Windows Terminal. Le immagini sopra sono screenshot Desktop reali e non vengono presentate come screenshot del terminale.

Verificato anche `/memory_capture`: è comparso nell'autocomplete TUI e ha aperto il picker `Choose memory folder`, con il progetto attivo e le azioni per creare cartelle progetto o argomento. La navigazione “Browse…” ha mostrato le unità reali `C:\`, `D:\`, `M:\`, `P:\`; entrando in `D:\` sono apparse cartelle effettive come `D:\Recovery`. La navigazione è stata annullata prima di scegliere una destinazione, quindi questa verifica non ha scritto memoria di prova. Ora nel picker Browse **Enter seleziona la cartella evidenziata** e **Freccia destra apre la cartella**; Browse passa il percorso assoluto selezionato come destinazione effettiva.
