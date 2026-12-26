const WikiLinks = (function () {
  function key(title) { return String(title || '').trim().replace(/\s+/g,' ').toLowerCase(); }
  function read(source, start) {
    if (source.slice(start,start+2) !== '[[') return null;
    const end = source.indexOf(']]',start+2);
    if (end < 0) return null;
    const raw = source.slice(start+2,end);
    if (/[\n\r\[\]]/.test(raw)) return null;
    const split = raw.indexOf('|');
    const target = (split < 0 ? raw : raw.slice(0,split)).trim();
    const label = split < 0 ? target : raw.slice(split+1).trim();
    if (!target || !label) return null;
    return {target,label,alias:split < 0 ? null : label,start,end:end+2};
  }
  function scan(source) {
    const text = String(source || ''), found = [];
    let offset = 0, fence = null;
    text.split('\n').forEach(function (line) {
      const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (marker) {
        if (!fence) fence = marker[1];
        else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      } else if (!fence) {
        for (let i=0;i<line.length;) {
          if (line[i] === '\\') { i += 2; continue; }
          if (line[i] === '`') {
            let n=1; while (line[i+n] === '`') n++;
            const close = line.indexOf('`'.repeat(n),i+n);
            i = close < 0 ? i+n : close+n; continue;
          }
          const link = read(line,i);
          if (link) {
            found.push(Object.assign({},link,{start:offset+i,end:offset+link.end}));
            i = link.end;
          } else i++;
        }
      }
      offset += line.length+1;
    });
    return found;
  }
  function matches(notes, title) {
    const wanted = key(title);
    return wanted ? notes.filter(function (note) { return key(note.title) === wanted; }) : [];
  }
  function resolve(notes, title) {
    const found = matches(notes,title);
    return found.length === 1 ? found[0] : null;
  }
  function backlinks(notes, id) {
    return notes.filter(function (note) {
      if (note.id === id) return false;
      return scan(note.body).some(function (link) {
        const target = resolve(notes,link.target);
        return target && target.id === id;
      });
    });
  }
  function renameReferences(source, oldTitle, newTitle) {
    let result = String(source || '');
    const links = scan(result).filter(function (link) { return key(link.target) === key(oldTitle); });
    links.reverse().forEach(function (link) {
      const replacement = '[[' + newTitle + (link.alias === null ? '' : '|' + link.alias) + ']]';
      result = result.slice(0,link.start) + replacement + result.slice(link.end);
    });
    return result;
  }
  return {key,read,scan,matches,resolve,backlinks,renameReferences};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WikiLinks;
