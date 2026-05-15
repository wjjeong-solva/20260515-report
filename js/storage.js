import { normalizeTask } from "./task-model.js";

const API_BASE = "/api";
const TASKS_KEY = "wbs_tasks";
const PERIOD_KEY = "wbs_period";

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks
    .map((task) => {
      try {
        return normalizeTask(task);
      } catch (err) {
        console.warn("작업 정규화 실패, 건너뜀:", task?.id, err.message);
        return null;
      }
    })
    .filter(Boolean);
}

function isNetworkError(err) {
  return (
    err instanceof TypeError ||
    err?.message === "Failed to fetch" ||
    /network|fetch/i.test(err?.message ?? "")
  );
}

async function apiRequest(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
    });
  } catch (err) {
    const networkErr = new Error(
      "서버에 연결할 수 없습니다. npm start로 서버를 실행했는지 확인하세요."
    );
    networkErr.cause = err;
    networkErr.isNetworkError = true;
    throw networkErr;
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      body.error ||
      (res.status === 400
        ? "서버가 작업 데이터를 거부했습니다. 서버를 재시작(npm start)한 뒤 다시 시도하세요."
        : `요청 실패 (${res.status})`);
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return null;
  return res.json();
}

export async function loadTasks() {
  const local = normalizeTasks(readLocal(TASKS_KEY, []));

  try {
    const fromServer = await apiRequest(`${API_BASE}/tasks`);
    const serverTasks = normalizeTasks(fromServer);
    const merged = mergeTasks(serverTasks, local);
    writeLocal(TASKS_KEY, merged);
    return merged;
  } catch {
    writeLocal(TASKS_KEY, local);
    return local;
  }
}

function hasActualData(actual) {
  return Boolean(actual?.startDate && actual?.endDate);
}

/** 서버·로컬 중 실적이 있는 쪽을 우선 병합 */
function mergeTasks(serverTasks, localTasks) {
  const byId = new Map(serverTasks.map((t) => [t.id, t]));

  for (const localTask of localTasks) {
    const serverTask = byId.get(localTask.id);
    if (!serverTask) {
      byId.set(localTask.id, localTask);
      continue;
    }

    const localHasActual = hasActualData(localTask.actual);
    const serverHasActual = hasActualData(serverTask.actual);

    if (localHasActual && !serverHasActual) {
      byId.set(localTask.id, {
        ...serverTask,
        actual: localTask.actual,
        name: localTask.name,
        color: localTask.color,
        plan: localTask.plan,
      });
    }
  }

  return [...byId.values()];
}

export async function saveTasks(tasks) {
  const normalized = normalizeTasks(tasks);
  writeLocal(TASKS_KEY, normalized);

  try {
    const saved = await apiRequest(`${API_BASE}/tasks`, {
      method: "PUT",
      body: JSON.stringify({ tasks: normalized }),
    });

    const persisted = normalizeTasks(saved ?? normalized);
    writeLocal(TASKS_KEY, persisted);
    return persisted;
  } catch (err) {
    if (err.isNetworkError || isNetworkError(err)) {
      console.warn("서버 미연결 — localStorage에만 저장했습니다.");
      return normalized;
    }
    throw err;
  }
}

export async function loadPeriod() {
  try {
    const period = await apiRequest(`${API_BASE}/period`);
    if (period?.start && period?.end) {
      writeLocal(PERIOD_KEY, period);
      return period;
    }
    return null;
  } catch {
    const local = readLocal(PERIOD_KEY, null);
    return local?.start && local?.end ? local : null;
  }
}

export async function savePeriod(period) {
  writeLocal(PERIOD_KEY, period);
  await apiRequest(`${API_BASE}/period`, {
    method: "PUT",
    body: JSON.stringify(period),
  });
}

export async function resetPeriodOnServer() {
  try {
    const period = await apiRequest(`${API_BASE}/period/reset`, {
      method: "POST",
    });
    writeLocal(PERIOD_KEY, period);
    return period;
  } catch {
    return null;
  }
}
