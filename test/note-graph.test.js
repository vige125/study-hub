const test = require('node:test');
const assert = require('node:assert/strict');
const graph = require('../note-graph');
const notes = [
  {id:'a',title:'Arrays',body:'[[Loops]] [[Loops|again]] [[Arrays]]'},
  {id:'b',title:'Loops',body:'[[Trees]]'},
  {id:'c',title:'Trees',body:'`[[Arrays]]`'},
  {id:'d',title:'Unconnected',body:''}
];
test('builds directed, unique connections from actual note links', function () {
  assert.deepEqual(graph.build(notes).edges,[{from:'a',to:'b'},{from:'b',to:'c'}]);
  assert.deepEqual(graph.connections(graph.build(notes),'b'),{incoming:['a'],outgoing:['c']});
});
test('ignores missing and ambiguous targets', function () {
  const data = notes.concat([{id:'e',title:'LOOPS',body:'[[Missing]]'}]);
  assert.deepEqual(graph.build(data).edges,[{from:'b',to:'c'}]);
});
test('local view includes both incoming and outgoing neighbors', function () {
  const model = graph.neighborhood(graph.build(notes),'b','local','',80);
  assert.deepEqual(model.nodes.map(n => n.id),['b','a','c']);
  assert.equal(model.edges.length,2);
  const positions = graph.layout(model.nodes,'b','local');
  assert.deepEqual(positions[0],{id:'b',x:400,y:260});
  assert.ok(positions.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
});
test('global view filters, limits and reports the full matching count', function () {
  const built = graph.build(notes);
  const all = graph.neighborhood(built,'b','global','',2);
  assert.equal(all.total,4);
  assert.equal(all.nodes.length,2);
  const filtered = graph.neighborhood(built,'b','global','tree',80);
  assert.deepEqual(filtered.nodes.map(n => n.id),['c']);
  assert.deepEqual(filtered.edges,[]);
  assert.deepEqual(graph.layout(filtered.nodes,'c','global'),[{id:'c',x:400,y:260}]);
});
