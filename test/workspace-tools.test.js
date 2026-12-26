const test = require('node:test');
const assert = require('node:assert/strict');
const tools = require('../workspace-tools');

const pages = [['dashboard','Dashboard'],['notes','Notes'],['checklists','Checklists']];
const data = {
  assignments:[{title:'Arrays lab',course:'CS',dueDate:'2027-01-15',status:'Done'}],
  reading:[{title:'Chapter 4',course:'History'}],
  notes:[{title:'Loops',body:'Arrays and iteration'}],
  checklists:[{title:'Exam prep',items:[{text:'Practice arrays',done:false}]}]
};

test('search finds titles, note bodies, courses and checklist items', function () {
  const results = tools.searchWorkspace('arrays',pages,data);
  assert.deepEqual(results.map(function (r) { return r.kind; }),['Assignment','Note','Checklist item']);
  assert.equal(results[2].itemIndex,0);
  assert.equal(tools.searchWorkspace('history',pages,data)[0].kind,'Reading');
  assert.equal(tools.searchWorkspace('cs arrays',pages,data).length,1);
  assert.equal(tools.searchWorkspace('no match',pages,data).length,0);
  assert.equal(tools.searchWorkspace('',pages,data).length,3);
});

test('appearance defaults safely and accepts valid page choices', function () {
  assert.deepEqual(tools.appearance(null,'notes'),{icon:'notes',cover:'lavender'});
  assert.deepEqual(tools.appearance({pages:{notes:{icon:'reading',cover:'rose'}}},'notes'),
    {icon:'reading',cover:'rose'});
  assert.deepEqual(tools.appearance({pages:{notes:{icon:'unknown',cover:'unknown'}}},'notes'),
    {icon:'notes',cover:'lavender'});
});
