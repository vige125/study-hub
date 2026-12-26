# Study Hub

A local student workspace with a Notion-inspired sidebar, dashboard and pages. Built with HTML, CSS, JavaScript and a small Node.js server.

## Start on your Mac

You need Node.js 22 or newer. In Terminal, open the project folder and run

```sh
npm start
```

Open [http://localhost:8000](http://localhost:8000) in Safari. Press Control+C in Terminal to stop a server started this way.

### Mac desktop app

Double-click **Study Hub** on your Desktop to open its own window. The desktop app includes its local server and does not need Safari or Chrome.

The desktop window has its own saved workspace. To move existing browser data, open the browser version, choose **Data backup → Download JSON backup**, then restore that file in the desktop app. Your browser data stays in place.

To build or reinstall the app from source on a Mac

```sh
npm ci
npm run desktop:install
```

The installer keeps the previous Desktop app in `dist/` as a separate copy. Build output is in `dist/` and is excluded from Git. The app reads an optional `.env` from its local Study Hub application-data folder for Canvas configuration.

For development, use `npm run desktop:dev`. To build without installing, use `npm run desktop:build`. After building, `node scripts/smoke-desktop.mjs` runs a temporary-profile desktop smoke test.

## Features

- Dashboard with upcoming work and workspace totals
- Assignments with due dates, status, editing and deletion
- Reading list with page counts and progress
- Notes with editing, deletion and search
- Multiple checklists with checkable items
- Monthly calendar
- Responsive sidebar for phones and laptops

Data is saved in the browser's localStorage. Existing assignment and reading storage keys are preserved. Use the same browser and address to see your saved data. Clearing browser storage removes it.

## Local study AI

Study Hub optionally uses Ollama on this computer with [Qwen3 4B Instruct](https://ollama.com/library/qwen3:4b-instruct). The model download is about 2.5 GB. No paid API is required.

1. Install and open [Ollama for Mac](https://ollama.com/download).
2. In Terminal, run `ollama pull qwen3:4b-instruct`.
3. Start Study Hub with `npm start`.

In a note, choose **Summarize** or **Quiz me**. In Assignments, choose **Break into steps**. Generate a preview, review or edit it, then choose **Approve and apply**. Summaries and quizzes are appended to the note. Approved steps create a checklist. Discarding a preview leaves the workspace unchanged.

If Ollama is off, the rest of Study Hub remains available. AI requests use the local Ollama server and the fixed model above. Review suggestions for accuracy before approving them. Sources are limited to 12,000 characters per request.

## Markdown note pages

Open **Notes → New page** to write Markdown. The source is saved automatically and the preview updates as you type. Use **New subpage** to organize pages inside pages.

- Write headings with `#` or `##`, bullets with `- `, and tasks with `- [ ]` or `- [x]`.
- Type `/` at the start of a line or use **/ Add Markdown** to insert a snippet. Use the arrow keys and Enter to select one.
- Write tags such as `#lecture`. Use fenced code blocks with a language name for highlighting.
- Write inline math as `$x^2$` or a display equation between `$$` delimiters.
- Use **Import .md** on the Notes page to create a new page from a file. Use **Export .md** on a page to download its source.

Existing block pages require a backup before conversion. Download the JSON backup, confirm that you saved it, then choose **Convert notes**. Choosing **Later** leaves the old pages unchanged. Deleting a page moves its immediate subpages to its parent.

## Note graph

Open **Graph** in the sidebar or **Graph view** from a note. **Local** shows the selected note and its direct links and backlinks. **All notes** shows the workspace and lets you filter by title. Select a node or a note in the list, then choose **Open note** to edit it.

The graph is calculated from existing `[[links]]` and does not change saved notes. Missing or ambiguous links are excluded. To keep the view readable, it displays up to 80 matching notes at once. Use the focus picker or title filter to explore more.

## Class pages and templates

Open **Classes** to see classes found in assignments, readings and notes. Choose a class to see its related work or add an assignment, reading or note with the class already filled in.

Use **New class** to create an empty class page. Before the first class setup or note association, Study Hub asks you to download a JSON backup and confirm that you saved it. Existing assignments and readings are grouped by their class names. To include an older note, open **Page settings** and enter its class.

Choose **Lecture notes**, **Lab** or **Exam review** and select **New from template** on a class page or the Notes page. Each template creates a new editable Markdown note. Subpages inherit their parent note's class when created.

## Assignment views

Open **Assignments** and choose **Table**, **Board** or **Calendar**. All three views share the class, status and due-date filters. Sort by due date, class, status or title, and choose ascending or descending order. **Clear filters** resets the filters while keeping your sort choice.

On the board, change a card's status using its dropdown. In the calendar, use **Previous**, **Today** and **Next** to move between months. On phones, the calendar shows a list for the selected month. Selecting a calendar entry opens its editor.

The views use the same saved assignments, including Canvas imports. View and filter choices last for the current session.

## Linked notes

Write `[[Note title]]` in a Markdown page to link to another page. Use `[[Note title|Display name]]` for a different label. The preview opens existing notes, and selecting an unresolved link offers to create a page. The **Backlinks** section lists pages that link to the current page.

Titles are matched without regard to case. If multiple pages have the same title, use the quick switcher to choose one and give the pages distinct titles to make their links unambiguous. Renaming a uniquely titled page updates its links across notes when the new title is also unique. Links inside code are left alone.

Use **Switch note** or **Cmd+P / Ctrl+P** to find a note by title. Use the arrow keys and Enter to open it. **Cmd+K / Ctrl+K** still searches the entire workspace.

## Appearance and search

Use the moon or sun button in the top bar to switch themes. The sliders button opens the current page's icon and grayscale appearance settings. Notes also have their own icon and grayscale choices in the editor. Appearance preferences are saved on this device.

Press **Cmd+K** on Mac or **Ctrl+K** on Windows to search workspace pages, assignments, readings, notes and checklist items. Use the arrow keys and Enter to open a result. Escape closes the search.

## JSON backups

Open **Data backup → Download JSON backup** to save a copy of your workspace. To restore it, choose the JSON file on the same page and confirm. Restore replaces the current workspace, so export a fresh backup first if you want to keep it.

Backups include assignments, readings, notes, checklists, classes and deleted Canvas IDs. Calendar connection settings are excluded.

## Canvas import

1. Copy `.env.example` to `.env` in the project folder.
2. Enter your Canvas calendar feed URL after `CANVAS_FEED_URL=` in that local file.
3. Restart the server and choose **Integrations → Import Canvas assignments**.

The server reads the feed. Import matches events by their calendar UID, so repeating an import updates matching entries and preserves their status. Feed events with a title, ID and start date are imported. Dates use the date shown in the feed's start value. Recurring event expansion is not supported.

The feed URL stays in your local `.env` file, which Git ignores. Never put it in a commit.

## Google Calendar

Use **Google Calendar** on an assignment or reading to open a prefilled all-day event. Review it and save it in Google Calendar. Direct OAuth synchronization is not implemented.

## Tests

Run `npm test` to build the local Markdown renderer and run the automated tests. Run `npm ci` first to install the project dependencies.

## Project files

- `index.html` contains the workspace shell and editor.
- `styles.css` controls the layout and responsive styles.
- `app.js` renders pages and saves browser data.
- `server/server.js` serves the app and imports the configured feed.
- `server/ical.js` reads calendar events.
- `scripts/` contains Mac launcher and icon tools.
