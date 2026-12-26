// Shared date and completion helpers for the browser and Canvas importer.
const StudyUtils = (function () {
  const zone = 'America/Indiana/Indianapolis';
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit'
  });
  const timeFormat = new Intl.DateTimeFormat('en-US', {
    timeZone:zone, hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
  function indianaDate(date) {
    const parts = {};
    dateParts.formatToParts(date).forEach(function (part) { parts[part.type] = part.value; });
    return parts.year + '-' + parts.month + '-' + parts.day;
  }
  function canvasDate(value) {
    const match = (value || '').match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
    if (!match) return null;
    const date = match[1] + '-' + match[2] + '-' + match[3];
    if (!match[7]) return {dueDate:date};
    const instant = new Date(date + 'T' + match[4] + ':' + match[5] + ':' + match[6] + 'Z');
    if (isNaN(instant.getTime())) return null;
    return {dueDate:indianaDate(instant), dueAt:instant.toISOString()};
  }
  function complete(type, entry) {
    return type === 'assignments' ? entry.status === 'Done' :
      type === 'reading' && Number(entry.pages) > 0 && Number(entry.read) >= Number(entry.pages);
  }
  function overdue(type, entry, now) {
    if (complete(type,entry) || !entry.dueDate) return false;
    if (entry.dueAt) {
      const time = new Date(entry.dueAt).getTime();
      if (!isNaN(time)) return time < now.getTime();
    }
    return entry.dueDate < indianaDate(now);
  }
  function dueTime(value) {
    if (!value) return '';
    const date = new Date(value);
    return isNaN(date.getTime()) ? '' : timeFormat.format(date);
  }
  function mergeCanvas(assignments, incoming, deleted) {
    let added = 0, updated = 0, skipped = 0;
    incoming.forEach(function (entry) {
      if (!entry.canvasUid || deleted.includes(entry.canvasUid)) { skipped++; return; }
      const existing = assignments.find(function (a) { return a.canvasUid === entry.canvasUid; });
      if (existing) {
        Object.assign(existing, {title:entry.title, course:entry.course, dueDate:entry.dueDate});
        if (entry.dueAt) existing.dueAt = entry.dueAt;
        else delete existing.dueAt;
        updated++;
      } else {
        assignments.push(entry);
        added++;
      }
    });
    return {added:added, updated:updated, skipped:skipped};
  }
  return {indianaDate, canvasDate, complete, overdue, dueTime, mergeCanvas};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = StudyUtils;
