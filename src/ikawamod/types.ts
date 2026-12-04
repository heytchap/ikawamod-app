import type { IkawaProfile, Point } from "../types/profile";

export interface TelemetryLogSample {
    roastTimeSeconds: number;
    tempC: number;
    tempAboveC: number | null;
    rorAbove: number | null;
    setpointC: number;
    heaterPct: number | null;
    fanRaw: number;
    fanRpmMeasured: number | null;
    fanRpmSetpoint: number | null;
    p: number | null;
    i: number | null;
    d: number | null;
    j: number | null;
    boardTempC: number | null;
    state: number;
}

export interface SmoothnessMetrics {
    rmsTrackingErrorC: number;
    maxAbsErrorC: number;
    monotonicityPct: number;
    heaterStdDev: number;
    fanRpmRmsError: number | null;
    durationSeconds: number;
    /** Estimated total heater energy delivered in kJ (assuming 1400W rated heater) */
    totalEnergyKj: number;
}

export type DropTriggerMode = "none" | "total_time" | "after_1c" | "target_temp";

export interface DropTrigger {
    mode: DropTriggerMode;
    /** Seconds from roast start (for total_time) */
    totalTimeSeconds: number;
    /** Estimated or marked 1C time in seconds (for after_1c) */
    firstCrackSeconds: number;
    /** Seconds after 1C to drop (for after_1c) */
    afterFirstCrackSeconds: number;
    /** Target inlet temp in Celsius (for target_temp) */
    targetTempC: number;
}

export interface RoRSegment {
    id: string;
    label: string;
    /** Target Rate of Rise in °C/min (positive = heating, 0 = hold, negative = cooling) */
    rorCPerMin: number;
    /** Duration of this segment in seconds */
    durationSeconds: number;
    /** Fan airflow percentage (0-100) at end of this segment */
    fanPercent: number;
}

export interface RoRBuilderSpec {
    kind: "ror";
    name: string;
    startTempC: number;
    startFanPercent: number;
    cooldownSeconds: number;
    segments: RoRSegment[];
    dropTrigger: DropTrigger;
}

export interface BurnerStep {
    id: string;
    label: string;
    /** Virtual burner heat input power (0-100%) */
    heatPowerPct: number;
    /** Fan airflow percentage (35-100%) */
    fanPercent: number;
    /** Duration of this step in seconds */
    durationSeconds: number;
}

export interface BurnerBuilderSpec {
    kind: "burner";
    name: string;
    ambientTempC: number;
    chargeTempC: number;
    /** Thermal time constant in seconds (how quickly air/chamber settles to new burner step) */
    thermalTauSeconds: number;
    cooldownSeconds: number;
    steps: BurnerStep[];
    dropTrigger: DropTrigger;
}

export interface GdmBuilderSpec {
    kind: "gdm";
    name: string;
    /** Curve curvature k in [0, 10]: 0 = straight line, 10 = flattens at drop */
    curveK: number;
    /** Start inlet temp (°C) at startTimeSeconds (typically 30s) */
    startTempC: number;
    /** First ramp time in seconds (>= 30s recommended to avoid IKAWA PID overshoot) */
    startTimeSeconds: number;
    /** Stop inlet temp (°C) at dropTimeSeconds */
    stopTempC: number;
    /** Total drop time in seconds */
    dropTimeSeconds: number;
    /** Constant fan speed (%) */
    fanPercent: number;
    cooldownSeconds: number;
    dropTrigger: DropTrigger;
}

export type BuilderSpec = RoRBuilderSpec | BurnerBuilderSpec | GdmBuilderSpec;

export type DateFormatStyle = "us" | "uk" | "iso";

export interface DropPreset {
    id: string;
    label: string;
    mode: "time" | "temp";
    timeSeconds: number;
    tempC: number;
}

export interface ProfileRevision {
    rev: number;
    savedAt: string;
    note: string;
    profile: IkawaProfile;
}

export interface LibraryProfile {
    id: string;
    name: string;
    folder: string;
    tags: string[];
    beanOrigin: string;
    beanProcess: string;
    batchGrams: number;
    notes: string;
    createdAt: string;
    updatedAt: string;
    profile: IkawaProfile;
    revisions?: ProfileRevision[];
    dropPresets?: DropPreset[];
    builderSpec?: BuilderSpec;
}

export interface SavedRoastLog {
    id: string;
    profileId?: string;
    profileName: string;
    roastedAt: string;
    beanOrigin: string;
    batchGrams: number;
    roastedGrams?: number | null;
    weightLossPct?: number | null;
    roastColor?: string;
    cuppingRating?: number | null;
    notes: string;
    firstCrackSeconds: number | null;
    dropSeconds: number | null;
    samples: TelemetryLogSample[];
    metrics: SmoothnessMetrics;
    recipeCurvePoints: Point[];
}
