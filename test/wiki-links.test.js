const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const wiki = require('../wiki-links');

test('resolves titles and aliases, while keeping duplicate titles ambiguous', function () {
  const notes = [{id:'a',title:'Data Structures'},{id:'b',title:'Other'}];
  assert.equal(wiki.resolve(notes,' data   structures ').id,'a');
  assert.equal(wiki.resolve(notes,'Missing'),null);
  notes.push({id:'c',title:'DATA STRUCTURES'});
  assert.equal(wiki.resolve(notes,'Data Structures'),null);
  assert.equal(wiki.read('[[Data Structures|DS]]',0).label,'DS');
});

test('backlinks exclude self-links, duplicate references and code', function () {
  const notes = [
    {id:'a',title:'Arrays',body:'[[Arrays]]'},
    {id:'b',title:'Lecture',body:'[[Arrays]] and [[Arrays|lists]]'},
    {id:'c',title:'Examples',body:'`[[Arrays]]`\n\n```js\n[[Arrays]]\n```\n\\[[Arrays]]'}
  ];
  assert.deepEqual(wiki.backlinks(notes,'a').map(n => n.id),['b']);
});

test('renames targets while retaining aliases and code', function () {
  const source = '[[Old]] [[old|shown]] `[[Old]]`\n~~~\n[[Old]]\n~~~';
  assert.equal(wiki.renameReferences(source,'Old','New'),
    '[[New]] [[New|shown]] `[[Old]]`\n~~~\n[[Old]]\n~~~');
});

test('renders wiki links locally and escapes labels', function () {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync('vendor/markdown.js','utf8'),context);
  const html = context.window.StudyMarkdownRender.render('See [[Arrays|A & B]] and [[Missing]]',title => title === 'Arrays' ? 'a' : null);
  assert.match(html,/href="#notes\/a"/);
  assert.match(html,/A &amp; B/);
  assert.match(html,/wiki-link unresolved/);
});
