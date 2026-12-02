import {
    MAX_AIRFLOW_POINTS,
    MAX_AIRFLOW_RAW,
    MAX_COOLDOWN_SECONDS,
    MAX_ROAST_SECONDS,
    MAX_TEMP_CELSIUS,
    MAX_TEMP_POINTS,
    MIN_COOLDOWN_SECONDS,
} from "../rules";
import type { IkawaProfile, Point } from "../types/profile";
import type {
    BurnerBuilderSpec,
    DropTrigger,
    RoRBuilderSpec,
    SmoothnessMetrics,
    TelemetryLogSample,
} from "./types";

export interface CompiledCurveResult {
    /** Full high-resolution runway points (seconds, °C) before drop cutoff */
    runwayTempSeries: { t: number; tempC: number }[];
    /** Full high-resolution fan series (seconds, %) */
    runwayFanSeries: { t: number; fanPct: number }[];
    /** Computed effective drop time in seconds */
    effectiveDropTimeSeconds: number;
    /** Computed effective drop temperature in °C */
    effectiveDropTempC: number;
    /** Ready-to-send IKAWA profile truncated at the drop trigger */
    profile: IkawaProfile;
    /** Any advisory warnings (e.g. clamped temp or downsampled points) */
    warnings: string[];
}

function clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
}

function fanPctToRaw(pct: number): number {
    return Math.round((clamp(pct, 0, 100) / 100) * MAX_AIRFLOW_RAW);
}

function resolveDropTime(
    series: { t: number; tempC: number }[],
    trigger: DropTrigger,
): number {
    if (series.length === 0) return 0;
    const maxT = series[series.length - 1].t;
    if (trigger.mode === "none") return maxT;
    if (trigger.mode === "total_time") {
        return clamp(trigger.totalTimeSeconds, 10, maxT);
    }
    if (trigger.mode === "after_1c") {
        return clamp(
            trigger.firstCrackSeconds + trigger.afterFirstCrackSeconds,
            10,
            maxT,
        );
    }
    if (trigger.mode === "target_temp") {
        for (let i = 1; i < series.length; i++) {
            const prev = series[i - 1];
            const curr = series[i];
            if (
                (prev.tempC <= trigger.targetTempC &&
                    curr.tempC >= trigger.targetTempC) ||
                curr.tempC >= trigger.targetTempC
            ) {
                const denom = curr.tempC - prev.tempC;
                const frac =
                    Math.abs(denom) > 1e-6
                        ? clamp((trigger.targetTempC - prev.tempC) / denom, 0, 1)
                        : 1;
                return prev.t + frac * (curr.t - prev.t);
            }
        }
        return maxT;
    }
    return maxT;
}

function interpolateSeries(
    series: { t: number; val: number }[],
    t: number,
): number {
    if (series.length === 0) return 0;
    if (t <= series[0].t) return series[0].val;
    if (t >= series[series.length - 1].t) return series[series.length - 1].val;
    for (let i = 1; i < series.length; i++) {
        if (series[i].t >= t) {
            const a = series[i - 1];
            const b = series[i];
            const span = b.t - a.t;
            if (span <= 0) return b.val;
            const frac = (t - a.t) / span;
            return a.val + frac * (b.val - a.val);
        }
    }
    return series[series.length - 1].val;
}

/**
 * Downsample a dense (t, val) series to at most maxPoints while keeping
 * endpoints and the highest-curvature / highest-error vertices (Visvalingam/RDP-style).
 */
function simplifySeries(
    series: { t: number; val: number }[],
    maxPoints: number,
): { t: number; val: number }[] {
    if (series.length <= maxPoints) return series;
    const keptIndices = new Set<number>([0, series.length - 1]);

    while (keptIndices.size < maxPoints) {
        const sorted = Array.from(keptIndices).sort((a, b) => a - b);
        let bestIdx = -1;
        let bestErr = -1;

        for (let s = 0; s < sorted.length - 1; s++) {
            const i0 = sorted[s];
            const i1 = sorted[s + 1];
            const p0 = series[i0];
            const p1 = series[i1];
            const dt = p1.t - p0.t;
            if (dt <= 0) continue;

            for (let k = i0 + 1; k < i1; k++) {
                const pk = series[k];
                const interp = p0.val + ((pk.t - p0.t) / dt) * (p1.val - p0.val);
                const err = Math.abs(pk.val - interp);
                if (err > bestErr) {
                    bestErr = err;
                    bestIdx = k;
                }
            }
        }
        if (bestIdx === -1 || bestErr < 0.05) break;
        keptIndices.add(bestIdx);
    }

    return Array.from(keptIndices)
        .sort((a, b) => a - b)
        .map((i) => series[i]);
}

function buildIkawaProfile(
    name: string,
    tempPointsSecC: { t: number; val: number }[],
    fanPointsSecPct: { t: number; val: number }[],
    cooldownSeconds: number,
): IkawaProfile {
    const curve_points: Point[] = tempPointsSecC.map((p) => ({
        x: Math.round(p.t * 10),
        y: Math.round(clamp(p.val, 20, MAX_TEMP_CELSIUS) * 10),
    }));

    const annotations: Point[] = fanPointsSecPct.map((p) => ({
        x: Math.round(p.t * 10),
        y: fanPctToRaw(p.val),
    }));

    const cdSec = clamp(
        Math.round(cooldownSeconds),
        MIN_COOLDOWN_SECONDS,
        MAX_COOLDOWN_SECONDS,
    );
    const lastCurveX =
        curve_points.length > 0 ? curve_points[curve_points.length - 1].x : 0;
    const meta_points: Point[] = [
        {
            x: lastCurveX + cdSec * 10,
            y: 205,
        },
    ];

    return {
        version: 1,
        profile_name: name.trim() || "Ikawamod Profile",
        curve_points,
        annotations,
        meta_points,
        metadata: {},
    };
}

/**
 * Compile a segment-based RoR specification + Runway Drop Trigger into an IkawaProfile.
 */
export function compileRoRSegmentsToProfile(
    spec: RoRBuilderSpec,
): CompiledCurveResult {
    const warnings: string[] = [];
    const runwayTempSeries: { t: number; tempC: number }[] = [];
    const runwayFanSeries: { t: number; fanPct: number }[] = [];

    let curT = 0;
    let curTemp = clamp(spec.startTempC, 50, MAX_TEMP_CELSIUS);
    let curFan = clamp(spec.startFanPercent, 30, 100);

    runwayTempSeries.push({ t: 0, tempC: curTemp });
    runwayFanSeries.push({ t: 0, fanPct: curFan });

    for (const seg of spec.segments) {
        const dur = Math.max(5, Math.round(seg.durationSeconds));
        const steps = Math.max(1, Math.round(dur / 5));
        const startT = curT;
        const startTemp = curTemp;
        const startFan = curFan;
        const endFan = clamp(seg.fanPercent, 30, 100);

        for (let i = 1; i <= steps; i++) {
            const dt = (dur * i) / steps;
            const nextT = Math.min(MAX_ROAST_SECONDS, startT + dt);
            const rawTemp = startTemp + (seg.rorCPerMin / 60) * (nextT - startT);
            if (rawTemp > MAX_TEMP_CELSIUS) {
                warnings.push(
                    `Segment "${seg.label}" exceeded ${MAX_TEMP_CELSIUS}°C and was clamped.`,
                );
            }
            const nextTemp = clamp(rawTemp, 30, MAX_TEMP_CELSIUS);
            const nextFan = startFan + ((nextT - startT) / dur) * (endFan - startFan);
            runwayTempSeries.push({ t: nextT, tempC: nextTemp });
            runwayFanSeries.push({ t: nextT, fanPct: nextFan });
            if (nextT >= MAX_ROAST_SECONDS) break;
        }
        curT = runwayTempSeries[runwayTempSeries.length - 1].t;
        curTemp = runwayTempSeries[runwayTempSeries.length - 1].tempC;
        curFan = endFan;
        if (curT >= MAX_ROAST_SECONDS) {
            warnings.push(`Runway reached ${MAX_ROAST_SECONDS}s max duration.`);
            break;
        }
    }

    const dropT = resolveDropTime(runwayTempSeries, spec.dropTrigger);
    const dropTempC = interpolateSeries(
        runwayTempSeries.map((p) => ({ t: p.t, val: p.tempC })),
        dropT,
    );

    // Truncate exact runway at dropT
    const truncatedTemp = runwayTempSeries
        .filter((p) => p.t < dropT)
        .map((p) => ({ t: p.t, val: p.tempC }));
    truncatedTemp.push({ t: dropT, val: dropTempC });

    const dropFan = interpolateSeries(
        runwayFanSeries.map((p) => ({ t: p.t, val: p.fanPct })),
        dropT,
    );
    const truncatedFan = runwayFanSeries
        .filter((p) => p.t < dropT)
        .map((p) => ({ t: p.t, val: p.fanPct }));
    truncatedFan.push({ t: dropT, val: dropFan });

    const compiledTemp = simplifySeries(truncatedTemp, MAX_TEMP_POINTS);
    const compiledFan = simplifySeries(truncatedFan, MAX_AIRFLOW_POINTS);

    if (spec.segments.length + 1 > MAX_TEMP_POINTS) {
        warnings.push(
            `Compiled ${spec.segments.length} segments to ${MAX_TEMP_POINTS} static IKAWA points (best-fit vertices).`,
        );
    }

    return {
        runwayTempSeries,
        runwayFanSeries,
        effectiveDropTimeSeconds: dropT,
        effectiveDropTempC: dropTempC,
        profile: buildIkawaProfile(
            spec.name,
            compiledTemp,
            compiledFan,
            spec.cooldownSeconds,
        ),
        warnings: Array.from(new Set(warnings)),
    };
}

/**
 * Physics-based Stepped Heat ("Virtual Gas Burner") compiler.
 *
 * On a fluid-bed roaster, steady-state inlet air temperature rise scales with
 * Heater Power / Airflow Mass Rate:
 *   T_eq = T_ambient + K * (Power% / (0.35 + 0.65 * Fan%))
 * And thermal inertia follows a smooth, strictly monotonic first-order response:
 *   dT/dt = (T_eq - T) / tau
 *
 * This guarantees smooth, physically natural asymptotic heating/cooling with zero
 * artificial PID-fighting kinks.
 */
export function compileBurnerStepsToProfile(
    spec: BurnerBuilderSpec,
): CompiledCurveResult {
    const warnings: string[] = [];
    const runwayTempSeries: { t: number; tempC: number }[] = [];
    const runwayFanSeries: { t: number; fanPct: number }[] = [];

    const dt = 2; // 2-second simulation step
    const tau = Math.max(8, spec.thermalTauSeconds);
    // Calibrated so 100% power at 75% fan reaches ~260°C above 22°C ambient
    const thermalGainK = 200;

    let curT = 0;
    let curTemp = clamp(spec.chargeTempC, spec.ambientTempC, MAX_TEMP_CELSIUS);

    runwayTempSeries.push({ t: 0, tempC: curTemp });
    runwayFanSeries.push({
        t: 0,
        fanPct: spec.steps[0]?.fanPercent ?? 70,
    });

    for (const step of spec.steps) {
        const dur = Math.max(5, Math.round(step.durationSeconds));
        const powerNorm = clamp(step.heatPowerPct, 0, 100) / 100;
        const fanPct = clamp(step.fanPercent, 35, 100);
        const airflowFactor = 0.35 + 0.65 * (fanPct / 100);
        const eqTemp = clamp(
            spec.ambientTempC + thermalGainK * (powerNorm / airflowFactor),
            spec.ambientTempC,
            MAX_TEMP_CELSIUS,
        );

        let elapsed = 0;
        while (elapsed < dur && curT < MAX_ROAST_SECONDS) {
            const h = Math.min(dt, dur - elapsed, MAX_ROAST_SECONDS - curT);
            curT += h;
            elapsed += h;
            // Exact exponential integration for monotonic approach to eqTemp
            curTemp = eqTemp + (curTemp - eqTemp) * Math.exp(-h / tau);
            runwayTempSeries.push({ t: curT, tempC: curTemp });
            runwayFanSeries.push({ t: curT, fanPct });
        }
    }

    const dropT = resolveDropTime(runwayTempSeries, spec.dropTrigger);
    const dropTempC = interpolateSeries(
        runwayTempSeries.map((p) => ({ t: p.t, val: p.tempC })),
        dropT,
    );
    const dropFan = interpolateSeries(
        runwayFanSeries.map((p) => ({ t: p.t, val: p.fanPct })),
        dropT,
    );

    const truncatedTemp = runwayTempSeries
        .filter((p) => p.t < dropT)
        .map((p) => ({ t: p.t, val: p.tempC }));
    truncatedTemp.push({ t: dropT, val: dropTempC });

    const truncatedFan = runwayFanSeries
        .filter((p) => p.t < dropT)
        .map((p) => ({ t: p.t, val: p.fanPct }));
    truncatedFan.push({ t: dropT, val: dropFan });

    const compiledTemp = simplifySeries(truncatedTemp, MAX_TEMP_POINTS);
    const compiledFan = simplifySeries(truncatedFan, MAX_AIRFLOW_POINTS);

    if (spec.steps.length > MAX_AIRFLOW_POINTS) {
        warnings.push(
            `IKAWA static profiles support ${MAX_AIRFLOW_POINTS} fan points; fan steps were simplified to best-fit points.`,
        );
    }

    return {
        runwayTempSeries,
        runwayFanSeries,
        effectiveDropTimeSeconds: dropT,
        effectiveDropTempC: dropTempC,
        profile: buildIkawaProfile(
            spec.name,
            compiledTemp,
            compiledFan,
            spec.cooldownSeconds,
        ),
        warnings,
    };
}

/**
 * Compute repeatability & heat-smoothness diagnostics from a live/saved telemetry log.
 */
export function computeSmoothnessMetrics(
    samples: TelemetryLogSample[],
): SmoothnessMetrics {
    if (samples.length === 0) {
        return {
            rmsTrackingErrorC: 0,
            maxAbsErrorC: 0,
            monotonicityPct: 100,
            heaterStdDev: 0,
            fanRpmRmsError: null,
            durationSeconds: 0,
        };
    }

    let sumSqErr = 0;
    let maxAbsErr = 0;
    const heaters: number[] = [];
    const fanSqErrs: number[] = [];

    let monotonicSteps = 0;
    let directionalSteps = 0;

    for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const err = s.tempC - s.setpointC;
        sumSqErr += err * err;
        maxAbsErr = Math.max(maxAbsErr, Math.abs(err));

        if (s.heaterPct !== null && Number.isFinite(s.heaterPct)) {
            heaters.push(s.heaterPct);
        }
        if (
            s.fanRpmMeasured !== null &&
            s.fanRpmSetpoint !== null &&
            s.fanRpmSetpoint > 0
        ) {
            const fe = s.fanRpmMeasured - s.fanRpmSetpoint;
            fanSqErrs.push(fe * fe);
        }

        if (i > 0) {
            const prev = samples[i - 1];
            const dSp = s.setpointC - prev.setpointC;
            const dTemp = s.tempC - prev.tempC;
            if (Math.abs(dSp) >= 0.05) {
                directionalSteps++;
                // Same sign (or steady within 0.05°C noise floor) counts as monotonic
                if (dSp * dTemp >= -0.02) {
                    monotonicSteps++;
                }
            }
        }
    }

    let heaterStdDev = 0;
    if (heaters.length > 1) {
        const mean = heaters.reduce((a, b) => a + b, 0) / heaters.length;
        const variance =
            heaters.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) /
            heaters.length;
        heaterStdDev = Math.sqrt(variance);
    }

    const fanRpmRmsError =
        fanSqErrs.length > 0
            ? Math.sqrt(
                  fanSqErrs.reduce((a, b) => a + b, 0) / fanSqErrs.length,
              )
            : null;

    return {
        rmsTrackingErrorC: Math.sqrt(sumSqErr / samples.length),
        maxAbsErrorC: maxAbsErr,
        monotonicityPct:
            directionalSteps > 0
                ? (monotonicSteps / directionalSteps) * 100
                : 100,
        heaterStdDev,
        fanRpmRmsError,
        durationSeconds:
            samples[samples.length - 1].roastTimeSeconds -
            samples[0].roastTimeSeconds,
    };
}
