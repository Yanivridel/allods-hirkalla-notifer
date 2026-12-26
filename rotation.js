// @ts-nocheck

require("dotenv").config();

const fs = require("fs");
const { execFileSync } = require("child_process");

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

const ROTATION = [
  { emoji: "🌿", title: "Eden Ambrosia" },
  { emoji: "🌪️", title: "Suslanger Storm" },
  { emoji: "🐍", title: "Uro Boros" },
];

const START_DATE = "2026-12-25";
const TIMEZONE = "Asia/Jerusalem";
const STATE_FILE = "last-sent.json";

function getLocalDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getDayNumber(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

function claimToday(today) {
  const state = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));

  if (state.lastSentDate === today) {
    console.log(`Already claimed for ${today}. Skipping.`);
    return false;
  }

  // Save the claim before sending, to prevent duplicate messages.
  fs.writeFileSync(
    STATE_FILE,
    JSON.stringify({ lastSentDate: today }, null, 2) + "\n",
  );

  // Persist the claim in GitHub before sending the Discord message.
  execFileSync("git", ["config", "user.name", "github-actions[bot]"]);
  execFileSync("git", [
    "config",
    "user.email",
    "41898282+github-actions[bot]@users.noreply.github.com",
  ]);
  execFileSync("git", ["add", STATE_FILE]);
  execFileSync("git", ["commit", "-m", `Claim daily rotation for ${today}`]);
  execFileSync("git", ["push"]);

  return true;
}

async function main() {
  if (!WEBHOOK_URL) {
    throw new Error("Missing DISCORD_WEBHOOK_URL");
  }

  const today = getLocalDate();
  const daysPassed = getDayNumber(today) - getDayNumber(START_DATE);

  if (daysPassed < 0) {
    throw new Error("Current date is before rotation start date");
  }

  const index = daysPassed % ROTATION.length;
  const item = ROTATION[index];

  // Local runs use your test webhook and don't modify GitHub's state.
  if (process.env.GITHUB_ACTIONS === "true") {
    if (!claimToday(today)) return;
  }

  const message = {
    content: `**Today's Hirkalla quest is -**\n\n${item.emoji} ${item.title}`,
  };

  const response = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    throw new Error(
      `Discord error: ${response.status} ${await response.text()}`,
    );
  }

  console.log(`Successfully posted: ${item.title}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
