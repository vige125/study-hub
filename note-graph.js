// The graph is derived from Markdown links each time it is opened.
const NoteGraph = (function () {
  const links = typeof module !== 'undefined' && module.exports ? require('./wiki-links') : WikiLinks;
  function build(notes) {
    const nodes = notes.filter(function (n) { return typeof n.id === 'string' && n.id; })
      .map(function (n) { return {id:n.id,title:n.title || 'Untitled'}; });
    const titles = new Map();
    notes.forEach(function (n) {
      if (!n.id) return;
      const key = links.key(n.title);
      if (key) titles.set(key,titles.has(key) ? null : n.id);
    });
    const ids = new Set(nodes.map(function (n) { return n.id; }));
    const edges = [], seen = new Set();
    notes.forEach(function (note) {
      if (!ids.has(note.id)) return;
      links.scan(note.body).forEach(function (link) {
        const target = titles.get(links.key(link.target));
        const pair = JSON.stringify([note.id,target]);
        if (target && target !== note.id && !seen.has(pair)) {
          seen.add(pair); edges.push({from:note.id,to:target});
        }
      });
    });
    return {nodes,edges};
  }
  function neighborhood(graph, focus, mode, query, limit) {
    const max = limit || 80;
    const term = links.key(query);
    const adjacent = new Set([focus]);
    graph.edges.forEach(function (edge) {
      if (edge.from === focus) adjacent.add(edge.to);
      if (edge.to === focus) adjacent.add(edge.from);
    });
    const matching = graph.nodes.filter(function (node) {
      return mode === 'local' ? adjacent.has(node.id) : !term || links.key(node.title).includes(term);
    }).sort(function (a,b) {
      if (a.id === focus) return -1;
      if (b.id === focus) return 1;
      return a.title.localeCompare(b.title,undefined,{numeric:true});
    });
    const nodes = matching.slice(0,max);
    const ids = new Set(nodes.map(function (n) { return n.id; }));
    return {nodes,edges:graph.edges.filter(function (e) { return ids.has(e.from) && ids.has(e.to); }),total:matching.length};
  }
  function layout(nodes, focus, mode) {
    const center = {x:400,y:260};
    const ring = mode === 'local' ? nodes.filter(function (n) { return n.id !== focus; }) : nodes;
    const positions = [];
    if (mode === 'local' && nodes.some(function (n) { return n.id === focus; })) {
      positions.push({id:focus,x:center.x,y:center.y});
    }
    ring.forEach(function (node,i) {
      if (ring.length === 1 && mode !== 'local') { positions.push({id:node.id,x:center.x,y:center.y}); return; }
      const angle = -Math.PI/2 + 2*Math.PI*i/Math.max(1,ring.length);
      positions.push({id:node.id,x:center.x + 290*Math.cos(angle),y:center.y + 185*Math.sin(angle)});
    });
    return positions;
  }
  function connections(graph, id) {
    return {
      incoming:graph.edges.filter(function (e) { return e.to === id; }).map(function (e) { return e.from; }),
      outgoing:graph.edges.filter(function (e) { return e.from === id; }).map(function (e) { return e.to; })
    };
  }
  return {build,neighborhood,layout,connections};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = NoteGraph;
