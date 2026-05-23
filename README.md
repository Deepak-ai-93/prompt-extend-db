# AI Prompt Engineer Extension

A lightweight Chrome extension that helps users create structured prompts for AI models like ChatGPT, Claude, and Gemini.

## Features
* **Prompt Builder UI**: Clean interface to build prompts.
* **Role + Context + Task Formula**: Follows industry-standard prompting techniques.
* **One-click Injection**: Directly inserts prompts into major AI chat platforms.
* **Persistence**: Remembers your last input.
* **Templates**: Predefined templates for common tasks.

## Installation
1. Open `chrome://extensions/` in your browser.
2. Enable **Developer Mode** (top right toggle).
3. Click **Load Unpacked**.
4. Select the `extension` folder (where `manifest.json` is located).

## Note on Icons
Please add the following files to the `icons/` folder to ensure the extension looks great:
* `icon16.png`
* `icon48.png`
* `icon128.png`

## Prompt Formula Used
```text
ROLE: [Role]
CONTEXT: [Context]
TASK: [Task]
CONSTRAINTS: [Constraints]
OUTPUT FORMAT: [Output Format]
TONE: [Tone]
```
