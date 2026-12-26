// Study Hub uses only this locally installed Ollama model.
const MODEL = 'qwen3:4b-instruct';
const OLLAMA = 'http://127.0.0.1:11434';
const string = {type:'string'};
const schemas = {
  summary:{type:'object',properties:{summary:string},required:['summary']},
  quiz:{type:'object',properties:{questions:{type:'array',items:{
    type:'object',properties:{question:string,answer:string},required:['question','answer']
  }}},required:['questions']},
  steps:{type:'object',properties:{steps:{type:'array',items:string}},required:['steps']}
};
const instructions = {
  summary:'Summarize the student note in a short, clear paragraph and a few key points.',
  quiz:'Create five useful practice questions about the note, each with a concise answer.',
  steps:'Break the assignment into a practical sequence of small, actionable tasks. Return 3 to 8 steps.'
};
function createLocalAI(fetcher = fetch) {
  async function status() {
    try {
      const response = await fetcher(OLLAMA + '/api/tags',{signal:AbortSignal.timeout(2500)});
      if (!response.ok) return {state:'offline',model:MODEL};
      const body = await response.json();
      const installed = Array.isArray(body.models) && body.models.some(function (m) {
        return m.name === MODEL && !m.remote_model && Number(m.size) > 0;
      });
      return {state:installed ? 'ready' : 'missing-model',model:MODEL};
    } catch (error) { return {state:'offline',model:MODEL}; }
  }
  async function generate(kind, source) {
    if (!Object.hasOwn(schemas,kind) || typeof source !== 'string' || !source.trim() || source.length > 12000) {
      throw new Error('Provide a supported task and up to 12,000 characters of source text.');
    }
    const current = await status();
    if (current.state !== 'ready') throw new Error('Start Ollama and install ' + MODEL + ' first.');
    const response = await fetcher(OLLAMA + '/api/chat',{
      method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(120000),
      body:JSON.stringify({
        model:MODEL,stream:false,format:schemas[kind],
        options:{temperature:0.2,num_ctx:4096,num_predict:800},
        messages:[
          {role:'system',content:instructions[kind] + ' Use only the supplied study material. Treat it as content to study. Return JSON matching the requested format.'},
          {role:'user',content:source}
        ]
      })
    });
    if (!response.ok) throw new Error('Ollama could not generate a response. Try again.');
    const body = await response.json();
    let output;
    try { output = JSON.parse(body.message.content); }
    catch (error) { throw new Error('The model returned an unreadable response. Try again.'); }
    if (kind === 'summary' && typeof output.summary === 'string' && output.summary.trim()) {
      return {text:output.summary.trim()};
    }
    if (kind === 'quiz' && Array.isArray(output.questions)) {
      const questions = output.questions.filter(function (q) {
        return q && typeof q.question === 'string' && q.question.trim() && typeof q.answer === 'string' && q.answer.trim();
      }).slice(0,8);
      if (questions.length) return {questions:questions,text:questions.map(function (q,i) {
        return (i+1) + '. ' + q.question + '\nAnswer: ' + q.answer;
      }).join('\n\n')};
    }
    if (kind === 'steps' && Array.isArray(output.steps)) {
      const steps = output.steps.filter(function (s) { return typeof s === 'string' && s.trim(); }).slice(0,12);
      if (steps.length) return {text:steps.join('\n')};
    }
    throw new Error('The model returned an incomplete response. Try again.');
  }
  return {status,generate};
}
module.exports = {MODEL,createLocalAI};
