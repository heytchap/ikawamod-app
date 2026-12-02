import type { LibraryProfile, SavedRoastLog } from "./types";

const PROFILES_KEY = "ikawamod.library.profiles.v1";
const LOGS_KEY = "ikawamod.library.roast_logs.v1";

export function loadLibraryProfiles(): LibraryProfile[] {
    try {
        const raw = localStorage.getItem(PROFILES_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function saveLibraryProfiles(profiles: LibraryProfile[]): void {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export function loadRoastLogs(): SavedRoastLog[] {
    try {
        const raw = localStorage.getItem(LOGS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function saveRoastLogs(logs: SavedRoastLog[]): void {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
}

export function exportLibraryJson(
    profiles: LibraryProfile[],
    logs: SavedRoastLog[],
): string {
    return JSON.stringify(
        {
            format: "ikawamod-library",
            version: 1,
            exportedAt: new Date().toISOString(),
            profiles,
            logs,
        },
        null,
        2,
    );
}

export function parseLibraryJson(raw: string): {
    profiles: LibraryProfile[];
    logs: SavedRoastLog[];
} {
    const data = JSON.parse(raw);
    const profiles = Array.isArray(data?.profiles) ? data.profiles : [];
    const logs = Array.isArray(data?.logs) ? data.logs : [];
    return { profiles, logs };
}

export function exportRoastLogCsv(log: SavedRoastLog): string {
    const header = [
        "time_s",
        "temp_c",
        "temp_above_c",
        "setpoint_c",
        "error_c",
        "heater_pct",
        "fan_raw",
        "fan_rpm_measured",
        "fan_rpm_setpoint",
        "p",
        "i",
        "d",
        "j",
        "board_temp_c",
        "state",
    ].join(",");

    const rows = log.samples.map((s) =>
        [
            s.roastTimeSeconds.toFixed(1),
            s.tempC.toFixed(2),
            s.tempAboveC !== null ? s.tempAboveC.toFixed(2) : "",
            s.setpointC.toFixed(2),
            (s.tempC - s.setpointC).toFixed(2),
            s.heaterPct ?? "",
            s.fanRaw,
            s.fanRpmMeasured ?? "",
            s.fanRpmSetpoint ?? "",
            s.p ?? "",
            s.i ?? "",
            s.d ?? "",
            s.j ?? "",
            s.boardTempC ?? "",
            s.state,
        ].join(","),
    );
    return [header, ...rows].join("\n");
}
