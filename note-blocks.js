const NoteBlocks = (function () {
  const types = ['text','heading','subheading','todo','bullet'];
  function fromBody(body) {
    return String(body || '').split('\n').map(function (line) { return {type:'text',text:line}; });
  }
  function toBody(blocks) {
    return blocks.map(function (block) { return block.text || ''; }).join('\n');
  }
  function migrate(notes, makeId) {
    let changed = false;
    notes.forEach(function (note) {
      if (!note.id) { note.id = makeId(); changed = true; }
      if (!Array.isArray(note.blocks)) { note.blocks = fromBody(note.body); changed = true; }
      if (note.parentId === undefined) { note.parentId = null; changed = true; }
    });
    return changed;
  }
  function ancestors(notes, id) {
    const result = [], seen = new Set();
    let current = notes.find(function (n) { return n.id === id; });
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      result.unshift(current);
      current = notes.find(function (n) { return n.id === current.parentId; });
    }
    return result;
  }
  function removePage(notes, index) {
    const removed = notes[index];
    if (!removed) return;
    notes.forEach(function (n) { if (n.parentId === removed.id) n.parentId = removed.parentId || null; });
    notes.splice(index,1);
  }
  function validBlocks(blocks) {
    return Array.isArray(blocks) && blocks.every(function (b) {
      return b && types.includes(b.type) && typeof b.text === 'string' &&
        (b.type !== 'todo' || typeof b.done === 'boolean');
    });
  }
  return {types,fromBody,toBody,migrate,ancestors,removePage,validBlocks};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = NoteBlocks;
