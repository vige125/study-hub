// Shared rules for the assignment table, board and calendar.
const AssignmentViews = (function () {
  const statuses = ['Not started','In progress','Done'];
  const sorts = ['dueDate','course','status','title'];
  function key(value) { return String(value || '').trim().toLowerCase(); }
  function classes(assignments) {
    const found = new Map();
    assignments.forEach(function (a) {
      const name = String(a.course || '').trim();
      if (name && !found.has(key(name))) found.set(key(name),name);
    });
    return Array.from(found.values()).sort(function (a,b) { return a.localeCompare(b,undefined,{numeric:true}); });
  }
  function statusOf(assignment) { return assignment.status || 'Not started'; }
  function rows(assignments, filters) {
    const f = filters || {};
    const field = sorts.includes(f.sort) ? f.sort : 'dueDate';
    const direction = f.direction === 'desc' ? -1 : 1;
    return assignments.map(function (entry,index) { return {entry,index}; }).filter(function (r) {
      const a = r.entry;
      return (!f.course || key(a.course) === key(f.course)) &&
        (!f.status || statusOf(a) === f.status) &&
        (!f.from || (a.dueDate && a.dueDate >= f.from)) &&
        (!f.to || (a.dueDate && a.dueDate <= f.to));
    }).sort(function (a,b) {
      const av = a.entry[field], bv = b.entry[field];
      // Undated work stays at the end in either direction.
      if (field === 'dueDate' && (!av || !bv)) {
        if (av) return -1;
        if (bv) return 1;
      }
      let comparison;
      if (field === 'status') {
        const rank = function (v) {
          const index = statuses.indexOf(statusOf({status:v}));
          return index < 0 ? statuses.length : index;
        };
        comparison = rank(av) - rank(bv);
      } else if (field === 'dueDate') {
        comparison = String(av || '').localeCompare(String(bv || ''));
        if (!comparison && a.entry.dueAt && b.entry.dueAt) {
          comparison = String(a.entry.dueAt).localeCompare(String(b.entry.dueAt));
        }
      } else comparison = key(av).localeCompare(key(bv),undefined,{numeric:true});
      return comparison * direction || a.index - b.index;
    });
  }
  function shiftMonth(month, amount) {
    const parts = month.split('-').map(Number);
    const d = new Date(Date.UTC(parts[0],parts[1]-1+amount,1));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth()+1).padStart(2,'0');
  }
  function calendarCells(month) {
    const parts = month.split('-').map(Number);
    const year = parts[0], m = parts[1];
    const start = new Date(Date.UTC(year,m-1,1)).getUTCDay();
    const count = new Date(Date.UTC(year,m,0)).getUTCDate();
    return Array.from({length:Math.ceil((start+count)/7)*7},function (_,i) {
      const day = i-start+1;
      return day < 1 || day > count ? null : month + '-' + String(day).padStart(2,'0');
    });
  }
  return {statuses,sorts,key,classes,statusOf,rows,shiftMonth,calendarCells};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AssignmentViews;
