import fs from "fs";
import path from "path";
import type { SiteConfig } from "@/types/config";

const configPath = path.join(process.cwd(), "config.json");
let loadedConfig: SiteConfig | undefined;
let modifiedAt = -1;

export function getConfig(): SiteConfig {
  if (loadedConfig && process.env.NODE_ENV !== "development")
    return loadedConfig;
  const timestamp = fs.statSync(configPath).mtimeMs;
  if (!loadedConfig || modifiedAt !== timestamp) {
    loadedConfig = JSON.parse(
      fs.readFileSync(configPath, "utf8")
    ) as SiteConfig;
    modifiedAt = timestamp;
  }
  return loadedConfig;
}

export function updateConfig(newConfig: SiteConfig) {
  fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 4), "utf8");
  loadedConfig = newConfig;
  modifiedAt = fs.statSync(configPath).mtimeMs;
}
