import { formatShortRange } from "./date-utils.js";
import {
  normalizeTask,
  taskInPeriod,
  hasActualDates,
  emptyActual,
} from "./task-model.js";

export const TASK_COLORS = [
  "#5b8def",
  "#4ecb8d",
  "#f5a623",
  "#ef5b6b",
  "#a78bfa",
  "#38bdf8",
  "#f472b6",
  "#94a3b8",
];

let tasks = [];
let selectedId = null;
let onChange = null;

export function initTasks(initialTasks, changeCallback) {
  tasks = initialTasks.map(normalizeTask);
  onChange = changeCallback;
}

export function getTasks() {
  return tasks;
}

export function getSelectedId() {
  return selectedId;
}

export function setSelectedId(id) {
  selectedId = id;
}

export function createTask(data) {
  const task = normalizeTask({
    id: crypto.randomUUID(),
    name: data.name.trim(),
    color: data.color ?? TASK_COLORS[0],
    plan: data.plan,
    actual: data.actual ?? emptyActual(),
    createdAt: Date.now(),
  });
  tasks.push(task);
  notify();
  return task;
}

export function updateTask(id, data) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;
  tasks[index] = normalizeTask({
    ...tasks[index],
    name: data.name.trim(),
    color: data.color ?? tasks[index].color,
    plan: data.plan,
    actual: data.actual ?? emptyActual(),
  });
  notify();
  return tasks[index];
}

export function deleteTask(id) {
  const before = tasks.length;
  tasks = tasks.filter((t) => t.id !== id);
  if (selectedId === id) selectedId = null;
  if (tasks.length !== before) notify();
}

export function getTaskById(id) {
  return tasks.find((t) => t.id === id) ?? null;
}

async function notify() {
  if (!onChange) return;

  try {
    const saved = await onChange(tasks);
    if (Array.isArray(saved)) {
      tasks = saved.map(normalizeTask);
    }
  } catch (err) {
    console.error("저장 중 오류:", err);
    const hint =
      err.status === 400
        ? "\n\n터미널에서 서버를 중지한 뒤 npm start 로 다시 실행해 주세요."
        : "";
    alert(`데이터 저장에 실패했습니다.\n${err.message}${hint}`);
  }
}

export function tasksInPeriod(periodStart, periodEnd) {
  return tasks.filter((task) => taskInPeriod(task, periodStart, periodEnd));
}

export function renderTaskList(container, emptyEl, periodStart, periodEnd) {
  const visible = tasksInPeriod(periodStart, periodEnd);
  container.innerHTML = "";

  emptyEl.classList.toggle("is-hidden", visible.length > 0);

  for (const task of visible) {
    const el = document.createElement("article");
    el.className = "task-item" + (task.id === selectedId ? " is-active" : "");
    el.role = "listitem";
    el.dataset.id = task.id;

    const actualText = hasActualDates(task.actual)
      ? `${formatShortRange(task.actual.startDate, task.actual.endDate)} · ${task.actual.progress}%`
      : "미등록";

    el.innerHTML = `
      <span class="task-item__swatch" style="background:${task.color}"></span>
      <div class="task-item__body">
        <div class="task-item__name">${escapeHtml(task.name)}</div>
        <div class="task-item__phase task-item__phase--plan">
          <span class="task-item__phase-tag">계획</span>
          ${formatShortRange(task.plan.startDate, task.plan.endDate)}
        </div>
        <div class="task-item__phase task-item__phase--actual">
          <span class="task-item__phase-tag">실적</span>
          ${escapeHtml(actualText)}
        </div>
      </div>
      <div class="task-item__actions">
        <button type="button" class="task-item__btn" data-action="edit" aria-label="수정">✎</button>
        <button type="button" class="task-item__btn task-item__btn--delete" data-action="delete" aria-label="삭제">✕</button>
      </div>
    `;

    el.addEventListener("click", (e) => {
      const action = e.target.closest("[data-action]")?.dataset.action;
      if (action === "edit") {
        e.stopPropagation();
        container.dispatchEvent(new CustomEvent("task-edit", { detail: { id: task.id } }));
        return;
      }
      if (action === "delete") {
        e.stopPropagation();
        container.dispatchEvent(new CustomEvent("task-delete", { detail: { id: task.id } }));
        return;
      }
      container.dispatchEvent(new CustomEvent("task-select", { detail: { id: task.id } }));
    });

    container.appendChild(el);
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
