import { defaultPeriodStart, defaultPeriodEnd, toISODate } from "./date-utils.js";
import {
  loadTasks,
  saveTasks,
  loadPeriod,
  savePeriod,
  resetPeriodOnServer,
} from "./storage.js";
import {
  initTasks,
  createTask,
  updateTask,
  deleteTask,
  getTaskById,
  setSelectedId,
  renderTaskList,
  TASK_COLORS,
} from "./tasks.js";
import { renderSchedule } from "./schedule.js";
import { hasActualDates, emptyActual } from "./task-model.js";

const els = {
  periodStart: document.getElementById("periodStart"),
  periodEnd: document.getElementById("periodEnd"),
  searchPeriodForm: document.getElementById("searchPeriodForm"),
  resetPeriodBtn: document.getElementById("resetPeriodBtn"),
  taskList: document.getElementById("taskList"),
  taskListEmpty: document.getElementById("taskListEmpty"),
  addTaskBtn: document.getElementById("addTaskBtn"),
  scheduleHeader: document.getElementById("scheduleHeader"),
  scheduleBody: document.getElementById("scheduleBody"),
  scheduleRangeLabel: document.getElementById("scheduleRangeLabel"),
  taskModal: document.getElementById("taskModal"),
  taskForm: document.getElementById("taskForm"),
  taskModalTitle: document.getElementById("taskModalTitle"),
  taskId: document.getElementById("taskId"),
  taskName: document.getElementById("taskName"),
  planStart: document.getElementById("planStart"),
  planEnd: document.getElementById("planEnd"),
  hasActual: document.getElementById("hasActual"),
  actualFields: document.getElementById("actualFields"),
  actualStart: document.getElementById("actualStart"),
  actualEnd: document.getElementById("actualEnd"),
  actualProgress: document.getElementById("actualProgress"),
  actualProgressValue: document.getElementById("actualProgressValue"),
  colorPicker: document.getElementById("colorPicker"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelModalBtn: document.getElementById("cancelModalBtn"),
};

let period = {
  start: defaultPeriodStart(),
  end: defaultPeriodEnd(),
};
let selectedColor = TASK_COLORS[0];

function refresh() {
  renderTaskList(els.taskList, els.taskListEmpty, period.start, period.end);
  renderSchedule(
    els.scheduleHeader,
    els.scheduleBody,
    els.scheduleRangeLabel,
    period.start,
    period.end
  );
}

function applyPeriodToInputs() {
  els.periodStart.value = period.start;
  els.periodEnd.value = period.end;
}

async function persistPeriod() {
  await savePeriod(period);
}

async function setPeriod(start, end) {
  if (start > end) {
    alert("시작일은 종료일보다 이전이어야 합니다.");
    return false;
  }
  period = { start, end };
  await persistPeriod();
  applyPeriodToInputs();
  refresh();
  return true;
}

async function resetPeriodToDefault() {
  const fromServer = await resetPeriodOnServer();
  if (fromServer) {
    period = fromServer;
  } else {
    period = {
      start: defaultPeriodStart(),
      end: defaultPeriodEnd(),
    };
    await persistPeriod();
  }
  applyPeriodToInputs();
  refresh();
}

function buildColorPicker() {
  els.colorPicker.innerHTML = "";
  for (const color of TASK_COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-picker__swatch";
    btn.style.background = color;
    btn.dataset.color = color;
    btn.setAttribute("aria-label", `색상 ${color}`);
    if (color === selectedColor) btn.classList.add("is-selected");
    btn.addEventListener("click", () => {
      selectedColor = color;
      els.colorPicker.querySelectorAll(".color-picker__swatch").forEach((s) => {
        s.classList.toggle("is-selected", s.dataset.color === color);
      });
    });
    els.colorPicker.appendChild(btn);
  }
}

function setActualFieldsVisible(visible) {
  els.actualFields.hidden = !visible;
  els.actualStart.required = visible;
  els.actualEnd.required = visible;
}

function readFormPayload() {
  const planStart = els.planStart.value;
  const planEnd = els.planEnd.value;

  if (!planStart || !planEnd) {
    alert("계획 일정을 입력하세요.");
    return null;
  }
  if (planStart > planEnd) {
    alert("계획 시작일은 종료일보다 이전이어야 합니다.");
    return null;
  }

  let actual = emptyActual();
  if (els.hasActual.checked) {
    const actualStart = els.actualStart.value;
    const actualEnd = els.actualEnd.value;
    const actualProgress = Number(els.actualProgress.value);

    if (!actualStart || !actualEnd) {
      alert("실적 일정을 등록하려면 시작일과 종료일을 모두 입력하세요.");
      return null;
    }
    if (actualStart > actualEnd) {
      alert("실적 시작일은 종료일보다 이전이어야 합니다.");
      return null;
    }
    actual = {
      startDate: actualStart,
      endDate: actualEnd,
      progress: actualProgress,
    };
  }

  return {
    name: els.taskName.value,
    color: selectedColor,
    plan: {
      startDate: planStart,
      endDate: planEnd,
    },
    actual,
  };
}

function openModal(mode, task = null) {
  els.taskModalTitle.textContent = mode === "edit" ? "작업 수정" : "작업 추가";
  els.taskId.value = task?.id ?? "";
  els.taskName.value = task?.name ?? "";

  const today = toISODate(new Date());
  const plan = task?.plan ?? {
    startDate: today,
    endDate: today,
  };
  els.planStart.value = plan.startDate;
  els.planEnd.value = plan.endDate;

  const hasActual = task ? hasActualDates(task.actual) : false;
  els.hasActual.checked = hasActual;
  setActualFieldsVisible(hasActual);

  if (hasActual) {
    els.actualStart.value = task.actual.startDate;
    els.actualEnd.value = task.actual.endDate;
    els.actualProgress.value = task.actual.progress ?? 0;
    els.actualProgressValue.textContent = `${task.actual.progress ?? 0}%`;
  } else {
    els.actualStart.value = "";
    els.actualEnd.value = "";
    els.actualProgress.value = 0;
    els.actualProgressValue.textContent = "0%";
  }

  selectedColor = task?.color ?? TASK_COLORS[0];
  buildColorPicker();
  els.taskModal.showModal();
  els.taskName.focus();
}

function closeModal() {
  els.taskModal.close();
  els.taskForm.reset();
  setActualFieldsVisible(false);
}

function bindEvents() {
  els.actualProgress.addEventListener("input", () => {
    els.actualProgressValue.textContent = `${els.actualProgress.value}%`;
  });

  els.hasActual.addEventListener("change", () => {
    setActualFieldsVisible(els.hasActual.checked);
    if (els.hasActual.checked && !els.actualStart.value) {
      els.actualStart.value = els.planStart.value;
      els.actualEnd.value = els.planEnd.value;
    }
  });

  els.searchPeriodForm.addEventListener("submit", (e) => {
    e.preventDefault();
    setPeriod(els.periodStart.value, els.periodEnd.value);
  });

  els.resetPeriodBtn.addEventListener("click", () => {
    resetPeriodToDefault();
  });

  els.addTaskBtn.addEventListener("click", () => openModal("add"));
  els.closeModalBtn.addEventListener("click", closeModal);
  els.cancelModalBtn.addEventListener("click", closeModal);

  els.taskModal.addEventListener("click", (e) => {
    if (e.target === els.taskModal) closeModal();
  });

  els.taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const payload = readFormPayload();
    if (!payload) return;

    const id = els.taskId.value;
    if (id) {
      updateTask(id, payload);
    } else {
      createTask(payload);
    }
    closeModal();
  });

  els.taskList.addEventListener("task-edit", (e) => {
    const task = getTaskById(e.detail.id);
    if (task) openModal("edit", task);
  });

  els.taskList.addEventListener("task-delete", (e) => {
    const task = getTaskById(e.detail.id);
    if (!task) return;
    if (confirm(`"${task.name}" 작업을 삭제할까요?`)) {
      deleteTask(e.detail.id);
    }
  });

  els.taskList.addEventListener("task-select", (e) => {
    setSelectedId(e.detail.id);
    refresh();
  });
}

async function bootstrap() {
  const [tasks, savedPeriod] = await Promise.all([loadTasks(), loadPeriod()]);

  if (savedPeriod) {
    period = savedPeriod;
  }

  initTasks(tasks, async (nextTasks) => {
    const saved = await saveTasks(nextTasks);
    refresh();
    return saved;
  });

  applyPeriodToInputs();
  buildColorPicker();
  bindEvents();
  refresh();
}

bootstrap().catch((err) => {
  console.error(err);
  alert("앱을 불러오지 못했습니다. npm start로 서버를 실행했는지 확인하세요.");
});
