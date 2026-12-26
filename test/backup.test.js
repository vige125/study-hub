const test = require('node:test');
const assert = require('node:assert/strict');
const backup = require('../backup');

const workspace = {
  assignments:[{title:'Lab',course:'CS',dueDate:'2027-01-15',status:'Done',canvasUid:'a',dueAt:'2027-01-16T02:00:00.000Z'}],
  reading:[{title:'Chapter',course:'CS',pages:20,read:10,dueDate:'2027-01-20'}],
  notes:[{title:'Ideas',body:'Review arrays'}],
  checklists:[{title:'Study',items:[{text:'Practice',done:true}]}],
  deletedCanvas:['removed-id'], classes:[{title:'CS'}]
};
const keys = Object.fromEntries(backup.types.map(function (type) { return [type,'test-' + type]; }));
function memoryStorage() {
  const values = new Map();
  return {
    getItem(k) { return values.has(k) ? values.get(k) : null; },
    setItem(k,v) { values.set(k,String(v)); },
    removeItem(k) { values.delete(k); }
  };
}

test('export and restore round-trip every workspace section', function () {
  const json = JSON.stringify(backup.create(workspace,new Date('2027-01-01T12:00:00Z')));
  const data = backup.validate(JSON.parse(json));
  const storage = memoryStorage();
  backup.restore(storage,keys,data);
  backup.types.forEach(function (type) {
    assert.deepEqual(JSON.parse(storage.getItem(keys[type])),workspace[type]);
  });
});

test('rejects unsupported and incomplete backups before writing', function () {
  assert.throws(function () { backup.validate({app:'Other',version:1,data:workspace}); });
  const invalid = backup.create({...workspace,reading:[{title:'Bad',course:'CS',pages:2,read:5,dueDate:'2027-01-01'}]},new Date());
  assert.throws(function () { backup.validate(invalid); });
  const missing = backup.create(workspace,new Date());
  delete missing.data.notes;
  assert.throws(function () { backup.validate(missing); });
});

test('restores previous storage if a write fails', function () {
  const storage = memoryStorage();
  storage.setItem(keys.assignments,'old assignments');
  storage.setItem(keys.notes,'old notes');
  const original = storage.setItem.bind(storage);
  let failed = false;
  storage.setItem = function (key,value) {
    if (key === keys.notes && !failed) { failed = true; throw new Error('Storage full'); }
    original(key,value);
  };
  assert.throws(function () { backup.restore(storage,keys,workspace); },/Previous data was restored/);
  assert.equal(storage.getItem(keys.assignments),'old assignments');
  assert.equal(storage.getItem(keys.notes),'old notes');
  assert.equal(storage.getItem(keys.reading),null);
});
