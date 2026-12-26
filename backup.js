// A versioned JSON format lets future versions recognize older backups.
const backupNoteBlocks = typeof module !== 'undefined' && module.exports ? require('./note-blocks') : NoteBlocks;
const StudyBackup = (function () {
  const types = ['assignments','reading','notes','checklists','deletedCanvas','classes'];
  function create(data, now) {
    const workspace = {};
    types.forEach(function (type) { workspace[type] = data[type] || []; });
    return {app:'Study Hub', version:1, exportedAt:now.toISOString(), data:workspace};
  }
  function isText(value) { return typeof value === 'string'; }
  function isDate(value) { return isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value); }
  function validate(backup) {
    if (!backup || backup.app !== 'Study Hub' || backup.version !== 1 || !backup.data) {
      throw new Error('This is not a supported Study Hub backup.');
    }
    const d = Object.assign({},backup.data);
    if (d.classes === undefined) d.classes = [];
    types.forEach(function (type) {
      if (!Array.isArray(d[type])) throw new Error('Missing or invalid section: ' + type + '.');
    });
    const valid = d.assignments.every(function (a) {
      return a && isText(a.title) && isText(a.course) && isDate(a.dueDate) && isText(a.status) &&
        (a.canvasUid == null || isText(a.canvasUid)) && (a.dueAt == null || isText(a.dueAt));
    }) && d.reading.every(function (r) {
      return r && isText(r.title) && isText(r.course) && isDate(r.dueDate) &&
        Number.isInteger(r.pages) && r.pages > 0 && Number.isInteger(r.read) && r.read >= 0 && r.read <= r.pages;
    }) && d.notes.every(function (n) {
      return n && isText(n.title) && isText(n.body) &&
        (n.id == null || isText(n.id)) && (n.parentId == null || isText(n.parentId)) &&
        (n.course == null || isText(n.course)) &&
        (n.blocks == null || backupNoteBlocks.validBlocks(n.blocks));
    }) && d.checklists.every(function (l) {
      return l && isText(l.title) && Array.isArray(l.items) && l.items.every(function (i) {
        return i && isText(i.text) && typeof i.done === 'boolean';
      });
    }) && d.deletedCanvas.every(isText) && d.classes.every(function (c) { return c && isText(c.title) && c.title.trim().length > 0; });
    if (!valid) throw new Error('The backup contains an invalid item. Your workspace was not changed.');
    return d;
  }
  function summary(data) {
    return data.assignments.length + ' assignments, ' + data.reading.length + ' readings, ' +
      data.notes.length + ' notes, ' + data.checklists.length + ' checklists';
  }
  function restore(storage, keys, data) {
    const previous = {};
    types.forEach(function (type) { previous[type] = storage.getItem(keys[type]); });
    try {
      types.forEach(function (type) { storage.setItem(keys[type], JSON.stringify(data[type])); });
    } catch (error) {
      let recovered = true;
      types.forEach(function (type) {
        try {
          if (previous[type] === null) storage.removeItem(keys[type]);
          else storage.setItem(keys[type],previous[type]);
        } catch (rollbackError) { recovered = false; }
      });
      throw new Error(recovered ? 'Restore failed. Previous data was restored.' :
        'Storage failed during restore and rollback. Keep your backup file.');
    }
  }
  return {create, validate, summary, restore, types};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = StudyBackup;
