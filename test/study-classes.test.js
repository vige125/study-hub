const test = require('node:test');
const assert = require('node:assert/strict');
const classes = require('../study-classes');
const backup = require('../backup');
test('collects classes from existing work and groups case-insensitively', function () {
  const data = {classes:[{title:'Physics'}],assignments:[{title:'Lab',course:'CS 101'}],
    reading:[{course:'cs 101'},{course:'History'}],notes:[{course:' CS  101 '},{title:'Unlinked'}]};
  assert.deepEqual(classes.names(data),['CS 101','History','Physics']);
  const group = classes.collect(data,'cs 101');
  assert.equal(group.assignments[0].index,0);
  assert.equal(group.reading.length,1);
  assert.equal(group.notes.length,1);
  assert.equal(data.notes[0].course,' CS  101 ');
});
test('templates provide independent Markdown and class routes preserve names', function () {
  assert.match(classes.template('lecture').body,/## Key ideas/);
  assert.match(classes.template('lab').body,/- \[ \]/);
  assert.match(classes.template('exam').body,/Practice questions/);
  assert.equal(classes.template('unknown'),null);
  assert.equal(classes.route('CS / Math'),'#classes/CS%20%2F%20Math');
});
test('older backups restore without classes and new backups retain class associations', function () {
  const old = {app:'Study Hub',version:1,data:{assignments:[],reading:[],notes:[],checklists:[],deletedCanvas:[]}};
  assert.deepEqual(backup.validate(old).classes,[]);
  const data = {...old.data,classes:[{title:'CS'}],notes:[{title:'Lecture',body:'Notes',course:'CS'}]};
  const restored = backup.validate(backup.create(data,new Date()));
  assert.deepEqual(restored.classes,[{title:'CS'}]);
  assert.equal(restored.notes[0].course,'CS');
  assert.throws(() => backup.validate(backup.create({...data,classes:[{title:''}]},new Date())));
});
