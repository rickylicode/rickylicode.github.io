import { readFile, readdir, writeFile } from "node:fs/promises";

const zone = "America/Los_Angeles";
const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
const value = (type) => parts.find((part) => part.type === type)?.value;
const cutoff = process.env.RELEASE_CUTOFF || `${value("year")}-${value("month")}-${value("day")}`;
const publicDays = JSON.parse(await readFile("data/days.json", "utf8"));
const publicEnglish = JSON.parse(await readFile("data/days.en.json", "utf8"));
let released = [];
let releasedEnglish = [];

try {
  const allFiles = await readdir("releases/released");
  const files = allFiles.filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file));
  const englishFiles = allFiles.filter((file) => /^\d{4}-\d{2}-\d{2}\.en\.json$/.test(file));
  released = await Promise.all(files.map(async (file) => JSON.parse(await readFile(`releases/released/${file}`, "utf8"))));
  releasedEnglish = await Promise.all(englishFiles.map(async (file) => JSON.parse(await readFile(`releases/released/${file}`, "utf8"))));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const byDate = new Map([...publicDays, ...released].filter((day) => day.date <= cutoff).map((day) => [day.date, day]));
const output = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
const englishByDate = new Map([...publicEnglish, ...releasedEnglish].filter((day) => day.date <= cutoff).map((day) => [day.date, day]));
const englishOutput = [...englishByDate.values()].filter((day) => byDate.has(day.date)).sort((a, b) => a.date.localeCompare(b.date));

if (output.some((day) => day.date > cutoff)) throw new Error("Future content entered public output");
if (englishOutput.some((day) => day.date > cutoff)) throw new Error("Future English content entered public output");
if (englishOutput.length !== output.length) throw new Error("Every public page must have an English translation");
await writeFile("data/days.json", `${JSON.stringify(output, null, 2)}\n`);
await writeFile("data/days.en.json", `${JSON.stringify(englishOutput, null, 2)}\n`);
console.log(`Published through ${cutoff}: ${output.length} pages.`);
