const test = require('node:test');
const assert = require('node:assert/strict');
const { MODEL, createLocalAI } = require('../server/local-ai');
function reply(body,ok = true) { return {ok,json:async function () { return body; }}; }

test('reports offline and missing models without affecting the workspace', async function () {
  const offline = createLocalAI(async function () { throw new Error('Offline'); });
  assert.equal((await offline.status()).state,'offline');
  await assert.rejects(offline.generate('summary','Notes'),/Start Ollama/);
  const missing = createLocalAI(async function () { return reply({models:[]}); });
  assert.equal((await missing.status()).state,'missing-model');
  const cloud = createLocalAI(async function () { return reply({models:[{name:MODEL,size:0}]}); });
  assert.equal((await cloud.status()).state,'missing-model');
});

test('uses the local model and returns editable summaries, quizzes and steps', async function () {
  const outputs = [
    {summary:'A short summary.'},
    {questions:[{question:'What is a loop?',answer:'A repeated action.'}]},
    {steps:['Read the prompt','Write a solution']}
  ];
  const ai = createLocalAI(async function (url,options) {
    assert.ok(url.startsWith('http://127.0.0.1:11434/'));
    if (url.endsWith('/api/tags')) return reply({models:[{name:MODEL,size:2500000000}]});
    const request = JSON.parse(options.body);
    assert.equal(request.model,MODEL);
    assert.equal(request.stream,false);
    assert.ok(request.format.properties);
    return reply({message:{content:JSON.stringify(outputs.shift())}});
  });
  assert.equal((await ai.generate('summary','Loop notes')).text,'A short summary.');
  const quiz = await ai.generate('quiz','Loop notes');
  assert.equal(quiz.questions[0].answer,'A repeated action.');
  assert.match(quiz.text,/What is a loop/);
  assert.equal((await ai.generate('steps','Lab')).text,'Read the prompt\nWrite a solution');
});

test('rejects invalid requests and unreadable model output', async function () {
  const ai = createLocalAI(async function (url) {
    return url.endsWith('/api/tags') ? reply({models:[{name:MODEL,size:1}]}) :
      reply({message:{content:'not JSON'}});
  });
  await assert.rejects(ai.generate('unknown','text'),/supported task/);
  await assert.rejects(ai.generate('summary','x'.repeat(12001)),/12,000/);
  await assert.rejects(ai.generate('summary','text'),/unreadable/);
});
