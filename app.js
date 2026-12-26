const storageKey = "studyHubAssignments";
const form = document.getElementById("assignment-form");
const list = document.getElementById("assignment-list");
const emptyMessage = document.getElementById("empty-message");
const notice = document.getElementById("notice");

let assignments = [];

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(saved)) assignments = saved;
} catch (error) {
  notice.textContent = "Saved assignments could not be loaded.";
}

function saveAssignments() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(assignments));
    notice.textContent = "";
  } catch (error) {
    notice.textContent = "Could not save in this browser. Changes may be lost on refresh.";
  }
}

function renderAssignments() {
  list.textContent = "";
  assignments.sort(function (a, b) {
    return a.dueDate.localeCompare(b.dueDate);
  });
  emptyMessage.hidden = assignments.length > 0;

  assignments.forEach(function (assignment) {
    const item = document.createElement("li");
    item.className = "assignment";

    const title = document.createElement("h3");
    title.textContent = assignment.title;

    const details = document.createElement("p");
    details.textContent = assignment.course + " · Due " + assignment.dueDate;

    const statusLabel = document.createElement("label");
    statusLabel.textContent = "Status ";

    const status = document.createElement("select");
    ["Not started", "In progress", "Done"].forEach(function (name) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      status.appendChild(option);
    });
    status.value = assignment.status;
    status.addEventListener("change", function () {
      assignment.status = status.value;
      saveAssignments();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", function () {
      assignments = assignments.filter(function (entry) {
        return entry !== assignment;
      });
      saveAssignments();
      renderAssignments();
    });

    statusLabel.appendChild(status);
    item.appendChild(title);
    item.appendChild(details);
    item.appendChild(statusLabel);
    item.appendChild(remove);
    list.appendChild(item);
  });
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  const title = document.getElementById("title").value.trim();
  const course = document.getElementById("course").value.trim();
  if (!title || !course) {
    notice.textContent = "Enter a title and class.";
    return;
  }

  assignments.push({
    title: title,
    course: course,
    dueDate: document.getElementById("due-date").value,
    status: document.getElementById("status").value
  });

  saveAssignments();
  renderAssignments();
  form.reset();
});

renderAssignments();
