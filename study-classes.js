// Class pages collect existing work by its class name.
const StudyClasses = (function () {
  const templates = {
    lecture:{label:'Lecture notes',body:'# Lecture\n\n## Key ideas\n\n## Examples\n\n## Questions\n\n## Summary\n'},
    lab:{label:'Lab',body:'# Lab\n\n## Objective\n\n## Setup\n\n## Procedure\n\n- [ ] \n\n## Results\n\n## Reflection\n'},
    exam:{label:'Exam review',body:'# Exam review\n\n## Topics\n\n- [ ] \n\n## Practice questions\n\n## Areas to review\n'}
  };
  function key(value) { return String(value || '').trim().replace(/\s+/g,' ').toLowerCase(); }
  function names(data) {
    const result = new Map();
    function add(name) {
      const text = String(name || '').trim();
      if (text && !result.has(key(text))) result.set(key(text),text);
    }
    (data.classes || []).forEach(function (c) { add(c.title); });
    ['assignments','reading','notes'].forEach(function (type) {
      (data[type] || []).forEach(function (entry) { add(entry.course); });
    });
    return Array.from(result.values()).sort(function (a,b) { return a.localeCompare(b,undefined,{numeric:true}); });
  }
  function collect(data, name) {
    const wanted = key(name), result = {};
    ['assignments','reading','notes'].forEach(function (type) {
      result[type] = (data[type] || []).map(function (entry,index) { return {entry,index,type}; })
        .filter(function (r) { return wanted && key(r.entry.course) === wanted; });
    });
    return result;
  }
  function route(name) { return '#classes/' + encodeURIComponent(name); }
  function template(name) { return Object.hasOwn(templates,name) ? templates[name] : null; }
  return {key,names,collect,route,template,templates};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = StudyClasses;
