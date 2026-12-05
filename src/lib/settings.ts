import { prisma } from "./prisma";

export const SETTING_KEYS = ["siteName", "supportEmail", "labName", "generatorEnabled"] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export async function getSetting(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function generatorEnabled() {
  const value = (await getSetting("generatorEnabled", "true")).trim().toLowerCase();
  return value === "true" || value === "1" || value === "yes";
}

export async function settingsMap() {
  const rows = await prisma.setting.findMany();
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    siteName: map.get("siteName") || "Hypothesis Bench",
    supportEmail: map.get("supportEmail") || "hello@hypothesis.test",
    labName: map.get("labName") || "Ordinary Science Bench",
    generatorEnabled: ["true", "1", "yes"].includes((map.get("generatorEnabled") || "true").toLowerCase()),
  };
}
