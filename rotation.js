// @ts-nocheck
require("dotenv").config();
const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

const ROTATION = [
  {
    emoji: "🌿",
    title: "Eden Ambrossia",
  },
  {
    emoji: "🌪️",
    title: "Suslanger Storms",
  },
  {
    emoji: "🐍",
    title: "Uro Boros",
  },
];

const START_DATE = "2026-12-25";
const TIMEZONE = "Asia/Jerusalem";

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

async function main() {
  if (!WEBHOOK_URL) {
    throw new Error("Missing DISCORD_WEBHOOK_URL secret");
  }

  const today = getLocalDate();
  const daysPassed = getDayNumber(today) - getDayNumber(START_DATE);

  if (daysPassed < 0) {
    throw new Error("Current date is before rotation start date");
  }

  const index = daysPassed % ROTATION.length;
  const item = ROTATION[index];

  const message = {
    content: `**Today's Hirkalla quest is -**\n${item.emoji} ${item.title}`,
  };

  const response = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    throw new Error(`Discord error: ${response.status}`);
  }

  console.log(`Successfully posted: ${item.title}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
