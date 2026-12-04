import type { DateFormatStyle, LibraryProfile, SavedRoastLog } from "./types";

const PROFILES_KEY = "ikawamod.library.profiles.v1";
const LOGS_KEY = "ikawamod.library.roast_logs.v1";
const DATE_FORMAT_KEY = "ikawamod.prefs.date_format.v1";
const WARMUP_ID_KEY = "ikawamod.prefs.warmup_profile_id.v1";
const COOLDOWN_ID_KEY = "ikawamod.prefs.cooldown_profile_id.v1";

export function loadDateFormat(): DateFormatStyle {
    try {
        const v = localStorage.getItem(DATE_FORMAT_KEY);
        if (v === "us" || v === "uk" || v === "iso") return v;
    } catch {
        // ignore
    }
    return "iso";
}

export function saveDateFormat(fmt: DateFormatStyle): void {
    localStorage.setItem(DATE_FORMAT_KEY, fmt);
}

export function loadWarmupProfileId(): string {
    const v = localStorage.getItem(WARMUP_ID_KEY);
    return v !== null ? v : "starter_hb_gdm528_warmup";
}

export function saveWarmupProfileId(id: string): void {
    localStorage.setItem(WARMUP_ID_KEY, id);
}

export function loadCooldownProfileId(): string {
    return localStorage.getItem(COOLDOWN_ID_KEY) || "";
}

export function saveCooldownProfileId(id: string): void {
    localStorage.setItem(COOLDOWN_ID_KEY, id);
}

export function formatExactDateTime(
    isoString: string,
    style: DateFormatStyle,
): string {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    const sec = String(d.getSeconds()).padStart(2, "0");
    const time = `${hh}:${min}:${sec}`;
    if (style === "us") return `${mm}/${dd}/${yyyy} ${time}`;
    if (style === "uk") return `${dd}/${mm}/${yyyy} ${time}`;
    return `${yyyy}-${mm}-${dd} ${time}`;
}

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

/**
 * Export a saved roast log in Artisan Scope's native `.alog` format (Python-dict compatible JSON/literal).
 */
export function exportRoastLogArtisanAlog(log: SavedRoastLog): string {
    const timex = log.samples.map((s) => Number(s.roastTimeSeconds.toFixed(1)));
    const temp1 = log.samples.map((s) => Number(s.tempC.toFixed(2))); // ET / Inlet
    const temp2 = log.samples.map((s) =>
        s.tempAboveC !== null && s.tempAboveC > 0
            ? Number(s.tempAboveC.toFixed(2))
            : Number(s.tempC.toFixed(2)),
    );
    const fcIdx =
        log.firstCrackSeconds !== null
            ? log.samples.findIndex(
                  (s) => s.roastTimeSeconds >= log.firstCrackSeconds!,
              )
            : -1;
    const dropIdx = Math.max(0, log.samples.length - 1);

    const alogObj = {
        recording_version: "2.8.4",
        title: log.profileName,
        beans: log.beanOrigin || log.profileName,
        roastdate: log.roastedAt.slice(0, 10),
        roasttime: log.roastedAt.slice(11, 19),
        roastertype: "IKAWA Home (ikawamod-app)",
        weight: [log.batchGrams || 50, log.roastedGrams ?? 0, "g"],
        mode: "C",
        roastingnotes: log.notes || "",
        timex,
        temp1,
        temp2,
        timeindex: [0, 0, fcIdx >= 0 ? fcIdx : 0, 0, 0, 0, dropIdx, 0],
        flavors: [5, 5, 5, 5, 5, 5, 5, 5, 5],
        extradevices: [25],
        extraname1: ["Heater %"],
        extraname2: ["Fan %"],
        extratimex: [timex],
        extratemp1: [log.samples.map((s) => s.heaterPct ?? 0)],
        extratemp2: [
            log.samples.map((s) => Number(((s.fanRaw / 255) * 100).toFixed(1))),
        ],
    };

    return JSON.stringify(alogObj, null, 2);
}
