const StudyMarkdown = (function () {
  function fromBlocks(blocks, fallback) {
    if (!Array.isArray(blocks)) return String(fallback || '');
    return blocks.map(function (block) {
      const text = String(block.text || '');
      const prefix = {heading:'# ',subheading:'## ',todo:block.done ? '- [x] ' : '- [ ] ',bullet:'- '}[block.type] || '';
      return prefix + text.replace(/\n/g, '\n' + (prefix ? '  ' : ''));
    }).join('\n');
  }
  function needsMigration(notes) {
    return notes.some(function (note) { return note.markdownVersion !== 1; });
  }
  function migrate(notes, makeId) {
    return notes.map(function (note) {
      if (note.markdownVersion === 1) return Object.assign({},note);
      const updated = Object.assign({},note,{
        id:note.id || makeId(), parentId:note.parentId || null,
        body:fromBlocks(note.blocks,note.body), markdownVersion:1
      });
      delete updated.blocks;
      return updated;
    });
  }
  function filename(title) {
    return (String(title || 'Untitled').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').trim().slice(0,100) || 'Untitled') + '.md';
  }
  function titleFromFilename(name) {
    return String(name || 'Untitled').replace(/\.md$/i,'').trim() || 'Untitled';
  }
  function tags(source) {
    const found = new Set();
    let fence = null;
    String(source || '').split('\n').forEach(function (line) {
      const marker = line.match(/^\s*(`{3,}|~{3,})/);
      if (marker) {
        if (!fence) fence = marker[1][0];
        else if (fence === marker[1][0]) fence = null;
        return;
      }
      if (fence) return;
      const plain = line.replace(/`[^`]*`/g,'');
      const matches = plain.match(/(?:^|\s)#[\p{L}\p{N}_-]+/gu) || [];
      matches.forEach(function (tag) { found.add(tag.trim().toLowerCase()); });
    });
    return Array.from(found);
  }
  function toggleTask(source, line, done) {
    const lines = String(source || '').split('\n');
    if (!Number.isInteger(line) || line < 0 || line >= lines.length) return source;
    lines[line] = lines[line].replace(/(\[)[ xX](\])/,function (_,a,b) { return a + (done ? 'x' : ' ') + b; });
    return lines.join('\n');
  }
  const snippets = [
    {label:'Heading',text:'# '}, {label:'Subheading',text:'## '},
    {label:'To-do',text:'- [ ] '}, {label:'Bullet list',text:'- '},
    {label:'Code block',text:'```javascript\n\n```'},
    {label:'Math block',text:'$$\n\n$$'}, {label:'Tag',text:'#study'}
  ];
  return {fromBlocks,needsMigration,migrate,filename,titleFromFilename,tags,toggleTask,snippets};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = StudyMarkdown;
