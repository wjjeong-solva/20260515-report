const DEFAULT_COLOR = "#5b8def";

export function migrateTask(task) {
  if (!task || typeof task !== "object") return null;

  if (task.plan?.startDate && task.plan?.endDate) {
    return {
      id: task.id,
      name: task.name,
      color: task.color ?? DEFAULT_COLOR,
      plan: {
        startDate: task.plan.startDate,
        endDate: task.plan.endDate,
      },
      actual: normalizeActual(task.actual),
      createdAt: task.createdAt ?? Date.now(),
    };
  }

  if (task.startDate && task.endDate) {
    return {
      id: task.id,
      name: task.name,
      color: task.color ?? DEFAULT_COLOR,
      plan: {
        startDate: task.startDate,
        endDate: task.endDate,
      },
      actual: { startDate: null, endDate: null, progress: 0 },
      createdAt: task.createdAt ?? Date.now(),
    };
  }

  return null;
}

function normalizeActual(actual) {
  if (!actual || typeof actual !== "object") {
    return { startDate: null, endDate: null, progress: 0 };
  }

  const startDate = actual.startDate || null;
  const endDate = actual.endDate || null;
  const progress = clampProgress(actual.progress);

  return { startDate, endDate, progress };
}

function clampProgress(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function migrateTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks.map(migrateTask).filter(Boolean);
}
