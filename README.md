# Security Design Principles - Live Attack Simulator

CS 331 Computer Security, Final Project - Team 5
Patik Heffley, Fernando Luna Anaya, Alex Feldman

An interactive, browser-based simulator for the eight Saltzer and Schroeder security design principles. Each principle can be switched on or off. Connections in a small simulated company network turn from green (secure) to red (exposed) when a principle protecting them is disabled. Pressing Play sends the current configuration to RedWarden, an AI attacker that exploits only the exposed connections and reports what it did.

See the project report (PDF) for the full design, results, and analysis.

---

## Contents

| File / Folder | Purpose |
|---|---|
| `index.html` | Page layout: header and principle counter, the eight principle toggles, the Play button, and the RedWarden report panel |
| `styles.css` | Styling: CSS reset, 1:3 grid layout, toggle switches, header, Play button, and report panel |
| `script.js` | Target system model (8 components, 7 connections), principle-to-connection mapping, Konva diagram and flow animation, and the JSON request sent to the server on Play |
| `server.py` | Local HTTP server on 127.0.0.1:8000, CORS handling, the RedWarden prompt and Claude call (live mode), and pre-written reports (dummy mode) |
| `requirements.txt` | Python dependencies |
| `screenshots/` | Screenshots of the simulator and test runs |

---

## Requirements

- **Python 3** - https://www.python.org/downloads/ (tested with Python 3.15.1)
- **A modern web browser** (tested with Google Chrome on Windows)
- **An internet connection** - Konva.js and the Material Symbols icons load from CDNs
- **Optional:** an Anthropic API key, only needed for live AI mode

---

## Installation

1. Download or clone this repository and open a terminal in the project folder, for example:

   ```
   cd C:\Users\<you>\Documents\GitHub\CS331-FinalProj-Team5
   ```

2. Install the Python dependencies:

   ```
   pip install -r requirements.txt
   ```

---

## Configuration: dummy mode vs. live mode

The attacker runs in one of two modes, chosen automatically when the server starts.

| Mode | When | What you get |
|---|---|---|
| **Dummy mode** | No API key is set | A pre-written report listing each exposed connection. No API key or cost. |
| **Live mode** | `ANTHROPIC_API_KEY` is set | Claude (Sonnet 5.5) writes an attack story that explains which missing principle allowed each step. Uses paid API calls. |

**Dummy mode needs no configuration.** Skip to Running.

**For live mode**, set the `ANTHROPIC_API_KEY` environment variable **in the same terminal window** you will start the server from. The commands differ by shell:

**Windows PowerShell** (prompt starts with `PS`):
```powershell
$env:ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

**Windows Command Prompt:**
```cmd
set ANTHROPIC_API_KEY=sk-ant-your-key-here
```
(No quotes in Command Prompt.)

**macOS / Linux:**
```bash
export ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

These commands set the key for the current window only, so it is never saved to disk. API keys can be created in the Claude Console at https://platform.claude.com/.

> **Never put an API key in any project file or commit it to the repository.** The server reads the key only from the environment, and no key is included in this submission.

---

## Running

1. Start the server from the project folder:

   ```
   python server.py
   ```

   The first line printed tells you which mode is active:
   - `DUMMY MODE: no API key found, using pre-written reports`
   - `Claude mode: using your API key`

2. Open `index.html` in your browser (double-click it, or drag it into a browser window).

3. Leave the terminal open while using the simulator. Press `Ctrl+C` in the terminal to stop the server.

---

## Using the simulator

1. **Toggle principles** in the left column. The header shows how many are active (for example, `Principles Active: 7/8`).
2. **Watch the diagram.** Each connection turns red when any principle guarding it is off, and stays green while all of its principles are on. Component boxes can be dragged.
3. **Press the orange Play button** (bottom right). The report panel shows "Hacking in progress..." and then RedWarden's report. Click the panel to close it.

The server terminal logs every request it receives, showing each connection's state (1 = secure, 0 = vulnerable) and the list of disabled principles.

---

## Reproducing the results

The report's functional tests (Section 7.1) can be repeated in dummy mode. For each row, start with all eight principles on, turn off the listed principles, press Play, and compare the connections logged as `0` in the server terminal with the expected exposed connections.

| # | Principles off | Expected exposed connections |
|---|---|---|
| 1 | None | None (all seven sent as 1) |
| 2 | Least Privilege | Landing to File Server, Landing to User Accounts, User Accounts to Payroll DB, Landing to Admin Portal |
| 3 | Open Design | Landing to Admin Portal |
| 4 | Separation of Privilege | User Accounts to Payroll DB, Landing to Admin Portal |
| 5 | Fail-Safe Defaults | Log In to Landing, File Server to Shared Temp |
| 6 | Least Common Mechanism | File Server to Shared Temp |
| 7 | Economy of Mechanism | Landing to File Server, Landing to User Accounts |
| 8 | Least Astonishment | Sign Up to Log In, Log In to Landing |
| 9 | Complete Mediation | Sign Up to Log In, Log In to Landing, Landing to User Accounts |
| 10 | Separation of Privilege, Least Astonishment | Sign Up to Log In, Log In to Landing, User Accounts to Payroll DB, Landing to Admin Portal |
| 11 | All except Least Privilege and Open Design | All seven |

The live-mode results (report Section 7.2) used the configurations from tests 4 and 10. Live reports vary from run to run.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Server says `DUMMY MODE` after you set a key | The key was set in a different terminal window, the variable name is misspelled, or the wrong shell syntax was used (in PowerShell, `set` does not create an environment variable; use `$env:` instead). Set it again in the same window, then restart the server. |
| Pressing Play does nothing or the panel never updates | Make sure `python server.py` is still running in a terminal. |
| Server fails to start because port 8000 is in use | Close the other program using port 8000, or any other running copy of `server.py`. |
| Diagram or icons do not appear | Check your internet connection; Konva.js and the icons load from CDNs. |

---

## Known issues

- **Live reports can be cut off mid-sentence.** The exact cause was not confirmed; the 1,000-token output limit in `server.py` is the most likely suspect. Dummy mode is not affected.
- **With more than one principle off, live mode can blame the wrong principle for a step**, because the prompt does not tell Claude which principles guard which connection.
- **The canvas does not resize** when the browser window changes size. Reload the page after resizing.

---

## Security notes

- The API key stays on the server and never appears in front-end code.
- The server listens only on `127.0.0.1`, so other machines cannot reach it.
- The page sends the server only the connection states and the names of the disabled principles.
