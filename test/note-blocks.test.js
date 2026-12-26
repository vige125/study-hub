const test = require('node:test');
const assert = require('node:assert/strict');
const blocks = require('../note-blocks');
const backup = require('../backup');

test('migrates old notes without losing text and only migrates once', function () {
  const notes = [{title:'Old',body:'First line\nSecond line\n'}];
  assert.equal(blocks.migrate(notes,function () { return 'one'; }),true);
  assert.equal(notes[0].id,'one');
  assert.equal(notes[0].parentId,null);
  assert.equal(blocks.toBody(notes[0].blocks),notes[0].body);
  assert.equal(blocks.migrate(notes,function () { throw new Error('Unexpected ID'); }),false);
});

test('nested pages retain their children when a parent is removed', function () {
  const notes = [{id:'a',parentId:null},{id:'b',parentId:'a'},{id:'c',parentId:'b'}];
  assert.deepEqual(blocks.ancestors(notes,'c').map(n => n.id),['a','b','c']);
  blocks.removePage(notes,1);
  assert.equal(notes[1].parentId,'a');
  assert.deepEqual(blocks.ancestors(notes,'c').map(n => n.id),['a','c']);
  notes[0].parentId = 'c';
  assert.equal(blocks.ancestors(notes,'c').length,2);
});

test('block content and to-do state survive a backup', function () {
  const note = {id:'n',parentId:null,title:'Page',body:'Heading\nTask',
    blocks:[{type:'heading',text:'Heading'},{type:'todo',text:'Task',done:true}]};
  const data = {assignments:[],reading:[],notes:[note],checklists:[],deletedCanvas:[]};
  const restored = backup.validate(JSON.parse(JSON.stringify(backup.create(data,new Date()))));
  assert.deepEqual(restored.notes[0].blocks,note.blocks);
  assert.equal(blocks.validBlocks([{type:'todo',text:'Missing state'}]),false);
  assert.equal(blocks.validBlocks([{type:'unknown',text:''}]),false);
});
