const WorkspaceTools = (function () {
  const icons = ['dashboard','graph','classes','assignments','reading','notes','checklists','calendar','integrations','backup'];
  const covers = ['sage','lavender','sky','sand','rose','slate'];
  const coverLabels = {sage:'Paper',lavender:'Mist',sky:'Silver',sand:'Ash',rose:'Stone',slate:'Slate'};
  function coverLabel(value) { return coverLabels[value] || value; }
  const defaults = {
    graph:{icon:'graph',cover:'slate'},
    classes:{icon:'classes',cover:'slate'},
    dashboard:{icon:'dashboard',cover:'sage'}, assignments:{icon:'assignments',cover:'sky'},
    reading:{icon:'reading',cover:'sand'}, notes:{icon:'notes',cover:'lavender'},
    checklists:{icon:'checklists',cover:'sage'}, calendar:{icon:'calendar',cover:'rose'},
    integrations:{icon:'integrations',cover:'slate'}, backup:{icon:'backup',cover:'sage'}
  };
  function appearance(saved, page) {
    const base = defaults[page] || defaults.dashboard;
    const choice = saved && saved.pages && saved.pages[page] || {};
    return {
      icon:icons.includes(choice.icon) ? choice.icon : base.icon,
      cover:covers.includes(choice.cover) ? choice.cover : base.cover
    };
  }
  function searchWorkspace(query, pages, data) {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const results = pages.map(function (p) {
      return {title:p[1], kind:'Page', page:p[0], icon:p[0]};
    });
    if (words.length) {
      [['assignments','Assignment'],['reading','Reading'],['notes','Note'],['checklists','Checklist']].forEach(function (pair) {
        data[pair[0]].forEach(function (entry,index) {
          results.push({title:entry.title,kind:pair[1],page:pair[0],icon:pair[0],index:index,
            extra:[entry.course,entry.body,entry.dueDate,entry.status].filter(Boolean).join(' ')});
          if (pair[0] === 'checklists') (entry.items || []).forEach(function (item,itemIndex) {
            results.push({title:item.text,kind:'Checklist item',page:'checklists',icon:'checklists',
              index:index,itemIndex:itemIndex,extra:entry.title});
          });
        });
      });
    }
    return results.filter(function (r) {
      const text = [r.title,r.kind,r.extra || ''].join(' ').toLowerCase();
      return words.every(function (word) { return text.includes(word); });
    }).slice(0,50);
  }
  return {icons,covers,coverLabel,appearance,searchWorkspace};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WorkspaceTools;
