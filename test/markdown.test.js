const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const markdown = require('../markdown-core');
const backup = require('../backup');

test('converts legacy blocks without changing the original workspace', function () {
  const old = [{id:'a',title:'Lecture',body:'Title\nTask',parentId:null,blocks:[
    {type:'heading',text:'Title'}, {type:'todo',text:'Task',done:true},
    {type:'bullet',text:'One'}, {type:'text',text:'Details\nmore'}
  ]}];
  const copy = JSON.stringify(old);
  assert.equal(markdown.needsMigration(old),true);
  const result = markdown.migrate(old,() => 'new');
  assert.equal(result[0].body,'# Title\n- [x] Task\n- One\nDetails\nmore');
  assert.equal(result[0].markdownVersion,1);
  assert.equal(result[0].blocks,undefined);
  assert.equal(JSON.stringify(old),copy);
  assert.equal(markdown.needsMigration(result),false);
  assert.deepEqual(markdown.migrate(result,() => 'new'),result);
});

test('preserves older text-only notes and page relationships', function () {
  const result = markdown.migrate([{title:'Old',body:'line\n',parentId:'parent'}],() => 'id');
  assert.equal(result[0].body,'line\n');
  assert.equal(result[0].parentId,'parent');
  assert.equal(result[0].id,'id');
  const data = {assignments:[],reading:[],notes:result,checklists:[],deletedCanvas:[]};
  assert.deepEqual(backup.validate(backup.create(data,new Date())).notes,result);
});

test('finds tags outside code and produces usable file names', function () {
  assert.deepEqual(markdown.tags('# Heading\n#CS #cs #exam\n`#hidden`\n```js\n#hidden\n```'),['#cs','#exam']);
  assert.equal(markdown.filename('Lecture: 1'),'Lecture- 1.md');
  assert.equal(markdown.titleFromFilename('Lecture.MD'),'Lecture');
});

test('renders Markdown, tasks, highlighted code and LaTeX locally', function () {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync('vendor/markdown.js','utf8'),context);
  const html = context.window.StudyMarkdownRender.render('# Heading\n\n- [x] Done\n\n```javascript\nconst x = 1;\n```\n\n$$x^2$$');
  assert.match(html,/<h1>Heading<\/h1>/);
  assert.match(html,/task-list-item/);
  assert.match(html,/hljs-keyword/);
  assert.match(html,/katex/);
});

test('toggles preview tasks at their source line', function () {
  const source = '> - [ ] Quote\n\n- [x] Review';
  assert.equal(markdown.toggleTask(source,0,true),source.replace('[ ]','[x]'));
  assert.equal(markdown.toggleTask(source,2,false),source.replace('[x]','[ ]'));
  assert.equal(markdown.toggleTask(source,99,true),source);
});
