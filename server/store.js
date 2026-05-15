import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { defaultPeriod } from "./date-utils.js";
import { migrateTasks } from "./migrate-task.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.join(__dirname, "..", "data", "store.json");

const EMPTY_STORE = {
  tasks: [],
  period: null,
};

async function ensureDataDir() {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
}

export async function readStore() {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      period:
        parsed.period?.start && parsed.period?.end ? parsed.period : null,
    };
  } catch (err) {
    if (err.code === "ENOENT") return { ...EMPTY_STORE };
    throw err;
  }
}

export async function writeStore(data) {
  await ensureDataDir();
  const payload = {
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    period: data.period ?? null,
  };
  await fs.writeFile(STORE_PATH, JSON.stringify(payload, null, 2), "utf-8");
  return payload;
}

export async function getTasks() {
  const store = await readStore();
  const tasks = migrateTasks(store.tasks);
  if (tasks.length > 0 && JSON.stringify(tasks) !== JSON.stringify(store.tasks)) {
    await writeStore({ ...store, tasks });
  }
  return tasks;
}

export async function saveTasks(tasks) {
  const store = await readStore();
  const migrated = migrateTasks(tasks);
  return writeStore({ ...store, tasks: migrated });
}

export async function getPeriod() {
  const store = await readStore();
  return store.period ?? defaultPeriod();
}

export async function savePeriod(period) {
  const store = await readStore();
  return writeStore({ ...store, period });
}
