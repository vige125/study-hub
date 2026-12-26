const test = require('node:test');
const assert = require('node:assert/strict');
const views = require('../assignment-views');
const work = [
  {title:'Lab 10',course:'CS',status:'In progress',dueDate:'2027-02-04'},
  {title:'Essay',course:'English',status:'Done',dueDate:'2027-01-15'},
  {title:'Lab 2',course:'cs',status:'Not started',dueDate:'2027-01-20'},
  {title:'Undated',course:'CS',status:'Not started',dueDate:''}
];
test('default order is due soonest with undated work last and original indices intact', function () {
  assert.deepEqual(views.rows(work).map(r => r.index),[1,2,0,3]);
  assert.deepEqual(views.rows(work,{sort:'dueDate',direction:'desc'}).map(r => r.index),[0,2,1,3]);
  assert.equal(work[0].title,'Lab 10');
});
test('filters combine class, status and inclusive date boundaries', function () {
  assert.deepEqual(views.classes(work),['CS','English']);
  assert.deepEqual(views.rows(work,{course:'cs',status:'Not started',from:'2027-01-20',to:'2027-01-20'}).map(r => r.index),[2]);
  assert.deepEqual(views.rows(work,{from:'2027-01-21',to:'2027-01-19'}),[]);
  assert.deepEqual(views.rows(work,{to:'2027-12-31'}).map(r => r.index),[1,2,0]);
});
test('sorts by status and title with stable original indices', function () {
  assert.deepEqual(views.rows(work,{sort:'status'}).map(r => r.index),[2,3,0,1]);
  assert.deepEqual(views.rows(work,{sort:'title'}).map(r => r.index),[1,2,0,3]);
});
test('calendar handles leap years and month boundaries', function () {
  assert.equal(views.shiftMonth('2027-12',1),'2028-01');
  assert.equal(views.shiftMonth('2027-01',-1),'2026-12');
  const cells = views.calendarCells('2028-02');
  assert.equal(cells.length % 7,0);
  assert.equal(cells.filter(Boolean).length,29);
  assert.equal(cells.filter(Boolean).at(-1),'2028-02-29');
});
