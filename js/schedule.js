import {
  eachDay,
  monthSpans,
  dayLabel,
  clampTaskToPeriod,
  offsetDays,
  daysBetween,
  formatDisplayRange,
  toISODate,
} from "./date-utils.js";
import { tasksInPeriod } from "./tasks.js";
import { hasActualDates } from "./task-model.js";

const DAY_WIDTH = 32;

function appendBar(cells, phase, variant, color, periodStart, periodEnd) {
  if (!phase?.startDate || !phase?.endDate) return;

  const clamped = clampTaskToPeriod(
    phase.startDate,
    phase.endDate,
    periodStart,
    periodEnd
  );
  if (!clamped) return;

  const startOffset = offsetDays(periodStart, clamped.start);
  const duration = daysBetween(clamped.start, clamped.end);
  const bar = document.createElement("div");
  bar.className = `schedule__bar schedule__bar--${variant}`;
  bar.style.left = `${startOffset * DAY_WIDTH}px`;
  bar.style.width = `${Math.max(duration * DAY_WIDTH - 4, 4)}px`;
  bar.style.setProperty("--bar-color", color);

  if (variant === "actual") {
    const progressFill = document.createElement("div");
    progressFill.className = "schedule__bar-progress";
    progressFill.style.width = `${phase.progress ?? 0}%`;
    bar.appendChild(progressFill);
  }

  const barLabel = document.createElement("span");
  barLabel.className = "schedule__bar-label";
  if (variant === "plan") {
    barLabel.textContent = "계획";
  } else {
    const progress = phase.progress ?? 0;
    barLabel.textContent = progress > 0 ? `실적 ${progress}%` : "실적";
  }
  bar.appendChild(barLabel);

  cells.appendChild(bar);
}

export function renderSchedule(headerEl, bodyEl, rangeLabelEl, periodStart, periodEnd) {
  const days = eachDay(periodStart, periodEnd);
  const months = monthSpans(days);
  const totalDays = days.length;

  rangeLabelEl.textContent = formatDisplayRange(periodStart, periodEnd);

  headerEl.innerHTML = "";
  bodyEl.innerHTML = "";

  const labelCol = document.createElement("div");
  labelCol.className = "schedule__header-label";
  labelCol.textContent = "작업";
  headerEl.appendChild(labelCol);

  const timeline = document.createElement("div");
  timeline.className = "schedule__timeline";

  const monthsRow = document.createElement("div");
  monthsRow.className = "schedule__months";
  for (const month of months) {
    const cell = document.createElement("div");
    cell.className = "schedule__month";
    cell.style.width = `${month.count * DAY_WIDTH}px`;
    cell.textContent = month.label;
    monthsRow.appendChild(cell);
  }

  const daysRow = document.createElement("div");
  daysRow.className = "schedule__days";
  for (const day of days) {
    const cell = document.createElement("div");
    cell.className = "schedule__day";
    if (day.isWeekend) cell.classList.add("schedule__day--weekend");
    if (day.isToday) cell.classList.add("schedule__day--today");
    cell.innerHTML = `
      <span class="schedule__day-num">${day.date.getDate()}</span>
      <span class="schedule__day-dow">${dayLabel(day.date)}</span>
    `;
    daysRow.appendChild(cell);
  }

  timeline.appendChild(monthsRow);
  timeline.appendChild(daysRow);
  headerEl.appendChild(timeline);

  const visibleTasks = tasksInPeriod(periodStart, periodEnd);

  if (visibleTasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "schedule__empty";
    empty.textContent = "선택한 기간에 표시할 작업이 없습니다.";
    bodyEl.appendChild(empty);
    return;
  }

  const todayOffset = offsetDays(periodStart, toISODate(new Date()));
  const showTodayLine = todayOffset >= 0 && todayOffset < totalDays;

  for (const task of visibleTasks) {
    const row = document.createElement("div");
    row.className = "schedule__row schedule__row--dual";
    row.dataset.id = task.id;

    const label = document.createElement("div");
    label.className = "schedule__row-label";
    label.innerHTML = `
      <span class="schedule__row-name">${escapeHtml(task.name)}</span>
      <span class="schedule__row-legend">
        <span class="schedule__row-legend-item schedule__row-legend-item--plan">계획</span>
        ${hasActualDates(task.actual) ? '<span class="schedule__row-legend-item schedule__row-legend-item--actual">실적</span>' : ""}
      </span>
    `;
    row.appendChild(label);

    const cells = document.createElement("div");
    cells.className = "schedule__row-cells";
    cells.style.width = `${totalDays * DAY_WIDTH}px`;

    for (const day of days) {
      const cell = document.createElement("div");
      cell.className = "schedule__grid-cell";
      if (day.isWeekend) cell.classList.add("schedule__grid-cell--weekend");
      if (day.isToday) cell.classList.add("schedule__grid-cell--today");
      cells.appendChild(cell);
    }

    appendBar(cells, task.plan, "plan", task.color, periodStart, periodEnd);
    if (hasActualDates(task.actual)) {
      appendBar(cells, task.actual, "actual", task.color, periodStart, periodEnd);
    }

    if (showTodayLine) {
      const line = document.createElement("div");
      line.className = "schedule__today-line";
      line.style.left = `${todayOffset * DAY_WIDTH + DAY_WIDTH / 2}px`;
      cells.appendChild(line);
    }

    row.appendChild(cells);
    bodyEl.appendChild(row);
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
