const { canvasDate } = require('../study-utils');

// Read the event fields needed from a Canvas iCalendar feed.
function parseCanvasFeed(text) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const assignments = [];
  let event = null;
  function unescapeValue(value) {
    return value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
  }
  lines.forEach(function (line) {
    if (line === 'BEGIN:VEVENT') { event = {}; return; }
    if (line === 'END:VEVENT' && event) {
      const date = canvasDate(event.DTSTART);
      if (event.UID && event.SUMMARY && date) {
        assignments.push({
          canvasUid: event.UID,
          title: unescapeValue(event.SUMMARY),
          course: unescapeValue(event.CATEGORIES || 'Canvas'),
          ...date,
          status: 'Not started'
        });
      }
      event = null;
      return;
    }
    if (!event) return;
    const colon = line.indexOf(':');
    if (colon < 0) return;
    const key = line.slice(0, colon).split(';')[0].toUpperCase();
    if (['UID','SUMMARY','DTSTART','CATEGORIES'].includes(key)) event[key] = line.slice(colon + 1);
  });
  return assignments;
}
module.exports = { parseCanvasFeed };
