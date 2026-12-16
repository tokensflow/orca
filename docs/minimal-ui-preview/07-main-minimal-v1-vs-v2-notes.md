# Minimal UI v1 → v2

Captured from the e2e Electron build under Xvfb at 1440×900 (Linux titlebar, so the brand reads "Minimal" beside the
logo; macOS shows "Orca Minimal"). The bot shows "Failed" because the capture profile has no Claude Code install.

| #   | v1 problem                                                   | v2                                                                                                          |
| --- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| 1   | 52px rail with three buttons and 85% blank space             | Rail takes 0px; `[ Bot \| Projects ]` segmented control tops the sidebar; Settings sits in a sidebar footer |
| 2   | Re-clicking the active axis collapsed the sidebar            | Re-clicking is a no-op; collapse stays on the titlebar toggle and ⌘B                                        |
| 3   | Projects list beside a Bot chat                              | Each axis remembers its last workspace; switching axis opens it (or the first one)                          |
| 4   | Bot highlighted while Projects listed when bots were off     | Bot axis shows "Bots are turned off" with a button to Settings › Bots                                       |
| 5   | Second search button and a fold that blanked the sidebar     | Bots search button and the Bots fold are hidden; global Search covers bots                                  |
| 6   | "Orca" title and dead ← → arrows                             | "Orca Minimal" / "Minimal" brand; history arrows hidden                                                     |
| 7   | Message timeline ticks and three corner icons in chat        | Timeline ticks hidden; hand-off and chat settings dropped from the pane header (Split Right stays)          |
| 8   | Context ring always hidden                                   | Context ring appears once usage reaches 60%                                                                 |
| 9   | No sign of running ports or agents                           | Footer pills for open ports and working agents, shown only when non-zero                                    |
| 10  | "More settings" locked open; orphaned "Project Settings" pin | Drawer toggles freely; footer (Usage & accounts, Project Settings) folds with it and is counted in (N)      |
