const test = require('node:test');
const assert = require('node:assert/strict');
const utils = require('../study-utils');

test('converts UTC Canvas times across the Indiana date boundary', function () {
  assert.deepEqual(utils.canvasDate('20270116T020000Z'), {
    dueDate:'2027-01-15', dueAt:'2027-01-16T02:00:00.000Z'
  });
  assert.equal(utils.indianaDate(new Date('2027-07-16T04:30:00Z')), '2027-07-16');
  assert.equal(utils.indianaDate(new Date('2027-01-16T04:30:00Z')), '2027-01-15');
});

test('keeps all-day dates and floating dates without inventing a UTC time', function () {
  assert.deepEqual(utils.canvasDate('20270115'), {dueDate:'2027-01-15'});
  assert.deepEqual(utils.canvasDate('20270115T120000'), {dueDate:'2027-01-15'});
  assert.equal(utils.canvasDate('invalid'), null);
});

test('finished work is never overdue and all-day work lasts through its date', function () {
  const now = new Date('2027-01-16T02:00:00Z');
  assert.equal(utils.overdue('reading',{pages:20,read:20,dueDate:'2027-01-01'},now),false);
  assert.equal(utils.overdue('assignments',{status:'Done',dueDate:'2027-01-01'},now),false);
  assert.equal(utils.overdue('reading',{pages:20,read:5,dueDate:'2027-01-15'},now),false);
  assert.equal(utils.overdue('reading',{pages:20,read:5,dueDate:'2027-01-14'},now),true);
  assert.equal(utils.overdue('assignments',{dueDate:'2027-01-15',dueAt:'2027-01-16T01:00:00Z'},now),true);
});

test('Canvas updates preserve status and skip deleted IDs across imports', function () {
  const assignments = [{canvasUid:'one',title:'Old',status:'Done',dueAt:'old'}];
  const incoming = [
    {canvasUid:'one',title:'New',course:'CS',dueDate:'2027-01-15',status:'Not started'},
    {canvasUid:'two',title:'Deleted',dueDate:'2027-01-16'},
    {canvasUid:'three',title:'New work',dueDate:'2027-01-17'}
  ];
  assert.deepEqual(utils.mergeCanvas(assignments,incoming,['two']),{added:1,updated:1,skipped:1});
  assert.equal(assignments[0].status,'Done');
  assert.equal(assignments[0].dueAt,undefined);
  assert.equal(assignments.length,2);
  assert.deepEqual(utils.mergeCanvas(assignments,incoming,['two']),{added:0,updated:2,skipped:1});
});
