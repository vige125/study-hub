const icons = {
  graph: '<circle cx="5" cy="12" r="2"/><circle cx="16" cy="5" r="2"/><circle cx="18" cy="18" r="2"/><path d="m7 11 7-5M7 13l9 4M16 7l2 9"/>',
  classes: '<path d="M3 6h7l2 2h9v12H3zM3 6V4h7l2 2h7v2"/>',
  dashboard: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  assignments: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
  reading: '<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13"/>',
  notes: '<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"/>',
  checklists: '<rect x="3" y="4" width="6" height="6" rx="1"/><path d="m4 7 2 2 3-4M12 7h9"/><rect x="3" y="14" width="6" height="6" rx="1"/><path d="M12 17h9"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
  integrations: '<path d="m9 3 2 2m3 3 3-3m-9 7 4 4m-6-6-2 2a5 5 0 0 0 7 7l2-2m-4-8 5-5 5 5-5 5"/>',
  backup: '<path d="M4 7h16v14H4zM3 3h18v4H3zM9 11h6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
  moon: '<path d="M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
};
function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (icons[name] || '') + '</svg>';
}
function escapeText(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function load(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data) ? data : [];
  } catch (error) { return []; }
}
const keys = {
  assignments: 'studyHubAssignments', reading: 'studyHubReadings',
  notes: 'studyHubNotes', checklists: 'studyHubChecklists',
  deletedCanvas: 'studyHubDeletedCanvasUids', classes:'studyHubClasses'
};
const data = {};
Object.keys(keys).forEach(function (type) { data[type] = load(keys[type]); });
function save(type) {
  try { localStorage.setItem(keys[type], JSON.stringify(data[type])); return true; }
  catch (error) { toast('Could not save to this browser. Check available storage.'); return false; }
}
let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.textContent = ''; }, 3500);
}
const appearanceKey = 'studyHubAppearance';
let appearanceSettings = {pages:{}};
try {
  const savedAppearance = JSON.parse(localStorage.getItem(appearanceKey) || 'null');
  if (savedAppearance && typeof savedAppearance === 'object') appearanceSettings = savedAppearance;
} catch (error) { /* Use the default appearance. */ }
function saveAppearance() {
  try { localStorage.setItem(appearanceKey,JSON.stringify(appearanceSettings)); }
  catch (error) { toast('Could not save appearance on this device.'); }
}
function pageAppearance(name) { return WorkspaceTools.appearance(appearanceSettings,name); }
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#171717' : '#ffffff';
  const control = document.getElementById('theme-button');
  control.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
  control.setAttribute('aria-label',theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
const preferredTheme = appearanceSettings.theme ||
  (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
setTheme(preferredTheme === 'dark' ? 'dark' : 'light');
document.getElementById('theme-button').addEventListener('click', function () {
  appearanceSettings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(appearanceSettings.theme);
  saveAppearance();
});
const pages = [
  ['dashboard','Dashboard'], ['classes','Classes'], ['assignments','Assignments'], ['reading','Reading list'],
  ['notes','Notes'], ['graph','Graph'], ['checklists','Checklists'], ['calendar','Calendar'], ['integrations','Integrations'], ['backup','Data backup']
];
const main = document.getElementById('main');
const editor = document.getElementById('editor');
const editorForm = document.getElementById('editor-form');
let page = 'dashboard';
let editing = null;
let search = '';
let activeNoteId = null;
let activeClass = null;
let noteSaveTimer;
let noteDirty = false;

let focusOnNavigation = null;
let month = new Date();
month.setDate(1);

function localDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function dateLabel(value) {
  if (!value) return 'No date';
  const d = new Date(value + 'T12:00:00');
  return isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'});
}
function sorted(type) {
  return data[type].map(function (entry, index) { return {entry:entry,index:index,type:type}; })
    .sort(function (a,b) { return (a.entry.dueDate || '9999').localeCompare(b.entry.dueDate || '9999'); });
}
function allDates() {
  return sorted('assignments').concat(sorted('reading')).sort(function (a,b) {
    return (a.entry.dueDate || '9999').localeCompare(b.entry.dueDate || '9999');
  });
}
function button(action, label, index, type, style) {
  return '<button type="button" class="' + (style || 'text-button') + '" data-action="' + action +
    '" data-index="' + (index == null ? '' : index) + '" data-type="' + (type || '') + '">' + label + '</button>';
}
function addButton(type, label) {
  return button('add', icon('plus') + ' ' + label, null, type, 'primary');
}
function empty(text) {
  return '<div class="empty-state"><span class="empty-icon" aria-hidden="true">' + icon('dashboard') +
    '</span><p>' + text + '</p></div>';
}
function head(title, subtitle, action) {
  return '<div class="page-head"><div><div class="page-heading"><span class="page-icon">' +
    icon(pageAppearance(page).icon) + '</span><h1>' + title + '</h1></div><p class="subtitle">' + subtitle +
    '</p></div>' + (action || '') + '</div>';
}
function statusPill(status) {
  const cls = status === 'Done' ? 'done' : status === 'In progress' ? 'progress' : '';
  return '<span class="pill ' + cls + '">' + escapeText(status || 'Not started') + '</span>';
}
function dateEntry(record, compact) {
  const e = record.entry, type = record.type, index = record.index;
  const status = type === 'assignments' ? statusPill(e.status) :
    '<span class="pill done">' + (StudyUtils.complete(type,e) ? 'Finished' : 'Reading') + '</span>';
  const overdue = StudyUtils.overdue(type,e,new Date()) ? '<span class="pill overdue">Overdue</span>' : '';
  const time = StudyUtils.dueTime(e.dueAt);
  let html = '<div class="entry"><div class="entry-head"><div><h3 class="entry-title">' + escapeText(e.title) +
    '</h3><p class="meta">' + escapeText(e.course) + ' · ' + dateLabel(e.dueDate) + (time ? ' · ' + escapeText(time) : '') + '</p></div><div class="entry-status">' + status + overdue + '</div></div>';
  if (!compact) {
    if (type === 'reading') {
      html += '<progress max="' + Number(e.pages) + '" value="' + Number(e.read) + '" aria-label="Reading progress"></progress>' +
        '<p class="meta">' + Number(e.read) + ' of ' + Number(e.pages) + ' pages read</p>';
    }
    html += '<div class="actions">' + button('edit','Edit',index,type) +
      button('google','Google Calendar',index,type) +
      (type === 'assignments' ? button('ai-steps','Break into steps',index,type) : '') +
      button('delete','Delete',index,type,'text-button danger') + '</div>';
  }
  return html + '</div>';
}
function dashboard() {
  const upcoming = allDates().filter(function (r) { return !StudyUtils.complete(r.type,r.entry); }).slice(0,5);
  const open = data.assignments.filter(function (a) { return a.status !== 'Done'; }).length;
  const pagesLeft = data.reading.reduce(function (n,r) { return n + Math.max(0, Number(r.pages)-Number(r.read)); },0);
  const tasks = data.checklists.reduce(function (n,l) {
    return n + (l.items || []).filter(function (i) { return !i.done; }).length;
  },0);
  return '<section class="hero"><div class="hero-copy"><p class="eyebrow">Student workspace</p><div class="page-heading"><span class="page-icon">' + icon(pageAppearance('dashboard').icon) + '</span><h1>Study Hub</h1></div>' +
    '<p class="subtitle">Your assignments, reading and ideas in one calm workspace.</p></div>' +
    '</section>' +
    '<section class="stats" aria-label="Workspace summary">' +
    [['assignments','Open assignments',open],['reading','Pages left',pagesLeft],['checklists','Open tasks',tasks]].map(function (s) {
      return '<div class="stat"><div class="stat-top">' + icon(s[0]) + s[1] + '</div><strong>' + s[2] + '</strong></div>';
    }).join('') + '</section>' +
    '<div class="dashboard-grid"><section class="panel"><div class="section-head"><h2>Upcoming work</h2>' +
    '<a class="text-button" href="#calendar">Calendar ' + icon('arrow') + '</a></div><div class="stack">' +
    (upcoming.length ? upcoming.map(function (r) { return dateEntry(r,true); }).join('') : empty('Add an assignment or reading to see it here.')) +
    '</div></section><section class="panel"><div class="section-head"><h2>Quick add</h2></div><div class="stack">' +
    [['assignments','Assignment'],['reading','Reading'],['notes','Note'],['checklists','Checklist']].map(function (x) {
      return button('add',icon('plus') + ' ' + x[1],null,x[0],'secondary');
    }).join('') + '</div></section></div>';
}
let assignmentView = 'table';
let assignmentFilters = {course:'',status:'',from:'',to:'',sort:'dueDate',direction:'asc'};
let assignmentMonth = StudyUtils.indianaDate(new Date()).slice(0,7);
function assignmentOptions(values, selected, emptyLabel) {
  return (emptyLabel == null ? '' : '<option value="">' + escapeText(emptyLabel) + '</option>') +
    values.map(function (option) {
      const value = Array.isArray(option) ? option[0] : option;
      const label = Array.isArray(option) ? option[1] : option;
      return '<option value="' + escapeText(value) + '"' + (value === selected ? ' selected' : '') + '>' + escapeText(label) + '</option>';
    }).join('');
}
function assignmentFilterControl(name, label, options) {
  return '<label class="field">' + label + '<select id="assignment-' + name + '" data-assignment-filter="' + name + '">' +
    assignmentOptions(options,assignmentFilters[name],name === 'course' ? 'All classes' : name === 'status' ? 'All statuses' : null) + '</select></label>';
}
function assignmentActions(index) {
  return '<div class="actions">' + button('edit','Edit',index,'assignments') +
    button('google','Google Calendar',index,'assignments') + button('ai-steps','Break into steps',index,'assignments') +
    button('delete','Delete',index,'assignments','text-button danger') + '</div>';
}
function assignmentTable(rows) {
  if (!rows.length) return empty('No assignments match these filters.');
  return '<div class="assignment-table-wrap"><table class="assignment-table"><thead><tr><th scope="col">Title</th>' +
    '<th scope="col">Class</th><th scope="col">Status</th><th scope="col">Due date</th><th scope="col">Actions</th></tr></thead><tbody>' +
    rows.map(function (r) {
      const a = r.entry, overdue = StudyUtils.overdue('assignments',a,new Date());
      return '<tr><th scope="row">' + escapeText(a.title) + '</th><td>' + escapeText(a.course) + '</td><td>' +
        statusPill(AssignmentViews.statusOf(a)) + '</td><td>' + escapeText(dateLabel(a.dueDate)) +
        (StudyUtils.dueTime(a.dueAt) ? '<p class="meta">' + escapeText(StudyUtils.dueTime(a.dueAt)) + '</p>' : '') +
        (overdue ? ' <span class="pill overdue">Overdue</span>' : '') + '</td><td>' + assignmentActions(r.index) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
}
function assignmentBoard(rows) {
  const known = AssignmentViews.statuses;
  const groups = known.slice();
  if (rows.some(function (r) { return !known.includes(AssignmentViews.statusOf(r.entry)); })) groups.push('Other');
  return '<div class="assignment-board">' + groups.map(function (status) {
    const items = rows.filter(function (r) {
      const value = AssignmentViews.statusOf(r.entry);
      return status === 'Other' ? !known.includes(value) : value === status;
    });
    return '<section class="board-column"><h2>' + escapeText(status) + ' <span class="board-count">' + items.length + '</span></h2>' +
      (items.length ? items.map(function (r) {
        const a = r.entry;
        return '<article class="entry board-card"><h3>' + escapeText(a.title) + '</h3><p class="meta">' +
          escapeText(a.course) + ' · ' + escapeText(dateLabel(a.dueDate)) + '</p>' +
          (StudyUtils.overdue('assignments',a,new Date()) ? '<span class="pill overdue">Overdue</span>' : '') +
          '<label class="field">Status<select data-board-status="' + r.index + '" aria-label="Status for ' + escapeText(a.title) + '">' +
          assignmentOptions(known.includes(AssignmentViews.statusOf(a)) ? known : [AssignmentViews.statusOf(a)].concat(known),
            AssignmentViews.statusOf(a),null) + '</select></label>' + assignmentActions(r.index) + '</article>';
      }).join('') : '<p class="meta">No assignments</p>') + '</section>';
  }).join('') + '</div>';
}
function assignmentCalendar(rows) {
  const parts = assignmentMonth.split('-').map(Number);
  const label = new Date(parts[0],parts[1]-1,1,12).toLocaleDateString(undefined,{month:'long',year:'numeric'});
  const cells = AssignmentViews.calendarCells(assignmentMonth);
  const today = StudyUtils.indianaDate(new Date());
  const eventButton = function (r) {
    const overdue = StudyUtils.overdue('assignments',r.entry,new Date());
    return button('edit',escapeText(r.entry.title) + (overdue ? ' · Overdue' : ''),r.index,'assignments',
      'calendar-event' + (overdue ? ' overdue-event' : ''));
  };
  const grid = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function (d) { return '<div class="day-name">' + d + '</div>'; }).join('') +
    cells.map(function (date) {
      if (!date) return '<div class="day"></div>';
      return '<div class="day' + (date === today ? ' today' : '') + '"><span class="day-number">' + Number(date.slice(-2)) + '</span>' +
        rows.filter(function (r) { return r.entry.dueDate === date; }).map(eventButton).join('') + '</div>';
    }).join('');
  const monthRows = rows.filter(function (r) { return (r.entry.dueDate || '').startsWith(assignmentMonth + '-'); });
  return '<div class="toolbar assignment-month"><h2>' + escapeText(label) + '</h2><div class="actions">' +
    button('assignment-prev','Previous',null,null,'secondary') + button('assignment-today','Today',null,null,'secondary') +
    button('assignment-next','Next',null,null,'secondary') + '</div></div><div class="calendar-grid assignment-calendar-grid">' + grid + '</div>' +
    '<div class="assignment-calendar-list">' + (monthRows.length ? monthRows.map(function (r) {
      return '<div class="entry"><p class="meta">' + escapeText(dateLabel(r.entry.dueDate)) + '</p>' + eventButton(r) + '</div>';
    }).join('') : empty('No assignments this month.')) + '</div>';
}
function assignmentPage() {
  const classes = AssignmentViews.classes(data.assignments);
  const statuses = Array.from(new Set(AssignmentViews.statuses.concat(data.assignments.map(AssignmentViews.statusOf))));
  if (assignmentFilters.course && !classes.some(function (c) { return AssignmentViews.key(c) === AssignmentViews.key(assignmentFilters.course); })) {
    assignmentFilters.course = '';
  }
  if (assignmentFilters.status && !statuses.includes(assignmentFilters.status)) assignmentFilters.status = '';
  const rows = AssignmentViews.rows(data.assignments,assignmentFilters);
  const controls = '<div class="assignment-controls"><div class="view-tabs" aria-label="Assignment view">' +
    [['table','Table'],['board','Board'],['calendar','Calendar']].map(function (v) {
      return '<button type="button" class="secondary' + (assignmentView === v[0] ? ' selected' : '') +
        '" data-assignment-view="' + v[0] + '" aria-pressed="' + (assignmentView === v[0]) + '">' + v[1] + '</button>';
    }).join('') + '</div><div class="assignment-filters">' +
    assignmentFilterControl('course','Class',classes) +
    assignmentFilterControl('status','Status',statuses) +
    '<label class="field">Due from<input type="date" id="assignment-from" data-assignment-filter="from" value="' + escapeText(assignmentFilters.from) + '"></label>' +
    '<label class="field">Due through<input type="date" id="assignment-to" data-assignment-filter="to" value="' + escapeText(assignmentFilters.to) + '"></label>' +
    assignmentFilterControl('sort','Sort by',[['dueDate','Due date'],['course','Class'],['status','Status'],['title','Title']]) +
    assignmentFilterControl('direction','Order',[['asc','Ascending'],['desc','Descending']]) +
    '<button class="text-button" type="button" data-action="assignment-clear">Clear filters</button></div></div>';
  const invalid = assignmentFilters.from && assignmentFilters.to && assignmentFilters.from > assignmentFilters.to;
  return head('Assignments','Organize assignments in a table, board or calendar.',addButton('assignments','Add assignment')) + controls +
    (invalid ? '<p class="error">The start date must be on or before the end date.</p>' : '') +
    '<p class="meta assignment-count">' + rows.length + ' of ' + data.assignments.length + ' assignments</p>' +
    (assignmentView === 'board' ? assignmentBoard(rows) : assignmentView === 'calendar' ? assignmentCalendar(rows) : assignmentTable(rows));
}
function datePage(type) {
  if (type === 'assignments') return assignmentPage();
  const rows = sorted(type);
  return head('Reading list','Track pages and reading deadlines.',addButton(type,'Add reading')) +
    '<div class="stack">' + (rows.length ? rows.map(function (r) { return dateEntry(r,false); }).join('') :
      empty('Your reading list is empty.')) + '</div>';
}
let graphMode = 'local';
let graphFocus = null;
let graphQuery = '';
function graphData() {
  const graph = NoteGraph.build(data.notes);
  if (!graph.nodes.some(function (n) { return n.id === graphFocus; })) graphFocus = graph.nodes[0]?.id || null;
  let visible = NoteGraph.neighborhood(graph,graphFocus,graphMode,graphQuery);
  if (graphMode === 'global' && visible.nodes.length && !visible.nodes.some(function (n) { return n.id === graphFocus; })) {
    graphFocus = visible.nodes[0].id;
    visible = NoteGraph.neighborhood(graph,graphFocus,graphMode,graphQuery);
  }
  return {graph,visible};
}
function graphBody() {
  const model = graphData(), graph = model.graph, visible = model.visible;
  if (!visible.nodes.length) return empty(graph.nodes.length ? 'No notes match your search.' : 'Create a note to start your graph.');
  const positions = NoteGraph.layout(visible.nodes,graphFocus,graphMode);
  const points = new Map(positions.map(function (p) { return [p.id,p]; }));
  const byId = new Map(graph.nodes.map(function (n) { return [n.id,n]; }));
  const lines = visible.edges.map(function (edge) {
    const a = points.get(edge.from), b = points.get(edge.to);
    return '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
  }).join('');
  const labels = visible.nodes.length <= (graphMode === 'local' ? 16 : 12);
  const nodes = visible.nodes.map(function (node) {
    const p = points.get(node.id), selected = node.id === graphFocus;
    const right = p.x > 400;
    const label = node.title.length > 23 ? node.title.slice(0,21) + '…' : node.title;
    return '<g class="graph-node' + (selected ? ' selected' : '') + '" tabindex="0" role="button" data-graph-select="' +
      escapeText(node.id) + '" aria-label="Select ' + escapeText(node.title) + '" aria-pressed="' + selected +
      '" transform="translate(' + p.x + ' ' + p.y + ')"><title>' + escapeText(node.title) + '</title>' +
      '<circle r="' + (selected ? 9 : 6) + '"/>' +
      (labels || selected ? '<text x="' + (right ? -13 : 13) + '" y="5" text-anchor="' + (right ? 'end' : 'start') +
        '">' + escapeText(label) + '</text>' : '') + '</g>';
  }).join('');
  const selected = byId.get(graphFocus);
  const connections = NoteGraph.connections(graph,graphFocus);
  const connected = function (ids) {
    return ids.length ? ids.map(function (id) {
      return '<button type="button" class="text-button" data-graph-select="' + escapeText(id) + '">' +
        escapeText(byId.get(id)?.title || 'Untitled') + '</button>';
    }).join('') : '<p class="meta">None</p>';
  };
  return '<div class="graph-layout"><div><svg class="note-graph" viewBox="0 0 800 520" role="group" aria-label="Note connections">' +
    '<g class="graph-edges">' + lines + '</g>' + nodes + '</svg>' +
    '<p class="meta">Showing ' + visible.nodes.length + ' of ' + visible.total + ' matching notes.' +
    (visible.total > visible.nodes.length ? ' Choose another focus note or use All notes to filter.' : '') + '</p></div>' +
    '<aside class="panel graph-details"><h2>' + escapeText(selected?.title || 'Selected note') + '</h2>' +
    (selected ? '<a class="secondary graph-open" href="' + noteRoute(selected.id) + '">Open note</a>' : '') +
    '<h3>Backlinks</h3>' + connected(connections.incoming) + '<h3>Links to</h3>' + connected(connections.outgoing) +
    '</aside></div><section class="graph-list"><h2>Visible notes</h2><div>' + visible.nodes.map(function (n) {
      return '<button type="button" class="secondary' + (n.id === graphFocus ? ' selected' : '') +
        '" data-graph-select="' + escapeText(n.id) + '">' + escapeText(n.title) + '</button>';
    }).join('') + '</div></section>';
}
function graphPage() {
  const model = graphData();
  const nodes = model.graph.nodes.slice().sort(function (a,b) { return a.title.localeCompare(b.title); });
  return head('Note graph','Explore connections between your Markdown notes.') +
    '<div class="graph-controls"><div class="view-tabs" aria-label="Graph view">' +
    ['local','global'].map(function (mode) {
      return '<button type="button" class="secondary' + (graphMode === mode ? ' selected' : '') +
        '" data-graph-mode="' + mode + '" aria-pressed="' + (graphMode === mode) + '">' +
        (mode === 'local' ? 'Local' : 'All notes') + '</button>';
    }).join('') + '</div><label class="field">Focus note<select id="graph-focus">' +
    nodes.map(function (n) { return '<option value="' + escapeText(n.id) + '"' + (n.id === graphFocus ? ' selected' : '') +
      '>' + escapeText(n.title) + '</option>'; }).join('') + '</select></label>' +
    (graphMode === 'global' ? '<label class="field">Filter titles<input id="graph-query" type="search" value="' + escapeText(graphQuery) + '"></label>' : '') +
    '</div><div id="graph-body">' + graphBody() + '</div>';
}
function refreshGraph() {
  const body = document.getElementById('graph-body');
  if (!body) return;
  body.innerHTML = graphBody();
  const picker = document.getElementById('graph-focus');
  if (picker && graphFocus) picker.value = graphFocus;
}
function selectGraphNode(id, fromSvg) {
  if (!data.notes.some(function (n) { return n.id === id; })) return;
  const note = data.notes.find(function (n) { return n.id === id; });
  if (graphMode === 'global' && graphQuery && !StudyClasses.key(note.title).includes(StudyClasses.key(graphQuery))) {
    graphQuery = '';
    const query = document.getElementById('graph-query');
    if (query) query.value = '';
  }
  graphFocus = id; refreshGraph();
  const selector = fromSvg ? '.graph-node[data-graph-select]' : '.graph-list [data-graph-select]';
  Array.from(document.querySelectorAll(selector)).find(function (el) { return el.dataset.graphSelect === id; })?.focus();
}
function classesPage() {
  if (!activeClass) {
    const names = StudyClasses.names(data);
    return head('Classes','Open a class to see its notes, assignments and reading.',addButton('classes','New class')) +
      (names.length ? '<div class="note-grid">' + names.map(function (name) {
        const group = StudyClasses.collect(data,name);
        return '<a class="note-card class-card" href="' + StudyClasses.route(name) + '"><h2>' + escapeText(name) +
          '</h2><p class="meta">' + group.notes.length + ' notes · ' + group.assignments.length +
          ' assignments · ' + group.reading.length + ' readings</p></a>';
      }).join('') + '</div>' : empty('Create a class or add a class name to an assignment or reading.'));
  }
  const group = StudyClasses.collect(data,activeClass);
  const dated = function (type) {
    return group[type].slice().sort(function (a,b) {
      return (a.entry.dueDate || '9999').localeCompare(b.entry.dueDate || '9999');
    });
  };
  const section = function (title, content, action) {
    return '<section class="panel"><div class="section-head"><h2>' + title + '</h2>' + action + '</div>' + content + '</section>';
  };
  const entries = function (type) {
    const rows = dated(type);
    return rows.length ? '<div class="stack">' + rows.map(function (r) {
      return dateEntry(r,false);
    }).join('') + '</div>' : empty('Nothing here yet.');
  };
  const notes = group.notes.length ? group.notes.map(function (r) {
    return '<a class="subpage-link" href="' + noteRoute(r.entry.id) + '">' + icon('notes') +
      escapeText(r.entry.title || 'Untitled') + '</a>';
  }).join('') : empty('Add a note or link an existing note through Page settings.');
  return '<a class="text-button" href="#classes">← All classes</a>' +
    head(escapeText(activeClass),'Your class workspace.') +
    '<div class="template-toolbar"><label class="field">Study template<select id="class-template">' +
    Object.entries(StudyClasses.templates).map(function (pair) {
      return '<option value="' + pair[0] + '">' + escapeText(pair[1].label) + '</option>';
    }).join('') + '</select></label><button type="button" class="secondary" data-action="template-note">New from template</button></div>' +
    '<div class="class-sections">' +
    section('Notes',notes,button('class-add','New note',null,'notes','secondary')) +
    section('Assignments',entries('assignments'),button('class-add','Add assignment',null,'assignments','secondary')) +
    section('Reading',entries('reading'),button('class-add','Add reading',null,'reading','secondary')) + '</div>';
}
function makeNoteId() {
  return window.crypto && crypto.randomUUID ? crypto.randomUUID() :
    'note-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
function initializeNotes() {
  // Legacy notes stay untouched until the student saves a backup and approves conversion.
  return StudyMarkdown.needsMigration(data.notes);
}
function noteRoute(id) { return '#notes/' + encodeURIComponent(id); }
function currentNote() { return data.notes.find(function (n) { return n.id === activeNoteId; }); }
function noteStyle(note) {
  return WorkspaceTools.appearance({pages:{notes:{icon:note.icon,cover:note.cover}}},'notes');
}
function noteCards() {
  const q = search.toLowerCase();
  const rows = data.notes.map(function (n,i) { return {note:n,index:i}; }).filter(function (r) {
    const root = !r.note.parentId || !data.notes.some(function (n) { return n.id === r.note.parentId; });
    return (q || root) && (r.note.title + ' ' + r.note.body).toLowerCase().includes(q);
  });
  return rows.length ? '<div class="note-grid">' + rows.map(function (r) {
    const style = noteStyle(r.note);
    return '<article class="note-card note-page" data-cover="' + style.cover + '"><div class="note-cover"></div>' +
      '<div class="note-title">' + icon(style.icon) + '<a href="' + noteRoute(r.note.id) + '"><h3 class="entry-title">' +
      escapeText(r.note.title || 'Untitled') + '</h3></a></div><p class="note-preview">' +
      escapeText(r.note.body).slice(0,350) + '</p><div class="actions"><a class="text-button" href="' +
      noteRoute(r.note.id) + '">Open page</a>' + button('edit','Page settings',r.index,'notes') +
      button('delete','Delete',r.index,'notes','text-button danger') + '</div></article>';
  }).join('') + '</div>' : empty(q ? 'No notes match your search.' : 'Create a page to start taking notes.');
}
function notesPage() {
  const note = currentNote();
  if (note) return noteDocument(note);
  return head('Notes','Capture ideas in pages and organize them into subpages.',addButton('notes','New page')) +
    '<div class="toolbar"><input class="search" id="note-search" type="search" placeholder="Search notes…" aria-label="Search notes" value="' +
    escapeText(search) + '"><div class="actions">' +
    '<button class="secondary" type="button" data-action="import-md">Import .md</button>' +
    (initializeNotes() ? '<button class="secondary" type="button" data-action="migrate-notes">Back up and convert</button>' : '') +
    '<a class="secondary" href="#graph">Graph view</a></div></div><div class="template-toolbar"><label class="field">Study template<select id="note-template">' +
    Object.entries(StudyClasses.templates).map(function (pair) {
      return '<option value="' + pair[0] + '">' + escapeText(pair[1].label) + '</option>';
    }).join('') + '</select></label><button class="secondary" type="button" data-action="template-note">New from template</button></div>' +
    '<div id="note-results">' + noteCards() + '</div>';
}
function blockLabel(type) {
  return {text:'Text',heading:'Heading',subheading:'Subheading',todo:'To-do',bullet:'Bulleted list'}[type];
}
function noteDocument(note) {
  if (note.markdownVersion !== 1) {
    return '<section class="panel"><h2>Convert this page to Markdown</h2><p class="subtitle">Save a backup before converting your existing notes.</p>' +
      '<div class="actions"><button class="primary" type="button" data-action="migrate-notes">Back up and convert</button></div></section>';
  }
  const style = noteStyle(note);
  const parents = NoteBlocks.ancestors(data.notes,note.id);
  const children = data.notes.filter(function (n) { return n.parentId === note.id; });
  const crumbs = '<a href="#notes">Notes</a>' + parents.map(function (n,i) {
    return ' <span aria-hidden="true">/</span> ' + (i === parents.length-1 ? '<strong>' + escapeText(n.title || 'Untitled') + '</strong>' :
      '<a href="' + noteRoute(n.id) + '">' + escapeText(n.title || 'Untitled') + '</a>');
  }).join('');
  return '<article class="document-page" data-cover="' + style.cover + '"><div class="document-cover"></div>' +
    '<div class="document-content"><div class="document-crumbs">' + crumbs + '</div>' +
    '<div class="document-title"><span class="page-icon">' + icon(style.icon) + '</span>' +
    '<input data-note-title class="note-title-input" aria-label="Page title" placeholder="Untitled" value="' + escapeText(note.title) + '"></div>' +
    '<div class="document-tools"><span id="note-save-status" role="status">Saved</span><div class="actions">' +
    button('note-settings','Page settings',data.notes.indexOf(note),'notes') +
    button('note-graph','Graph view',null,null,'secondary') +
    button('add-child','New subpage',null,null,'secondary') +
    button('ai-summary','Summarize',data.notes.indexOf(note),'notes') +
    button('ai-quiz','Quiz me',data.notes.indexOf(note),'notes') + button('delete','Delete page',data.notes.indexOf(note),'notes','text-button danger') + '</div></div>' +
    '<div class="markdown-toolbar"><button type="button" class="secondary" data-action="markdown-menu">/ Add Markdown</button>' +
    '<button type="button" class="secondary" data-action="export-md">Export .md</button></div>' +
    '<div id="markdown-menu" class="markdown-menu" hidden></div>' +
    '<div id="markdown-tags" class="markdown-tags"></div><div class="markdown-workspace"><label class="field">Markdown source' +
    '<textarea id="markdown-source" spellcheck="true" placeholder="Write your notes in Markdown…">\n' + escapeText(note.body) + '</textarea></label>' +
    '<section class="markdown-preview"><h3>Preview</h3><div id="markdown-rendered" class="markdown-content"></div></section></div>' +
    '<section class="subpages backlinks" id="backlinks"></section>' +
    (children.length ? '<section class="subpages"><h2>Subpages</h2>' + children.map(function (child) {
      return '<a class="subpage-link" href="' + noteRoute(child.id) + '">' + icon(noteStyle(child).icon) + escapeText(child.title || 'Untitled') + '</a>';
    }).join('') + '</section>' : '') + '</div></article>';
}
function markNoteDirty() {
  noteDirty = true;
  const status = document.getElementById('note-save-status');
  if (status) status.textContent = 'Saving…';
  clearTimeout(noteSaveTimer);
  noteSaveTimer = setTimeout(flushNoteSave,350);
}
function flushNoteSave() {
  clearTimeout(noteSaveTimer);
  if (!noteDirty) return;
  const saved = save('notes');
  noteDirty = !saved;
  const status = document.getElementById('note-save-status');
  if (status) status.textContent = saved ? 'Saved' : 'Could not save';
}
function focusBlock() {
  const source = document.getElementById('markdown-source');
  if (source) source.focus();
}
function updateMarkdownPreview() {
  const note = currentNote(), preview = document.getElementById('markdown-rendered');
  if (note && preview && window.StudyMarkdownRender) {
    preview.innerHTML = StudyMarkdownRender.render(note.body,function (title) {
      return WikiLinks.resolve(data.notes,title)?.id || null;
    });
    preview.querySelectorAll('.task-list-item-checkbox').forEach(function (checkbox,i) {
      if (checkbox.dataset.sourceLine === undefined) { checkbox.disabled = true; return; }
      checkbox.dataset.mdTask = checkbox.dataset.sourceLine;
      checkbox.setAttribute('aria-label','Toggle to-do ' + (i+1));
    });
    const tags = document.getElementById('markdown-tags');
    if (tags) tags.innerHTML = StudyMarkdown.tags(note.body).map(function (tag) {
      return '<span class="tag">' + escapeText(tag) + '</span>';
    }).join('');
    updateBacklinks();
  }
}
function updateBacklinks() {
  const section = document.getElementById('backlinks'), note = currentNote();
  if (!section || !note) return;
  const links = WikiLinks.backlinks(data.notes,note.id);
  section.innerHTML = '<h2>Backlinks</h2>' + (links.length ? links.map(function (other) {
    return '<a class="subpage-link" href="' + noteRoute(other.id) + '">' + icon('notes') +
      escapeText(other.title || 'Untitled') + '</a>';
  }).join('') : '<p class="meta">No notes link here yet.</p>');
}
function updateNoteTitleReferences(note, previous) {
  const next = note.title.trim();
  if (!previous || !next || WikiLinks.key(previous) === WikiLinks.key(next) || /[\[\]|\n\r]/.test(next)) return;
  const others = data.notes.filter(function (n) { return n.id !== note.id; });
  if (WikiLinks.matches(others,previous).length || WikiLinks.matches(others,next).length) return;
  data.notes.forEach(function (n) {
    n.body = WikiLinks.renameReferences(n.body,previous,next);
  });
  const source = document.getElementById('markdown-source');
  if (source && currentNote() === note && source.value !== note.body) source.value = note.body;
  markNoteDirty(); flushNoteSave();
}
function showMarkdownMenu() {
  const menu = document.getElementById('markdown-menu');
  if (!menu) return;
  menu.hidden = !menu.hidden;
  if (!menu.hidden) {
    menu.innerHTML = StudyMarkdown.snippets.map(function (snippet,i) {
      return '<button type="button" class="secondary" data-md-snippet="' + i + '">' + snippet.label + '</button>';
    }).join('');
    menu.querySelector('button').focus();
  }
}
function insertMarkdownSnippet(index) {
  const source = document.getElementById('markdown-source'), note = currentNote();
  const snippet = StudyMarkdown.snippets[index];
  if (!source || !note || !snippet) return;
  let start = source.selectionStart, end = source.selectionEnd;
  // A slash typed at the start of a line is replaced by the selected snippet.
  const before = source.value.slice(0,start);
  const match = before.match(/(?:^|\n)(\/[a-z ]*)$/i);
  if (match) start -= match[1].length;
  source.setRangeText(snippet.text,start,end,'end');
  note.body = source.value;
  markNoteDirty(); updateMarkdownPreview();
  document.getElementById('markdown-menu').hidden = true;
  source.focus();
}
function checklistPage() {
  return head('Checklists','Break work into smaller steps.',addButton('checklists','New checklist')) +
    '<div class="note-grid">' + (data.checklists.length ? data.checklists.map(function (list,i) {
      const items = list.items || [];
      return '<section class="note-card"><h3>' + escapeText(list.title) + '</h3><p class="meta">' +
        items.filter(function (t) { return t.done; }).length + ' of ' + items.length + ' complete</p>' +
        items.map(function (t,j) {
          return '<label class="check-row"><input type="checkbox" data-list="' + i + '" data-item="' + j + '"' +
            (t.done ? ' checked' : '') + '><span class="' + (t.done ? 'checked' : '') + '">' + escapeText(t.text) +
            '</span></label>' + button('remove-item','Remove',j,String(i));
        }).join('') +
        '<form class="inline-form" data-list-form="' + i + '"><input name="item" required maxlength="160" placeholder="New item" aria-label="New checklist item"><button class="secondary">Add</button></form>' +
        '<div class="actions">' + button('edit','Rename',i,'checklists') + button('delete','Delete',i,'checklists','text-button danger') + '</div></section>';
    }).join('') : empty('Create a checklist to get started.')) + '</div>';
}
function calendarPage() {
  const year = month.getFullYear(), m = month.getMonth();
  const start = new Date(year,m,1).getDay(), count = new Date(year,m+1,0).getDate();
  const dates = allDates();
  let cells = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function (d) { return '<div class="day-name">' + d + '</div>'; }).join('');
  for (let i=0; i<Math.ceil((start+count)/7)*7; i++) {
    const day = i-start+1;
    if (day < 1 || day > count) { cells += '<div class="day"></div>'; continue; }
    const key = localDate(new Date(year,m,day));
    const events = dates.filter(function (r) { return r.entry.dueDate === key; });
    cells += '<div class="day' + (key === localDate(new Date()) ? ' today' : '') + '"><span class="day-number">' + day + '</span>' +
      events.map(function (r) { return button('edit',escapeText(r.entry.title) + (StudyUtils.overdue(r.type,r.entry,new Date()) ? ' · Overdue' : ''),r.index,r.type,'calendar-event'); }).join('') + '</div>';
  }
  return head('Calendar','Assignments and reading deadlines by month.') +
    '<div class="toolbar"><h2>' + month.toLocaleDateString(undefined,{month:'long',year:'numeric'}) + '</h2><div class="actions">' +
    button('prev','Previous',null,null,'secondary') + button('today','Today',null,null,'secondary') +
    button('next','Next',null,null,'secondary') + '</div></div><div class="calendar-grid">' + cells + '</div>';
}
function integrationsPage() {
  return head('Integrations','Bring deadlines into your workspace and calendar.') +
    '<div class="stack"><section class="panel"><h2>Canvas calendar</h2><p class="subtitle">Import assignments from the Canvas feed configured on the local server. Reimporting updates matching events.</p><div class="actions">' +
    button('import-canvas','Import Canvas assignments',null,null,'primary') + '</div></section>' +
    '<section class="panel"><h2>Google Calendar</h2><p class="subtitle">Open Google Calendar from any assignment or reading to review and save its date. Direct OAuth syncing is not connected.</p>' +
    '<div class="actions"><a class="text-button" href="#assignments">Go to assignments ' + icon('arrow') + '</a></div></section></div>';
}
function backupPage() {
  return head('Data backup','Keep a copy of your workspace or restore an earlier one.') +
    '<div class="stack"><section class="panel"><h2>Export workspace</h2>' +
    '<p class="subtitle">Download assignments, readings, notes, checklists, classes and deleted Canvas IDs as a JSON file.</p>' +
    '<div class="actions">' + button('export-backup','Download JSON backup',null,null,'primary') + '</div></section>' +
    '<section class="panel"><h2>Restore workspace</h2><p class="subtitle">Choose a Study Hub JSON backup. Restoring replaces the current workspace after confirmation.</p>' +
    '<div class="actions"><label class="field">Backup file<input id="backup-file" type="file" accept=".json,application/json"></label></div>' +
    '<p class="meta">Calendar connection settings are not included.</p></section></div>';
}
function exportBackup() {
  flushNoteSave();
  const backup = StudyBackup.create(data,new Date());
  const blob = new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'study-hub-backup-' + StudyUtils.indianaDate(new Date()) + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () { URL.revokeObjectURL(url); },1000);
}
async function importBackup(file) {
  if (!file) return;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('Backup files must be under 10 MB.');
    const restored = StudyBackup.validate(JSON.parse(await file.text()));
    const message = 'Restore ' + StudyBackup.summary(restored) +
      '? This replaces your current workspace. Export a backup first if you want to keep it.';
    if (!window.confirm(message)) return;
    StudyBackup.restore(localStorage,keys,restored);
    StudyBackup.types.forEach(function (type) { data[type] = restored[type]; });
    initializeNotes();
    render();
    if (initializeNotes()) openMigration();
    toast('Workspace restored.');
  } catch (error) {
    toast(error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message);
  }
}
function render() {
  flushNoteSave();
  const requested = location.hash.slice(1) || 'dashboard';
  const parts = requested.split('/');
  page = pages.some(function (p) { return p[0] === parts[0]; }) ? parts[0] : 'dashboard';
  activeNoteId = null;
  activeClass = null;
  if (page === 'classes' && parts[1]) {
    try {
      const requestedClass = decodeURIComponent(parts[1]);
      activeClass = StudyClasses.names(data).find(function (name) { return StudyClasses.key(name) === StudyClasses.key(requestedClass); }) || null;
    } catch (error) { activeClass = null; }
  }
  if (page === 'notes' && parts[1]) {
    try { activeNoteId = decodeURIComponent(parts[1]); } catch (error) { activeNoteId = null; }
    if (!currentNote()) activeNoteId = null;
    else rememberNote(activeNoteId);
  }
  document.getElementById('navigation').innerHTML = pages.map(function (p) {
    return '<a href="#' + p[0] + '" class="nav-link' + (page === p[0] ? ' active' : '') + '"' +
      (page === p[0] ? ' aria-current="page"' : '') + '>' + icon(pageAppearance(p[0]).icon) + p[1] + '</a>';
  }).join('');
  document.getElementById('crumb').textContent = currentNote() ? currentNote().title || 'Untitled' :
    activeClass || pages.find(function (p) { return p[0] === page; })[1];
  const views = {dashboard:dashboard, graph:graphPage, classes:classesPage, assignments:function () { return datePage('assignments'); },
    reading:function () { return datePage('reading'); }, notes:notesPage, checklists:checklistPage,
    calendar:calendarPage, integrations:integrationsPage, backup:backupPage};
  main.dataset.cover = pageAppearance(page).cover;
  main.innerHTML = views[page]();
  updateMarkdownPreview();

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('menu-button').setAttribute('aria-expanded','false');
}

const fieldDefinitions = {
  assignments: [['title','Title','text'],['course','Class','text'],['dueDate','Due date','date'],['status','Status','select']],
  reading: [['title','Title','text'],['course','Class','text'],['pages','Total pages','number'],['read','Pages read','number'],['dueDate','Due date','date']],
  notes: [['title','Title','text'],['course','Class (optional)','optional'],['icon','Page icon','icon'],['cover','Grayscale cover','cover']],
  classes: [['title','Class name','text']],
  checklists: [['title','Checklist name','text']]
};
function openEditor(type, index, parentId, context) {
  context = context || {};
  if (type === 'classes' && !classStorageReady()) {
    requireClassSetup(function () { openEditor(type,index,parentId,context); }); return;
  }
  const parent = parentId && data.notes.find(function (n) { return n.id === parentId; });
  const template = StudyClasses.template(context.template);
  const defaults = {course:context.course || (parent && parent.course) || ''};
  if (template) defaults.title = template.label;
  const existing = index == null ? defaults : data[type][index];
  if (!existing || !fieldDefinitions[type]) return;
  editing = {type:type,index:index,parentId:parentId || null,template:template};
  const singular = {assignments:'assignment',reading:'reading',notes:'note',checklists:'checklist',classes:'class'}[type];
  document.getElementById('editor-title').textContent = (index == null ? 'New ' : 'Edit ') + singular;
  document.getElementById('editor-error').textContent = '';
  document.getElementById('editor-fields').innerHTML = fieldDefinitions[type].map(function (f) {
    const name = f[0], label = f[1], kind = f[2];
    const value = existing[name] == null ? (name === 'read' ? 0 : '') : existing[name];
    let control;
    if (kind === 'icon' || kind === 'cover') {
      const choices = kind === 'icon' ? WorkspaceTools.icons : WorkspaceTools.covers;
      const selected = value || (kind === 'icon' ? 'notes' : 'lavender');
      control = '<select name="' + name + '">' + choices.map(function (choice) {
        return '<option value="' + choice + '"' + (choice === selected ? ' selected' : '') + '>' +
          (kind === 'cover' ? WorkspaceTools.coverLabel(choice) : choice[0].toUpperCase() + choice.slice(1)) + '</option>';
      }).join('') + '</select>';
    } else if (kind === 'select') {
      control = '<select name="' + name + '">' + ['Not started','In progress','Done'].map(function (s) {
        return '<option' + (s === value ? ' selected' : '') + '>' + s + '</option>';
      }).join('') + '</select>';
    } else if (kind === 'textarea') {
      control = '<textarea name="' + name + '" placeholder="Write your note…">' + escapeText(value) + '</textarea>';
    } else {
      const limits = kind === 'number' ? ' min="' + (name === 'pages' ? '1' : '0') + '" step="1"' : kind === 'text' ? ' maxlength="120"' : '';
      control = '<input name="' + name + '" type="' + (kind === 'optional' ? 'text' : kind) + '" value="' + escapeText(value) + '"' +
        (kind === 'optional' ? '' : ' required') + (name === 'course' ? ' list="class-options" maxlength="120"' : '') + limits + '>';
    }
    return '<label class="field">' + label + control + '</label>';
  }).join('') + '<datalist id="class-options">' + StudyClasses.names(data).map(function (name) {
    return '<option value="' + escapeText(name) + '"></option>';
  }).join('') + '</datalist>';
  editor.showModal();
}
editorForm.addEventListener('submit', function (event) {
  event.preventDefault();
  if (!editing) return;
  const values = Object.fromEntries(new FormData(editorForm).entries());
  Object.keys(values).forEach(function (k) { if (typeof values[k] === 'string') values[k] = values[k].trim(); });
  if (!values.title || (['assignments','reading'].includes(editing.type) && !values.course)) {
    document.getElementById('editor-error').textContent = 'Enter a title and any required class.';
    return;
  }
  if (editing.type === 'classes' && StudyClasses.names(data).some(function (name) { return StudyClasses.key(name) === StudyClasses.key(values.title); })) {
    document.getElementById('editor-error').textContent = 'This class already exists.'; return;
  }
  if (editing.type === 'notes' && values.course && !classStorageReady()) {
    requireClassSetup(function () { editorForm.requestSubmit(); }); return;
  }
  if (editing.type === 'notes' && !values.course &&
      (editing.index == null || !data.notes[editing.index].course)) delete values.course;
  if (editing.type === 'reading') {
    values.pages = Number(values.pages);
    values.read = Number(values.read);
    if (values.read > values.pages) {
      document.getElementById('editor-error').textContent = 'Pages read cannot exceed total pages.';
      return;
    }
  }
  if (editing.index == null) {
    if (editing.type === 'notes') {
      values.id = makeNoteId(); values.parentId = editing.parentId;
      values.body = editing.template ? editing.template.body : ''; values.markdownVersion = 1;
    }
    if (editing.type === 'checklists') values.items = [];
    data[editing.type].push(values);
  } else {
    const entry = data[editing.type][editing.index];
    if (values.dueDate && values.dueDate !== entry.dueDate) delete entry.dueAt;
    const oldTitle = entry.title;
    Object.assign(entry,values);
    if (editing.type === 'notes') updateNoteTitleReferences(entry,oldTitle);
  }
  const saved = save(editing.type);
  const newNote = editing.type === 'notes' && editing.index == null ? data.notes[data.notes.length-1] : null;
  const newClass = editing.type === 'classes' && editing.index == null ? values.title : null;
  if (newClass && !saved) { data.classes.pop(); return; }
  editor.close();
  if (newClass) location.hash = StudyClasses.route(newClass);
  if (newNote) { focusOnNavigation = 0; location.hash = noteRoute(newNote.id); }
  render();
  if (saved) toast('Saved to your workspace.');
});
document.getElementById('close-editor').addEventListener('click', function () { editor.close(); });
document.getElementById('cancel-editor').addEventListener('click', function () { editor.close(); });
document.getElementById('menu-button').addEventListener('click', function () {
  const open = document.getElementById('sidebar').classList.toggle('open');
  this.setAttribute('aria-expanded',String(open));
});
function googleEvent(type,index) {
  const e = data[type][index];
  if (!e || !e.dueDate) return;
  const start = e.dueDate.replace(/-/g,'');
  const next = new Date(e.dueDate + 'T12:00:00');
  next.setDate(next.getDate()+1);
  const params = new URLSearchParams({
    action:'TEMPLATE', text:e.title, dates:start + '/' + localDate(next).replace(/-/g,''),
    details:(type === 'reading' ? 'Reading' : 'Assignment') + ' · ' + e.course
  });
  window.open('https://calendar.google.com/calendar/render?' + params.toString(),'_blank','noopener');
}
async function importCanvas(buttonElement) {
  buttonElement.disabled = true;
  try {
    const response = await fetch('/api/canvas/import',{method:'POST'});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Import failed.');
    const resultCounts = StudyUtils.mergeCanvas(data.assignments,result.assignments,data.deletedCanvas);
    if (save('assignments')) {
      toast(resultCounts.added + ' added, ' + resultCounts.updated + ' updated, ' + resultCounts.skipped + ' skipped.');
      render();
    }
  } catch (error) {
    toast(error.message === 'Failed to fetch' ? 'Start the Study Hub server to import Canvas.' : error.message);
  } finally {
    buttonElement.disabled = false;
  }
}
document.addEventListener('click', function (event) {
  const graphModeButton = event.target.closest('[data-graph-mode]');
  if (graphModeButton) {
    graphMode = graphModeButton.dataset.graphMode; graphQuery = ''; render();
    document.querySelector('[data-graph-mode="' + graphMode + '"]')?.focus(); return;
  }
  const graphNode = event.target.closest('[data-graph-select]');
  if (graphNode) { selectGraphNode(graphNode.dataset.graphSelect,graphNode.classList.contains('graph-node')); return; }
  const view = event.target.closest('[data-assignment-view]');
  if (view && ['table','board','calendar'].includes(view.dataset.assignmentView)) {
    assignmentView = view.dataset.assignmentView; render();
    document.querySelector('[data-assignment-view="' + assignmentView + '"]')?.focus(); return;
  }
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action, type = target.dataset.type;
  const index = target.dataset.index === '' ? null : Number(target.dataset.index);
  if (action === 'assignment-clear') {
    assignmentFilters.course = ''; assignmentFilters.status = ''; assignmentFilters.from = ''; assignmentFilters.to = ''; render();
  }
  if (action === 'assignment-prev' || action === 'assignment-next') {
    assignmentMonth = AssignmentViews.shiftMonth(assignmentMonth,action === 'assignment-next' ? 1 : -1); render();
  }
  if (action === 'assignment-today') { assignmentMonth = StudyUtils.indianaDate(new Date()).slice(0,7); render(); }
  if (action === 'note-graph' && currentNote()) {
    graphFocus = currentNote().id; graphMode = 'local'; graphQuery = '';
    flushNoteSave(); location.hash = '#graph'; return;
  }
  if (action === 'class-add' && activeClass) openEditor(type,null,null,{course:activeClass});
  if (action === 'template-note') {
    const select = document.getElementById('class-template') || document.getElementById('note-template');
    openEditor('notes',null,null,{course:activeClass || '',template:select && select.value});
  }
  if (action === 'add') openEditor(type,null);
  if (action === 'edit' || action === 'note-settings') openEditor(type,index);
  if (action === 'add-child' && currentNote()) openEditor('notes',null,currentNote().id);
  if (action === 'delete' && data[type] && data[type][index]) {
    const question = type === 'notes' ? 'Delete this page? Its subpages will move to its parent.' :
      'Delete this item? This cannot be undone.';
    if (!window.confirm(question)) return;
    const entry = data[type][index];
    if (type === 'assignments' && entry.canvasUid && !data.deletedCanvas.includes(entry.canvasUid)) {
      data.deletedCanvas.push(entry.canvasUid);
      if (!save('deletedCanvas')) { data.deletedCanvas.pop(); return; }
    }
    if (type === 'notes') {
      const deletedId = entry.id;
      NoteBlocks.removePage(data.notes,index);
      if (activeNoteId === deletedId) location.hash = '#notes';
    } else data[type].splice(index,1);
    save(type); render();
  }
  if (action === 'remove-item') {
    data.checklists[Number(type)].items.splice(index,1);
    save('checklists'); render();
  }
  if (action === 'google') googleEvent(type,index);
  if (action === 'prev' || action === 'next') {
    month = new Date(month.getFullYear(),month.getMonth() + (action === 'next' ? 1 : -1),1);
    render();
  }
  if (action === 'today') { month = new Date(); month.setDate(1); render(); }
  if (action === 'import-canvas') importCanvas(target);
  if (action === 'export-backup') exportBackup();
  if (action === 'migrate-notes') openMigration();
  if (action === 'import-md') document.getElementById('markdown-file').click();
  if (action === 'export-md') exportMarkdown();
  if (action === 'markdown-menu') showMarkdownMenu();
  if (action === 'ai-summary' || action === 'ai-quiz' || action === 'ai-steps') {
    openAI(action.slice(3),type,index);
  }
});
document.addEventListener('input', function (event) {
  if (event.target.id === 'graph-query') { graphQuery = event.target.value; refreshGraph(); }
  if (event.target.id === 'note-search') {
    search = event.target.value;
    document.getElementById('note-results').innerHTML = noteCards();
  }
});
document.addEventListener('change', function (event) {
  if (event.target.id === 'graph-focus') {
    graphFocus = event.target.value;
    const query = document.getElementById('graph-query');
    if (query && graphQuery) { graphQuery = ''; query.value = ''; }
    refreshGraph(); return;
  }
  if (event.target.matches('[data-assignment-filter]')) {
    const name = event.target.dataset.assignmentFilter;
    if (Object.hasOwn(assignmentFilters,name)) {
      assignmentFilters[name] = event.target.value; render(); document.getElementById('assignment-' + name)?.focus();
    }
    return;
  }
  if (event.target.matches('[data-board-status]')) {
    const index = Number(event.target.dataset.boardStatus), entry = data.assignments[index];
    if (!entry || !AssignmentViews.statuses.includes(event.target.value)) return;
    const previous = entry.status;
    entry.status = event.target.value;
    if (!save('assignments')) entry.status = previous;
    else toast('Assignment status updated.');
    render(); document.querySelector('[data-board-status="' + index + '"]')?.focus();
    return;
  }
  if (event.target.id === 'markdown-file') {
    const file = event.target.files[0]; event.target.value = ''; importMarkdown(file); return;
  }
  if (event.target.id === 'backup-file') {
    const file = event.target.files[0];
    event.target.value = '';
    importBackup(file);
    return;
  }
  if (event.target.matches('[data-list][data-item]')) {
    const list = data.checklists[Number(event.target.dataset.list)];
    list.items[Number(event.target.dataset.item)].done = event.target.checked;
    save('checklists');
    const focus = [event.target.dataset.list,event.target.dataset.item];
    render();
    const replacement = document.querySelector('[data-list="' + focus[0] + '"][data-item="' + focus[1] + '"]');
    if (replacement) replacement.focus();
  }
});
document.addEventListener('submit', function (event) {
  const f = event.target;
  if (!f.matches('[data-list-form]')) return;
  event.preventDefault();
  const text = f.elements.namedItem('item').value.trim();
  if (!text) return;
  data.checklists[Number(f.dataset.listForm)].items.push({text:text,done:false});
  save('checklists'); render();
});
let pendingFocus = null;
function finishNavigation() {
  render();
  if (focusOnNavigation != null) {
    focusBlock(focusOnNavigation); focusOnNavigation = null;
  } else if (pendingFocus) {
    const target = document.querySelector('[data-list="' + pendingFocus.index + '"][data-item="' + pendingFocus.itemIndex + '"]');
    if (target) target.focus();
    pendingFocus = null;
  } else if (!editor.open) main.focus({preventScroll:true});
}
window.addEventListener('hashchange', function () { search = ''; finishNavigation(); });

const searchDialog = document.getElementById('search-dialog');
const globalSearch = document.getElementById('global-search');
const searchResults = document.getElementById('search-results');
let searchMatches = [];
function updateSearch() {
  searchMatches = WorkspaceTools.searchWorkspace(globalSearch.value,pages,data);
  const query = StudyClasses.key(globalSearch.value);
  if (query) StudyClasses.names(data).filter(function (name) { return StudyClasses.key(name).includes(query); }).forEach(function (name) {
    searchMatches.push({title:name,kind:'Class',page:'classes',icon:'classes',className:name});
  });
  searchResults.innerHTML = searchMatches.length ? searchMatches.map(function (result,i) {
    return '<button type="button" class="search-result" data-search-index="' + i + '">' +
      icon(result.icon) + '<span><strong>' + escapeText(result.title) + '</strong><small>' +
      escapeText(result.kind) + '</small></span></button>';
  }).join('') : empty('No matches. Try a different word.');
}
function openSearch() {
  if (editor.open || document.getElementById('style-dialog').open || searchDialog.open) return;
  globalSearch.value = '';
  updateSearch();
  searchDialog.showModal();
  globalSearch.focus();
}
function selectSearchResult(index) {
  const result = searchMatches[index];
  if (!result) return;
  searchDialog.close();
  const samePage = page === result.page;
  if (result.itemIndex != null) pendingFocus = result;
  const destination = result.className ? StudyClasses.route(result.className) : result.page === 'notes' && result.index != null ?
    noteRoute(data.notes[result.index].id) : '#' + result.page;
  location.hash = destination;
  if (samePage && result.page !== 'notes') finishNavigation();
  else render();
  if (result.page !== 'notes' && result.index != null && result.itemIndex == null) openEditor(result.page,result.index);
}
document.querySelector('.skip-link').addEventListener('click',function (event) {
  event.preventDefault(); main.focus(); main.scrollIntoView();
});
document.getElementById('search-button').addEventListener('click',openSearch);
document.getElementById('close-search').addEventListener('click',function () { searchDialog.close(); });
globalSearch.addEventListener('input',updateSearch);
searchResults.addEventListener('click',function (event) {
  const result = event.target.closest('[data-search-index]');
  if (result) selectSearchResult(Number(result.dataset.searchIndex));
});
searchDialog.addEventListener('keydown',function (event) {
  const buttons = Array.from(searchResults.querySelectorAll('button'));
  const index = buttons.indexOf(document.activeElement);
  if (event.key === 'Enter' && document.activeElement === globalSearch) {
    event.preventDefault(); selectSearchResult(0);
  } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && buttons.length) {
    event.preventDefault();
    if (event.key === 'ArrowDown') buttons[Math.min(index + 1,buttons.length - 1)].focus();
    else if (index <= 0) globalSearch.focus();
    else buttons[index - 1].focus();
  }
});
document.addEventListener('keydown',function (event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault(); openSearch();
  }
  if (event.key === 'Escape' && document.getElementById('sidebar').classList.contains('open')) {
    document.getElementById('sidebar').classList.remove('open');
    const menu = document.getElementById('menu-button');
    menu.setAttribute('aria-expanded','false'); menu.focus();
  }
});
const styleDialog = document.getElementById('style-dialog');
const iconSelect = document.getElementById('page-icon');
const coverSelect = document.getElementById('page-cover');
function previewStyle() {
  const preview = document.getElementById('style-preview');
  preview.dataset.cover = coverSelect.value;
  preview.innerHTML = '<span class="page-icon">' + icon(iconSelect.value) + '</span><strong>' +
    escapeText(pages.find(function (p) { return p[0] === page; })[1]) + '</strong>';
}
function openStyle() {
  const current = pageAppearance(page);
  iconSelect.innerHTML = WorkspaceTools.icons.map(function (name) {
    return '<option value="' + name + '">' + name[0].toUpperCase() + name.slice(1) + '</option>';
  }).join('');
  coverSelect.innerHTML = WorkspaceTools.covers.map(function (name) {
    return '<option value="' + name + '">' + WorkspaceTools.coverLabel(name) + '</option>';
  }).join('');
  iconSelect.value = current.icon; coverSelect.value = current.cover;
  previewStyle(); styleDialog.showModal();
}
document.getElementById('style-button').addEventListener('click',openStyle);
document.getElementById('close-style').addEventListener('click',function () { styleDialog.close(); });
document.getElementById('cancel-style').addEventListener('click',function () { styleDialog.close(); });
iconSelect.addEventListener('change',previewStyle);
coverSelect.addEventListener('change',previewStyle);
document.getElementById('style-form').addEventListener('submit',function (event) {
  event.preventDefault();
  if (!appearanceSettings.pages || typeof appearanceSettings.pages !== 'object') appearanceSettings.pages = {};
  appearanceSettings.pages[page] = {icon:iconSelect.value,cover:coverSelect.value};
  saveAppearance(); styleDialog.close(); render(); toast('Page appearance saved.');
});
let titleEdit = null;
document.addEventListener('focusin',function (event) {
  if (event.target.matches('[data-note-title]') && currentNote()) {
    titleEdit = {note:currentNote(),previous:currentNote().title};
  }
});
document.addEventListener('focusout',function (event) {
  if (event.target.matches('[data-note-title]') && titleEdit) {
    updateNoteTitleReferences(titleEdit.note,titleEdit.previous);
    titleEdit = null;
    updateMarkdownPreview();
  }
});
document.addEventListener('input',function (event) {
  const el = event.target, note = currentNote();
  if (!note) return;
  if (el.matches('[data-note-title]')) {
    note.title = el.value; markNoteDirty();
  } else if (el.id === 'markdown-source') {
    note.body = el.value; markNoteDirty(); updateMarkdownPreview();
    if (/(?:^|\n)\/$/.test(el.value.slice(0,el.selectionStart))) {
      const menu = document.getElementById('markdown-menu');
      if (menu && menu.hidden) showMarkdownMenu();
      el.focus();
    }
  }
});
document.addEventListener('click',function (event) {
  const item = event.target.closest('[data-md-snippet]');
  if (item) insertMarkdownSnippet(Number(item.dataset.mdSnippet));
});
document.addEventListener('keydown',function (event) {
  if (event.target.matches('.graph-node') && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault(); selectGraphNode(event.target.dataset.graphSelect,true); return;
  }
  const menu = document.getElementById('markdown-menu');
  if (!menu || menu.hidden) return;
  if (event.key === 'Escape') {
    menu.hidden = true;
    document.getElementById('markdown-source')?.focus();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const choices = Array.from(menu.querySelectorAll('button'));
    const current = choices.indexOf(document.activeElement);
    if (!choices.length) return;
    event.preventDefault();
    const next = current < 0 ? 0 : (current + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
    choices[next].focus();
  }
});
window.addEventListener('beforeunload',flushNoteSave);
document.addEventListener('visibilitychange',function () {
  if (document.hidden) flushNoteSave();
});

document.addEventListener('change',function (event) {
  const checkbox = event.target.closest('[data-md-task]'), note = currentNote();
  if (!checkbox || !note) return;
  note.body = StudyMarkdown.toggleTask(note.body,Number(checkbox.dataset.mdTask),checkbox.checked);
  const source = document.getElementById('markdown-source');
  if (source) source.value = note.body;
  markNoteDirty();
});
// The quick switcher searches only note titles.
const switcher = document.getElementById('switcher-dialog');
const switcherQuery = document.getElementById('switcher-query');
const switcherResults = document.getElementById('switcher-results');
let recentNotes = [];
let switcherMatches = [];
let switcherIndex = 0;
function rememberNote(id) {
  recentNotes = [id].concat(recentNotes.filter(function (n) { return n !== id; })).slice(0,50);
}
function updateSwitcher() {
  const query = WikiLinks.key(switcherQuery.value);
  switcherMatches = data.notes.filter(function (n) { return WikiLinks.key(n.title).includes(query); })
    .sort(function (a,b) {
      const ai = recentNotes.indexOf(a.id), bi = recentNotes.indexOf(b.id);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? Infinity : ai) - (bi < 0 ? Infinity : bi);
      return (a.title || '').localeCompare(b.title || '');
    });
  switcherIndex = 0;
  paintSwitcher();
}
function paintSwitcher() {
  switcherResults.innerHTML = switcherMatches.length ? switcherMatches.map(function (note,i) {
    const path = NoteBlocks.ancestors(data.notes,note.id).slice(0,-1).map(function (n) { return n.title || 'Untitled'; }).join(' / ');
    return '<button type="button" class="search-result' + (i === switcherIndex ? ' selected' : '') +
      '" data-switch-index="' + i + '">' + icon('notes') + '<span><strong>' +
      escapeText(note.title || 'Untitled') + '</strong>' + (path ? '<small>' + escapeText(path) + '</small>' : '') + '</span></button>';
  }).join('') : empty('No matching notes.');
}
function openSwitcher(query) {
  if (document.querySelector('dialog[open]')) return;
  switcherQuery.value = query || ''; updateSwitcher();
  switcher.showModal(); switcherQuery.focus(); switcherQuery.select();
}
function selectSwitcher(index) {
  const note = switcherMatches[index];
  if (!note) return;
  flushNoteSave(); switcher.close(); location.hash = noteRoute(note.id);
}
document.getElementById('switcher-button').addEventListener('click',function () { openSwitcher(''); });
document.getElementById('close-switcher').addEventListener('click',function () { switcher.close(); });
switcherQuery.addEventListener('input',updateSwitcher);
switcherResults.addEventListener('click',function (event) {
  const button = event.target.closest('[data-switch-index]');
  if (button) selectSwitcher(Number(button.dataset.switchIndex));
});
switcher.addEventListener('keydown',function (event) {
  if (event.key === 'Enter' && document.activeElement === switcherQuery) {
    event.preventDefault(); selectSwitcher(switcherIndex);
  } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && switcherMatches.length) {
    event.preventDefault();
    switcherIndex = (switcherIndex + (event.key === 'ArrowDown' ? 1 : -1) + switcherMatches.length) % switcherMatches.length;
    paintSwitcher();
    switcherResults.children[switcherIndex]?.scrollIntoView({block:'nearest'});
  }
});
document.addEventListener('keydown',function (event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'p' && !document.querySelector('dialog[open]')) {
    event.preventDefault(); openSwitcher('');
  }
});
document.addEventListener('click',function (event) {
  const link = event.target.closest('[data-wiki-target]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const title = link.dataset.wikiTarget, matches = WikiLinks.matches(data.notes,title);
  flushNoteSave();
  if (matches.length === 1) { location.hash = noteRoute(matches[0].id); return; }
  if (matches.length > 1) { openSwitcher(title); toast('Multiple notes share this title. Choose a page.'); return; }
  if (!window.confirm('Create a note named “' + title + '”?')) return;
  const note = {id:makeNoteId(),parentId:null,title,body:'',markdownVersion:1};
  data.notes.push(note);
  if (!save('notes')) { data.notes.pop(); return; }
  location.hash = noteRoute(note.id);
});

// Class associations are opt-in after a workspace backup.
const classSetupDialog = document.getElementById('class-setup-dialog');
const classSetupConfirm = document.getElementById('class-setup-confirm');
const classSetupRun = document.getElementById('class-setup-run');
let classSetupAction = null;
let classBackupRequested = false;
function classStorageReady() { return localStorage.getItem(keys.classes) !== null; }
function requireClassSetup(action) {
  if (classStorageReady()) { action(); return; }
  classSetupAction = action; classBackupRequested = false;
  classSetupConfirm.checked = false; classSetupRun.disabled = true;
  document.getElementById('class-setup-error').textContent = '';
  classSetupDialog.showModal();
}
document.getElementById('class-setup-cancel').addEventListener('click',function () { classSetupDialog.close(); });
classSetupDialog.addEventListener('close',function () { classSetupAction = null; });
document.getElementById('class-setup-backup').addEventListener('click',function () {
  exportBackup(); classBackupRequested = true;
  classSetupRun.disabled = !classSetupConfirm.checked;
});
classSetupConfirm.addEventListener('change',function () {
  classSetupRun.disabled = !(classBackupRequested && classSetupConfirm.checked);
});
classSetupRun.addEventListener('click',function () {
  if (!classBackupRequested || !classSetupConfirm.checked) return;
  try {
    localStorage.setItem(keys.classes,JSON.stringify(data.classes));
    const action = classSetupAction;
    classSetupDialog.close();
    if (action) action();
  } catch (error) {
    document.getElementById('class-setup-error').textContent = 'Could not save class settings. Your existing data was not changed.';
  }
});

const migrationDialog = document.getElementById('migration-dialog');
const migrationConfirm = document.getElementById('migration-confirm');
const migrationRun = document.getElementById('migration-run');
let backupRequested = false;
function openMigration() {
  if (!initializeNotes() || migrationDialog.open) return;
  backupRequested = false; migrationConfirm.checked = false; migrationRun.disabled = true;
  document.getElementById('migration-error').textContent = '';
  migrationDialog.showModal();
}
document.getElementById('migration-later').addEventListener('click',function () { migrationDialog.close(); });
document.getElementById('migration-backup').addEventListener('click',function () {
  exportBackup(); backupRequested = true;
});
migrationConfirm.addEventListener('change',function () {
  migrationRun.disabled = !(backupRequested && migrationConfirm.checked);
});
migrationRun.addEventListener('click',function () {
  if (!backupRequested || !migrationConfirm.checked) return;
  const error = document.getElementById('migration-error');
  try {
    const converted = StudyMarkdown.migrate(data.notes,makeNoteId);
    // Store the converted copy before replacing the in-memory notes.
    localStorage.setItem(keys.notes,JSON.stringify(converted));
    data.notes = converted;
    migrationDialog.close(); location.hash = '#notes'; render();
    toast('Notes converted to Markdown.');
  } catch (failure) {
    error.textContent = 'Conversion could not be saved. Your original notes remain unchanged.';
  }
});
async function importMarkdown(file) {
  if (!file) return;
  try {
    if (!/\.md$/i.test(file.name)) throw new Error('Choose a .md file.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Markdown files must be under 5 MB.');
    const note = {id:makeNoteId(),parentId:null,title:StudyMarkdown.titleFromFilename(file.name),
      body:await file.text(),markdownVersion:1};
    data.notes.push(note);
    if (!save('notes')) { data.notes.pop(); return; }
    location.hash = noteRoute(note.id); render(); toast('Markdown page imported.');
  } catch (error) { toast(error.message); }
}
function exportMarkdown() {
  flushNoteSave();
  const note = currentNote();
  if (!note) return;
  const url = URL.createObjectURL(new Blob([note.body],{type:'text/markdown;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url; link.download = StudyMarkdown.filename(note.title);
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(function () { URL.revokeObjectURL(url); },1000);
}
// AI suggestions stay in the dialog until the student approves them.
const aiDialog = document.getElementById('ai-dialog');
const aiStatus = document.getElementById('ai-status');
const aiSetup = document.getElementById('ai-setup');
const aiGenerate = document.getElementById('generate-ai');
const aiPreview = document.getElementById('ai-preview');
const aiOutput = document.getElementById('ai-output');
let aiSession = null;
let aiRequest = null;
async function checkAI(session) {
  aiStatus.textContent = 'Checking Ollama…';
  aiGenerate.disabled = true;
  aiSetup.hidden = true;
  try {
    const response = await fetch('/api/ai/status');
    const status = await response.json();
    if (aiSession !== session) return;
    if (status.state === 'ready') {
      aiStatus.textContent = 'Ready · ' + status.model + ' on this device';
      aiGenerate.disabled = false;
    } else {
      aiStatus.textContent = status.state === 'missing-model' ? 'Ollama is running. Install the study model to continue.' :
        'Ollama is offline. Study Hub works normally without it.';
      aiSetup.hidden = false;
    }
  } catch (error) {
    if (aiSession !== session) return;
    aiStatus.textContent = 'Local server unavailable. Start Study Hub to use AI.';
    aiSetup.hidden = false;
  }
}
function openAI(kind,type,index) {
  const entry = data[type] && data[type][index];
  if (!entry) return;
  const source = type === 'notes' ? (entry.title + '\n' + entry.body) :
    [entry.title,entry.course,'Due: ' + entry.dueDate].join('\n');
  if (source.length > 12000) { toast('This source is too long for local AI. Use a shorter note.'); return; }
  if (type === 'notes' && !entry.body.trim()) { toast('Add some note text first.'); return; }
  aiSession = {kind:kind,type:type,entry:entry,source:source};
  document.getElementById('ai-title').textContent = {summary:'Summarize note',quiz:'Practice quiz',steps:'Break assignment into steps'}[kind];
  aiPreview.hidden = true; aiOutput.value = '';
  document.getElementById('quiz-practice').textContent = '';
  aiDialog.showModal(); checkAI(aiSession);
}
function closeAI() { aiDialog.close(); }
document.getElementById('close-ai').addEventListener('click',closeAI);
document.getElementById('discard-ai').addEventListener('click',closeAI);
aiDialog.addEventListener('close',function () {
  aiSession = null;
  if (aiRequest) aiRequest.abort();
  aiRequest = null;
});
document.getElementById('retry-ai').addEventListener('click',function () {
  if (aiSession) checkAI(aiSession);
});
function showQuiz(questions) {
  const area = document.getElementById('quiz-practice');
  area.textContent = '';
  if (!questions) return;
  questions.forEach(function (q,i) {
    const section = document.createElement('section');
    section.className = 'quiz-question';
    const title = document.createElement('p');
    title.textContent = (i+1) + '. ' + q.question;
    const answer = document.createElement('input');
    answer.placeholder = 'Your answer';
    answer.setAttribute('aria-label','Your answer to question ' + (i+1));
    const details = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = 'Reveal suggested answer';
    const text = document.createElement('p');
    text.textContent = q.answer;
    details.append(label,text); section.append(title,answer,details); area.appendChild(section);
  });
}
aiGenerate.addEventListener('click',async function () {
  const session = aiSession;
  if (!session) return;
  aiGenerate.disabled = true; aiPreview.hidden = true;
  aiStatus.textContent = 'Generating a local suggestion…';
  aiRequest = new AbortController();
  try {
    const response = await fetch('/api/ai/generate',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({kind:session.kind,source:session.source}),signal:aiRequest.signal
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Generation failed.');
    if (aiSession !== session) return;
    aiOutput.value = result.text;
    showQuiz(session.kind === 'quiz' ? result.questions : null);
    aiPreview.hidden = false;
    aiStatus.textContent = 'Preview ready. Nothing has been changed yet.';
  } catch (error) {
    if (aiSession === session) aiStatus.textContent = error.message || 'Local AI is unavailable.';
  } finally {
    if (aiSession === session) aiGenerate.disabled = false;
  }
});
document.getElementById('approve-ai').addEventListener('click',function () {
  const session = aiSession, text = aiOutput.value.trim();
  if (!session || !text) { aiStatus.textContent = 'Enter a suggestion before applying it.'; return; }
  if (session.kind === 'steps') {
    const items = text.split('\n').map(function (s) { return s.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim(); }).filter(Boolean);
    if (!items.length) return;
    data.checklists.push({title:'Steps: ' + session.entry.title,items:items.map(function (s) { return {text:s,done:false}; })});
    if (!save('checklists')) { data.checklists.pop(); return; }
  } else {
    const note = session.entry;
    note.body += '\n\n## ' + (session.kind === 'summary' ? 'AI summary' : 'Practice quiz') + '\n\n' + text;
    markNoteDirty(); flushNoteSave();
  }
  closeAI(); render(); toast(session.kind === 'steps' ? 'Checklist created.' : 'Suggestion added to note.');
});
const shortcut = document.getElementById('search-shortcut');
shortcut.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
initializeNotes();
render();
if (initializeNotes()) openMigration();
