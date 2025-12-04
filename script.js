// Personal Dashboard Logic
// DOM manipulation, Local Storage, navigation, API usage, contact form validation

document.addEventListener("DOMContentLoaded", () => {
  // ====== TIME & GREETING ======
  const greetingEl = document.getElementById("greetingText");
  const dateEl = document.getElementById("currentDate");
  const timeEl = document.getElementById("currentTime");

  function updateGreetingAndTime() {
    const now = new Date();
    const hours = now.getHours();
    let greeting = "Hello";

    if (hours < 12) greeting = "Good morning";
    else if (hours < 18) greeting = "Good afternoon";
    else greeting = "Good evening";

    greetingEl.textContent = greeting + ", welcome back.";

    const optionsDate = {
      weekday: "long",
      month: "long",
      day: "numeric"
    };
    dateEl.textContent = now.toLocaleDateString(undefined, optionsDate);

    const optionsTime = {
      hour: "2-digit",
      minute: "2-digit"
    };
    timeEl.textContent = now.toLocaleTimeString(undefined, optionsTime);
  }

  updateGreetingAndTime();
  setInterval(updateGreetingAndTime, 1000);

  // ====== NAVIGATION ======
  const navButtons = document.querySelectorAll(".nav__btn");
  const sections = document.querySelectorAll(".section");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.section;

      navButtons.forEach((b) => b.classList.remove("nav__btn--active"));
      btn.classList.add("nav__btn--active");

      sections.forEach((sec) => {
        if (sec.id === targetId) {
          sec.classList.add("section--active");
        } else {
          sec.classList.remove("section--active");
        }
      });
    });
  });

  // ====== WEATHER (OpenWeather API) ======
  const WEATHER_API_KEY = "149e5b6b164d28fa0d3a9bcf211dfcdf"; // your key

  const cityInput = document.getElementById("cityInput");
  const getWeatherBtn = document.getElementById("getWeatherBtn");
  const weatherResult = document.getElementById("weatherResult");
  const weatherError = document.getElementById("weatherError");

  async function fetchWeather(city) {
    weatherResult.textContent = "";
    weatherError.textContent = "";
    weatherError.classList.remove("message--error");

    if (!city) {
      weatherError.textContent = "Please enter a city.";
      weatherError.classList.add("message--error");
      return;
    }

    if (!WEATHER_API_KEY || WEATHER_API_KEY === "         ") {
      weatherError.textContent = "Please add your OpenWeather API key in script.js.";
      weatherError.classList.add("message--error");
      return;
    }

    try {
      const url =
        "https://api.openweathermap.org/data/2.5/weather?q=" +
        encodeURIComponent(city) +
        "&appid=" +
        WEATHER_API_KEY +
        "&units=metric";

      const res = await fetch(url);

      if (!res.ok) {
        if (res.status === 404) {
          weatherError.textContent = "City not found. Try another one.";
        } else {
          weatherError.textContent = "Error fetching weather. Please try again.";
        }
        weatherError.classList.add("message--error");
        return;
      }

      const data = await res.json();
      const temp = Math.round(data.main.temp);
      const feelsLike = Math.round(data.main.feels_like);
      const desc = data.weather[0].description;

      weatherResult.innerHTML = `
        <h3>${data.name}</h3>
        <p>Temp: ${data.main.temp}°C</p>
        <p>Feels like: ${data.main.feels_like}°C</p>
        <p>Weather: ${data.weather[0].description}</p>
        <p>Humidity: ${data.main.humidity}%</p>
        <p>Wind: ${data.wind.speed} mph</p>`;

    } catch (error) {
      console.error(error);
      weatherError.textContent = "Network error. Please try again later.";
      weatherError.classList.add("message--error");
    }
  }

  getWeatherBtn.addEventListener("click", () => {
    fetchWeather(cityInput.value.trim());
  });

  cityInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      fetchWeather(cityInput.value.trim());
    }
  });

  // ====== Helper: days left label for a due date (weekly tasks) ======
  function getDaysLeftLabel(dueDateStr) {
    if (!dueDateStr) return "";

    const today = new Date();
    const todayMidnight = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    const due = new Date(dueDateStr);
    const dueMidnight = new Date(
      due.getFullYear(),
      due.getMonth(),
      due.getDate()
    );

    const diffMs = dueMidnight - todayMidnight;
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "Past due";
    if (diffDays === 0) return "Due today";
    if (diffDays === 1) return "1 day left";
    return diffDays + " days left";
  }

  // ====== TASKS (TODAY) ======
  const taskInput = document.getElementById("taskInput");
  const addTaskBtn = document.getElementById("addTaskBtn");
  const taskList = document.getElementById("taskList");
  const miniTaskList = document.getElementById("miniTaskList");
  const TASKS_KEY = "dashboardTasks";

  function loadTasks() {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  function saveTasks(tasks) {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  }

  function renderTasks() {
    const tasks = loadTasks();
    taskList.innerHTML = "";

    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item";
      if (task.completed) {
        li.classList.add("task-item--completed");
      }

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.completed;
      checkbox.className = "task-item__checkbox";
      checkbox.addEventListener("change", () => {
        toggleTask(task.id);
      });

      const span = document.createElement("span");
      span.textContent = task.text;

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "btn btn--secondary";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => {
        deleteTask(task.id);
      });

      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(deleteBtn);
      taskList.appendChild(li);
    });

    // update home preview too
    renderMiniTasks();
  }

  function addTask(text) {
    if (!text) return;
    const tasks = loadTasks();
    const newTask = {
      id: Date.now(),
      text,
      completed: false
    };
    tasks.push(newTask);
    saveTasks(tasks);
    renderTasks();
  }

  function toggleTask(id) {
    const tasks = loadTasks();
    const updated = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed } : t
    );
    saveTasks(updated);
    renderTasks();
  }

  function deleteTask(id) {
    const tasks = loadTasks();
    const filtered = tasks.filter((t) => t.id !== id);
    saveTasks(filtered);
    renderTasks();
  }

  addTaskBtn.addEventListener("click", () => {
    const text = taskInput.value.trim();
    addTask(text);
    taskInput.value = "";
    taskInput.focus();
  });

  taskInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const text = taskInput.value.trim();
      addTask(text);
      taskInput.value = "";
    }
  });

  // ====== WEEKLY TASKS (with due date & days left) ======
  const weeklyTaskInput = document.getElementById("weeklyTaskInput");
  const weeklyTaskDateInput = document.getElementById("weeklyTaskDate");
  const addWeeklyTaskBtn = document.getElementById("addWeeklyTaskBtn");
  const weeklyTaskList = document.getElementById("weeklyTaskList");
  const WEEKLY_TASKS_KEY = "dashboardWeeklyTasks";

  function loadWeeklyTasks() {
    const raw = localStorage.getItem(WEEKLY_TASKS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  function saveWeeklyTasks(tasks) {
    localStorage.setItem(WEEKLY_TASKS_KEY, JSON.stringify(tasks));
  }

  function renderWeeklyTasks() {
    const tasks = loadWeeklyTasks();
    weeklyTaskList.innerHTML = "";

    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item";

      const textSpan = document.createElement("span");
      textSpan.textContent = task.text;

      const infoSpan = document.createElement("span");
      infoSpan.style.fontSize = "0.8rem";
      infoSpan.style.color = "#6b7280";
      const label = getDaysLeftLabel(task.dueDate);
      infoSpan.textContent = label ? " · " + label : "";

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "btn btn--secondary";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => {
        deleteWeeklyTask(task.id);
      });

      li.appendChild(textSpan);
      li.appendChild(infoSpan);
      li.appendChild(deleteBtn);
      weeklyTaskList.appendChild(li);
    });

    // update home preview too
    renderMiniTasks();
  }

  function addWeeklyTask(text, dueDateStr) {
    if (!text) return;

    const tasks = loadWeeklyTasks();
    const newTask = {
      id: Date.now(),
      text,
      dueDate: dueDateStr || null
    };

    tasks.push(newTask);
    saveWeeklyTasks(tasks);
    renderWeeklyTasks();
  }

  function deleteWeeklyTask(id) {
    const tasks = loadWeeklyTasks().filter((t) => t.id !== id);
    saveWeeklyTasks(tasks);
    renderWeeklyTasks();
  }

  addWeeklyTaskBtn.addEventListener("click", () => {
    const text = weeklyTaskInput.value.trim();
    const dueDateStr = weeklyTaskDateInput.value;
    addWeeklyTask(text, dueDateStr);
    weeklyTaskInput.value = "";
    weeklyTaskDateInput.value = "";
  });

  weeklyTaskInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const text = weeklyTaskInput.value.trim();
      const dueDateStr = weeklyTaskDateInput.value;
      addWeeklyTask(text, dueDateStr);
      weeklyTaskInput.value = "";
      weeklyTaskDateInput.value = "";
    }
  });

  // ====== HOME MINI TASK PREVIEW ======
  function renderMiniTasks() {
    miniTaskList.innerHTML = "";

    const dailyTasks = loadTasks();
    const weeklyTasks = loadWeeklyTasks();

    // Today section
    if (dailyTasks.length > 0) {
      const todayHeader = document.createElement("li");
      todayHeader.textContent = "Today";
      todayHeader.style.fontWeight = "600";
      todayHeader.style.marginTop = "0.15rem";
      miniTaskList.appendChild(todayHeader);

      dailyTasks.slice(0, 3).forEach((task) => {
        const li = document.createElement("li");
        li.textContent = (task.completed ? "✓ " : "• ") + task.text;
        miniTaskList.appendChild(li);
      });
    }

    // This Week section
    if (weeklyTasks.length > 0) {
      const weekHeader = document.createElement("li");
      weekHeader.textContent = "This Week";
      weekHeader.style.fontWeight = "600";
      weekHeader.style.marginTop = dailyTasks.length ? "0.5rem" : "0.15rem";
      miniTaskList.appendChild(weekHeader);

      weeklyTasks.slice(0, 3).forEach((task) => {
        const li = document.createElement("li");
        const label = getDaysLeftLabel(task.dueDate);
        li.textContent =
          "• " + task.text + (label ? " (" + label + ")" : "");
        miniTaskList.appendChild(li);
      });
    }

    // If nothing at all
    if (dailyTasks.length === 0 && weeklyTasks.length === 0) {
      const li = document.createElement("li");
      li.textContent = "No tasks yet. Add some in the Tasks tab.";
      miniTaskList.appendChild(li);
    }
  }

  // ====== NOTES (Local Storage) ======
  const notesTextarea = document.getElementById("notesTextarea");
  const saveNotesBtn = document.getElementById("saveNotesBtn");
  const clearNotesBtn = document.getElementById("clearNotesBtn");
  const notesStatus = document.getElementById("notesStatus");
  const NOTES_KEY = "dashboardNotes";

  function loadNotes() {
    const saved = localStorage.getItem(NOTES_KEY) || "";
    notesTextarea.value = saved;
  }

  function saveNotes() {
    const text = notesTextarea.value;
    localStorage.setItem(NOTES_KEY, text);
    notesStatus.textContent = "Saved.";
    setTimeout(() => (notesStatus.textContent = ""), 1500);
  }

  function clearNotes() {
    notesTextarea.value = "";
    localStorage.removeItem(NOTES_KEY);
    notesStatus.textContent = "Cleared.";
    setTimeout(() => (notesStatus.textContent = ""), 1500);
  }

  saveNotesBtn.addEventListener("click", saveNotes);
  clearNotesBtn.addEventListener("click", clearNotes);
  loadNotes();

  // ====== CONTACT FORM ======
  const contactForm = document.getElementById("contactForm");
  const contactStatus = document.getElementById("contactStatus");
  const contactResetBtn = document.getElementById("contactResetBtn");

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    contactStatus.textContent = "";
    contactStatus.className = "message";

    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("contactMessage").value.trim();

    if (!name || !email || !message) {
      contactStatus.textContent = "Please fill in all fields.";
      contactStatus.classList.add("message--error");
      return;
    }

    if (!validateEmail(email)) {
      contactStatus.textContent = "Please enter a valid email address.";
      contactStatus.classList.add("message--error");
      return;
    }

    if (message.length < 10) {
      contactStatus.textContent = "Message is too short. Add a bit more detail.";
      contactStatus.classList.add("message--error");
      return;
    }

    contactStatus.textContent =
      "Message sent (front-end demo only). Thanks for reaching out!";
    contactStatus.classList.add("message--success");
    contactForm.reset();
  });

  contactResetBtn.addEventListener("click", () => {
    contactForm.reset();
    contactStatus.textContent = "";
    contactStatus.className = "message";
  });

  // ====== INITIAL RENDERS ======
  renderTasks();
  renderWeeklyTasks();
  renderMiniTasks();
});
