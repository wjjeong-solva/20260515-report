const DEFAULT_COLOR = "#5b8def";

export function emptyActual() {
  return { startDate: null, endDate: null, progress: 0 };
}

function normalizeActual(actual) {
  if (!actual || typeof actual !== "object") {
    return emptyActual();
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

export function normalizeTask(task) {
  if (!task || typeof task !== "object") {
    throw new Error("유효하지 않은 작업 데이터입니다.");
  }

  if (task.plan?.startDate && task.plan?.endDate) {
    return {
      id: String(task.id),
      name: String(task.name ?? "").trim(),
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
      id: String(task.id),
      name: String(task.name ?? "").trim(),
      color: task.color ?? DEFAULT_COLOR,
      plan: {
        startDate: task.startDate,
        endDate: task.endDate,
      },
      actual: emptyActual(),
      createdAt: task.createdAt ?? Date.now(),
    };
  }

  throw new Error(`작업 "${task.name ?? task.id}"의 계획 일정이 없습니다.`);
}

export function phaseInPeriod(phase, periodStart, periodEnd) {
  if (!phase?.startDate || !phase?.endDate) return false;
  return phase.startDate <= periodEnd && phase.endDate >= periodStart;
}

export function taskInPeriod(task, periodStart, periodEnd) {
  return (
    phaseInPeriod(task.plan, periodStart, periodEnd) ||
    phaseInPeriod(task.actual, periodStart, periodEnd)
  );
}

export function hasActualDates(actual) {
  return Boolean(actual?.startDate && actual?.endDate);
}

export function formatPhaseSummary(phase, emptyLabel = "미등록") {
  if (!phase?.startDate || !phase?.endDate) return emptyLabel;
  return `${phase.startDate} ~ ${phase.endDate} (${phase.progress ?? 0}%)`;
}
