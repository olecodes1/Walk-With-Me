import { PLAN_MONTHS, PLAN_DAYS, PLAN_META } from "../src/data/readingPlan.js";

const expectedLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const errors = [];

if (PLAN_MONTHS.length !== 12) errors.push(`Expected 12 months, found ${PLAN_MONTHS.length}.`);

PLAN_MONTHS.forEach((month, index) => {
  const expectedMonth = index + 1;
  if (month.month !== expectedMonth) errors.push(`Month order is wrong at position ${expectedMonth}.`);
  if (month.days.length !== expectedLengths[index]) {
    errors.push(`${month.name}: expected ${expectedLengths[index]} days, found ${month.days.length}.`);
  }
  if (!month.header || month.header.trim().length < 10) errors.push(`${month.name}: missing header sentence.`);
  month.days.forEach((day, dayIndex) => {
    if (day.day !== dayIndex + 1) errors.push(`${month.name}: day order is wrong at ${day.day}.`);
    if (day.references.length === 0) errors.push(`${month.name} ${day.day}: no references.`);
    day.references.forEach((ref) => {
      if (!ref.reference || ref.reference.length < 3) errors.push(`${month.name} ${day.day}: empty reference.`);
    });
  });
});

if (PLAN_DAYS.length !== PLAN_META.totalDays) {
  errors.push(`Expected ${PLAN_META.totalDays} total days, found ${PLAN_DAYS.length}.`);
}

PLAN_DAYS.forEach((day, index) => {
  if (day.dayNumber !== index + 1) errors.push(`Day numbers are not sequential at position ${index + 1}.`);
});

if (PLAN_DAYS[0]?.reading !== "John 1–2") errors.push("Day 1 should be John 1–2.");
if (PLAN_DAYS[124]?.reading !== "Proverbs 19–21") errors.push("Day 125 (5 May) should be Proverbs 19–21.");
if (PLAN_DAYS[364]?.reading !== "Revelation 19–22") errors.push("Day 365 should be Revelation 19–22.");

if (errors.length > 0) {
  console.error("Reading plan check failed:");
  errors.forEach((message) => console.error(` - ${message}`));
  process.exit(1);
}

const totalReferences = PLAN_DAYS.reduce((sum, day) => sum + day.references.length, 0);
console.log(
  `Reading plan OK: ${PLAN_MONTHS.length} months, ${PLAN_DAYS.length} days, ${totalReferences} references.`
);
PLAN_MONTHS.forEach((month) => console.log(`  ${month.name.padEnd(10)} ${month.days.length} days`));
