const readingKey = "studyHubReadings";
const readingForm = document.getElementById("reading-form");
const readingList = document.getElementById("reading-list");
const readingNotice = document.getElementById("reading-notice");
const pagesInput = document.getElementById("reading-pages");
const readInput = document.getElementById("reading-read");

let readings = [];

try {
  const saved = JSON.parse(localStorage.getItem(readingKey) || "[]");
  if (Array.isArray(saved)) readings = saved;
} catch (error) {
  readingNotice.textContent = "Saved readings could not be loaded.";
}

function saveReadings() {
  try {
    localStorage.setItem(readingKey, JSON.stringify(readings));
    readingNotice.textContent = "";
  } catch (error) {
    readingNotice.textContent = "Could not save readings in this browser.";
  }
}

function renderReadings() {
  readingList.textContent = "";
  document.getElementById("reading-empty").hidden = readings.length > 0;
  readings.sort(function (a, b) {
    return a.dueDate.localeCompare(b.dueDate);
  });

  readings.forEach(function (reading) {
    const item = document.createElement("li");
    item.className = "assignment";
    const title = document.createElement("h3");
    title.textContent = reading.title;
    const details = document.createElement("p");
    details.textContent = reading.course + " · Due " + reading.dueDate;
    const progress = document.createElement("progress");
    progress.max = reading.pages;
    progress.value = reading.read;
    progress.setAttribute("aria-label", "Reading progress for " + reading.title);
    const label = document.createElement("label");
    label.textContent = "Pages read ";
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.max = reading.pages;
    input.step = "1";
    input.value = reading.read;
    const count = document.createElement("span");
    count.textContent = " of " + reading.pages + " pages";

    input.addEventListener("change", function () {
      if (!input.checkValidity() || input.value === "") {
        input.value = reading.read;
        return;
      }
      reading.read = Number(input.value);
      progress.value = reading.read;
      saveReadings();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", function () {
      readings = readings.filter(function (entry) {
        return entry !== reading;
      });
      saveReadings();
      renderReadings();
    });

    label.appendChild(input);
    label.appendChild(count);
    item.appendChild(title);
    item.appendChild(details);
    item.appendChild(progress);
    item.appendChild(label);
    item.appendChild(remove);
    readingList.appendChild(item);
  });
}

readingForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const title = document.getElementById("reading-title").value.trim();
  const course = document.getElementById("reading-course").value.trim();
  const pages = Number(pagesInput.value);
  const read = Number(readInput.value);

  if (!title || !course || read > pages) {
    readingNotice.textContent = "Enter a title and class, and keep pages read within the total.";
    return;
  }

  readings.push({
    title: title,
    course: course,
    pages: pages,
    read: read,
    dueDate: document.getElementById("reading-due").value
  });
  saveReadings();
  renderReadings();
  readingForm.reset();
});

renderReadings();
