import { Router } from "express";
import {
  getTasks,
  saveTasks,
  getPeriod,
  savePeriod,
} from "./store.js";
import { defaultPeriod } from "./date-utils.js";
import { migrateTask } from "./migrate-task.js";

const router = Router();

function isValidPeriod(period) {
  return (
    period &&
    typeof period.start === "string" &&
    typeof period.end === "string" &&
    period.start <= period.end
  );
}

function isValidPlan(plan) {
  return (
    plan &&
    typeof plan.startDate === "string" &&
    typeof plan.endDate === "string" &&
    plan.startDate <= plan.endDate
  );
}

function isValidActual(actual) {
  if (!actual || typeof actual !== "object") return true;
  const { startDate, endDate } = actual;

  if (!startDate && !endDate) return true;

  if (
    typeof startDate !== "string" ||
    typeof endDate !== "string" ||
    startDate > endDate
  ) {
    return false;
  }

  const progress = Number(actual.progress);
  return Number.isFinite(progress) && progress >= 0 && progress <= 100;
}

function isValidTask(task) {
  const migrated = migrateTask(task);
  if (!migrated) return false;

  return (
    typeof migrated.id === "string" &&
    typeof migrated.name === "string" &&
    migrated.name.trim().length > 0 &&
    isValidPlan(migrated.plan) &&
    isValidActual(migrated.actual)
  );
}

router.get("/tasks", async (_req, res, next) => {
  try {
    const tasks = await getTasks();
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

router.put("/tasks", async (req, res, next) => {
  try {
    const { tasks } = req.body;
    if (!Array.isArray(tasks)) {
      res.status(400).json({ error: "작업 목록 형식이 올바르지 않습니다." });
      return;
    }

    const invalid = tasks.filter((task) => !isValidTask(task));
    if (invalid.length > 0) {
      res.status(400).json({
        error: "유효하지 않은 작업 데이터입니다.",
        invalidIds: invalid.map((t) => t?.id).filter(Boolean),
      });
      return;
    }

    const migrated = tasks.map(migrateTask).filter(Boolean);
    await saveTasks(migrated);
    res.json(migrated);
  } catch (err) {
    next(err);
  }
});

router.get("/period", async (_req, res, next) => {
  try {
    const period = await getPeriod();
    res.json(period);
  } catch (err) {
    next(err);
  }
});

router.put("/period", async (req, res, next) => {
  try {
    const period = req.body;
    if (!isValidPeriod(period)) {
      res.status(400).json({ error: "유효하지 않은 검색 기간입니다." });
      return;
    }
    await savePeriod(period);
    res.json(period);
  } catch (err) {
    next(err);
  }
});

router.post("/period/reset", async (_req, res, next) => {
  try {
    const period = defaultPeriod();
    await savePeriod(period);
    res.json(period);
  } catch (err) {
    next(err);
  }
});

export default router;
