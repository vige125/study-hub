const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCanvasFeed } = require('../server/ical');

test('reads dates, course names and stable IDs from Canvas events', function () {
  const feed = [
    'BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:assignment-123',
    'SUMMARY:Chapter 2\\, problems', 'CATEGORIES:Intro to CS',
    'DTSTART;VALUE=DATE:20270115', 'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  assert.deepEqual(parseCanvasFeed(feed), [{
    canvasUid:'assignment-123', title:'Chapter 2, problems', course:'Intro to CS',
    dueDate:'2027-01-15', status:'Not started'
  }]);
});

test('unfolds long lines and skips events without an ID or date', function () {
  const feed = 'BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:one\nSUMMARY:Read the\n chapter\nDTSTART:20270201T120000Z\nEND:VEVENT\n' +
    'BEGIN:VEVENT\nSUMMARY:Incomplete\nEND:VEVENT\nEND:VCALENDAR';
  const results = parseCanvasFeed(feed);
  assert.equal(results.length,1);
  assert.equal(results[0].title,'Read thechapter');
  assert.equal(results[0].dueDate,'2027-02-01');
});
