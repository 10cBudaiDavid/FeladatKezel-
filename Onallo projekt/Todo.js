let currentUser = null;
let tasks = [];
let selectedTask = null;
let editedDeadline = "";
let editedStatus = "";
let editedDescription = "";

const API_URL = "http://localhost:3000/api";

const statusMap = {
  plan: "Terv",
  "in-progress": "Folyamatban",
  finished: "Kész",
  Terv: "plan",
  Folyamatban: "in-progress",
  Kész: "finished",
};

document.addEventListener("DOMContentLoaded", function () {
  initializeApp();
  setupEventListeners();
});

async function initializeApp() {
  const storedUser = localStorage.getItem("currentUser");
  if (storedUser) {
    currentUser = JSON.parse(storedUser);
    await loadTasks();
    showDashboard();
  } else {
    showLoginPage();
  }
}

function setupEventListeners() {
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", function () {
      const tabName = this.dataset.tab;
      switchTab(tabName);
    });
  });

  document
    .getElementById("login-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleLogin();
    });

  document
    .getElementById("register-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleRegister();
    });

  document
    .getElementById("create-task-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleCreateTask();
    });

  document
    .getElementById("new-task-btn")
    .addEventListener("click", openCreateDialog);

  const statusButtons = document.querySelectorAll(".btn-status");
  statusButtons.forEach((btn) => {
    btn.addEventListener("click", function () {
      const status = this.dataset.status;
      setModalStatus(status);
    });
  });
}

async function apiCall(endpoint, method = "GET", data = null) {
  try {
    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);

    if (!response.ok) {
      let error;
      try {
        error = await response.json();
      } catch {
        throw new Error("Request failed");
      }
      throw new Error(error.error || "Request failed");
    }

    return await response.json();
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

async function loadTasks() {
  try {
    const dbTasks = await apiCall("/tasks");

    tasks = dbTasks
      .filter((t) => t.user_id === currentUser.id)
      .map((task) => ({
        id: task.id.toString(),
        title: task.title,
        description: task.description || "",
        status: statusMap[task.status] || "plan",
        user_id: task.user_id,
        deadline: task.deadline,
      }));

  } catch (error) {
    console.error("Hiba történt a feladatok betöltése során:", error);
    alert("Hiba történt a feladatok betöltése során. Kérjük próbálja újra.");
    tasks = [];
  }
}

async function handleLogin() {
  const email = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;

  try {
    const response = await apiCall("/login", "POST", { email, password });

    currentUser = {
      id: response.user.id,
      email: response.user.email,
    };

    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    await loadTasks();
    showDashboard();
  } catch (error) {
    alert("Helytelen email vagy jelszó");
  }
}

async function handleRegister() {
  const email = document.getElementById("register-username").value;
  const password = document.getElementById("register-password").value;

  try {
    await apiCall("/register", "POST", { email, password });

    alert("Sikeres regisztráció!");
    switchTab("login");

    document.getElementById("register-username").value = "";
    document.getElementById("register-password").value = "";
  } catch (error) {
    alert(error.message || "Regisztráció sikertelen!");
  }
}

function logout() {
  currentUser = null;
  tasks = [];
  selectedTask = null;
  localStorage.removeItem("currentUser");
  showLoginPage();
}

function switchTab(tabName) {
  const tabs = document.querySelectorAll(".tab");
  const forms = document.querySelectorAll(".auth-form");

  tabs.forEach((tab) => {
    if (tab.dataset.tab === tabName) {
      tab.classList.add("active");
    } else {
      tab.classList.remove("active");
    }
  });

  forms.forEach((form) => {
    if (form.id === `${tabName}-form`) {
      form.classList.add("active");
    } else {
      form.classList.remove("active");
    }
  });
}

function showLoginPage() {
  document.getElementById("login-page").classList.add("active");
  document.getElementById("dashboard").classList.remove("active");
}

function showDashboard() {
  document.getElementById("login-page").classList.remove("active");
  document.getElementById("dashboard").classList.add("active");

  document.getElementById("current-user-email").textContent =
    currentUser ? currentUser.email : "";

  renderDashboard();
}

function renderDashboard() {
  const planCount = tasks.filter((t) => t.status === "plan").length;
  const progressCount = tasks.filter((t) => t.status === "in-progress").length;
  const finishedCount = tasks.filter((t) => t.status === "finished").length;

  document.getElementById("plan-count").textContent = planCount;
  document.getElementById("progress-count").textContent = progressCount;
  document.getElementById("finished-count").textContent = finishedCount;

  const tasksList = document.getElementById("tasks-list");
  tasksList.innerHTML = "";

  if (tasks.length === 0) {
    tasksList.innerHTML =
      '<p style="color: #9ca3af; text-align: center; padding: 2rem;">Nincsenek feladatok</p>';
    return;
  }

  tasks.forEach((task) => {
    const taskItem = createTaskItem(task);
    taskItem.addEventListener("click", () => openTaskModal(task));
    tasksList.appendChild(taskItem);
  });
}

function createTaskItem(task) {
  const item = document.createElement("div");
  item.className = "task-item";

  const isFinished = task.status === "finished";

  item.innerHTML = `
    <div class="task-item-left">
        <div class="task-checkbox ${isFinished ? "checked" : ""}">
            ${
              isFinished
                ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
                : ""
            }
        </div>
        <div class="task-item-content">
            <div class="task-item-title">${task.title}</div>
            <div class="task-item-meta">
                <span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    Határidő: ${formatDate(task.deadline)}
                </span>
            </div>
        </div>
    </div>
    <div class="task-item-right">
        <span class="badge badge-${getTaskColor(task.status)}">${
    statusMap[task.status]
  }</span>
    </div>
  `;

  return item;
}

function getTaskColor(status) {
  const colors = {
    plan: "blue",
    "in-progress": "orange",
    finished: "green",
  };
  return colors[status] || "blue";
}

function openTaskModal(task) {
  selectedTask = task;
  editedDeadline = formatDateForInput(task.deadline);
  editedStatus = task.status;
  editedDescription = task.description || "";

  const modal = document.getElementById("task-modal");
  modal.classList.add("active");

  document.getElementById("modal-task-title").textContent = task.title;
  document.getElementById("modal-task-description").value = editedDescription;
  document.getElementById("modal-task-deadline").value = editedDeadline;

  const badge = document.getElementById("modal-task-badge");
  badge.textContent = statusMap[task.status];
  badge.className = `badge badge-${getTaskColor(task.status)}`;

  setModalStatus(task.status);
}

function closeTaskModal() {
  document.getElementById("task-modal").classList.remove("active");
  selectedTask = null;
}

function setModalStatus(status) {
  editedStatus = status;
  const buttons = document.querySelectorAll(".btn-status");
  buttons.forEach((btn) => {
    if (btn.dataset.status === status) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

async function confirmTaskChanges() {
  if (!selectedTask) return;

  const newDeadline = document.getElementById("modal-task-deadline").value;
  const newDescription = document.getElementById(
    "modal-task-description"
  ).value;

  try {
    const dbStatus = statusMap[editedStatus];

    await apiCall(`/tasks/${selectedTask.id}`, "PUT", {
      title: selectedTask.title,
      description: newDescription,
      status: dbStatus,
      deadline: new Date(newDeadline).toISOString(),
    });

    await loadTasks();
    showDashboard();
    closeTaskModal();
  } catch (error) {
    alert("Feladat frissítése sikertelen. Kérjük próbálja újra.");
  }
}

async function deleteTaskFromModal() {
  if (!selectedTask) return;

  if (confirm("Biztosan törli ezt a feladatot?")) {
    try {
      await apiCall(`/tasks/${selectedTask.id}`, "DELETE");
      await loadTasks();
      showDashboard();
      closeTaskModal();
    } catch (error) {
      alert("Feladat törlése sikertelen. Kérjük próbálja újra.");
    }
  }
}

function openCreateDialog() {
  document.getElementById("create-modal").classList.add("active");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById("create-task-deadline").value = formatDateForInput(
    tomorrow.toISOString()
  );
}

function closeCreateDialog() {
  document.getElementById("create-modal").classList.remove("active");
  document.getElementById("create-task-form").reset();
}

async function handleCreateTask() {
  const title = document.getElementById("create-task-title").value;
  const description = document.getElementById(
    "create-task-description"
  ).value;
  const deadline = document.getElementById("create-task-deadline").value;

  try {
    await apiCall("/tasks", "POST", {
      title,
      description,
      user_id: currentUser.id,
      deadline: new Date(deadline).toISOString(),
    });

    await loadTasks();
    showDashboard();
    closeCreateDialog();
  } catch (error) {
    alert("Feladat létrehozása sikertelen. Kérjük próbálja újra.");
  }
}

function formatDate(dateString) {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("hu-HU", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateForInput(dateString) {
  const date = new Date(dateString);
  return date.toISOString().split("T")[0];
}