# Running this with any coding agent

The skills are plain Markdown and zero-dependency Node scripts. They work in any agent that can read files, run shell commands and ask the user something. Where a skill names a capability, use whatever your agent offers.

| The skills say | What it means | If your agent has nothing for it |
|---|---|---|
| "clickable question" | Your structured question tool: `AskUserQuestion` in Claude Code, `ask_user` in Gemini CLI, `request_user_input` in Codex when it is available | Send a numbered list, recommended option first, and **stop and wait**. "1a 2c 3 you decide" is a fine answer |
| "use skill X" | Load that skill | Open `$SKILLS/X/SKILL.md` and follow it |
| "look at the image" | Your image viewer | Ask the user to open the file and describe it. Never call a picture checked if nobody looked at it |
| "search the session's tools" | Your list of connected MCP tools | Skip it. Only the optional paid provider needs it |
| "independent reviewer" | A subagent with fresh context | Read the built page again yourself, from the top, last |
| "in the background" | A background shell job | A second terminal, or run it in order |

## Rules that hold in every agent

- **The two approvals are real.** Never answer them for the user, also not in an automatic or non-interactive mode. Without a person to ask, stop at the gate and say what is waiting.
- **One batch of questions at a time**, at most 4 questions, then wait.
- **State is on disk.** Another agent, or a new session, continues with `runstate.mjs status` and `next`. A run can start in one agent and finish in another.
- **Finding `$SKILLS`:** it is the folder that contains this skill's folder. Typical places: `~/.claude/skills`, `~/.agents/skills`, `~/.gemini/skills`, `~/.codex/skills`, the same names inside a project, or `skills/` inside an installed plugin or extension. Work it out from the path this file was opened from.
- **Sandboxes:** the build needs the network for `npm install`, the first font download and the GitHub snapshot, and it needs to start a browser and a local server for QA. If the sandbox blocks one, ask for that permission. Do not skip the step and call it passed.
- **Long commands:** a build takes a minute or two and the browser tests several. Give them a long timeout.
