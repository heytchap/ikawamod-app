import { useEffect, useMemo, useRef, useState } from "react";
import AddAlarmIcon from "@mui/icons-material/AddAlarm";
import BookmarkAddIcon from "@mui/icons-material/BookmarkAdd";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import FlagIcon from "@mui/icons-material/Flag";
import StopCircleIcon from "@mui/icons-material/StopCircle";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Line } from "react-chartjs-2";
import {
    computeRepeatabilityScore,
    computeSmoothnessMetrics,
    estimateVirtualBeanCurve,
} from "./algorithms";
import type { SavedRoastLog, TelemetryLogSample } from "./types";

interface SmoothnessDiagnosticsCardProps {
    samples: TelemetryLogSample[];
    tempUnit: "C" | "F";
    bleConnected: boolean;
    bleBusy: boolean;
    telemetryRunning: boolean;
    lastTelemetryAtMs: number | null;
    profileVerifyStatus: {
        ok: boolean;
        message: string;
        checkedAt: string;
    } | null;
    warmupProfileName: string | null;
    cooldownProfileName: string | null;
    onSendWarmupProfile: () => void;
    onSendCooldownProfile: () => void;
    hasActiveProfile: boolean;
    activeProfileEndSeconds: number | null;
    savedLogs: SavedRoastLog[];
    firstCrackSeconds: number | null;
    onMarkFirstCrack: () => void;
    onApplyTargetDropTime: (dropSeconds: number) => void;
    onExtendRoast: (addSeconds: number) => void;
    onDropNow: () => void;
    onSaveRoastLog: () => void;
    onClearSamples: () => void;
}

function formatSec(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
}

/** Compute rolling RoR (°C/min) over a lookback window (default 15s) */
function computeRollingRorSeries(
    samples: TelemetryLogSample[],
    windowSeconds = 15,
): { x: number; rorCPerMin: number }[] {
    const out: { x: number; rorCPerMin: number }[] = [];
    for (let i = 1; i < samples.length; i++) {
        const cur = samples[i];
        let j = i - 1;
        while (j > 0 && cur.roastTimeSeconds - samples[j].roastTimeSeconds < windowSeconds) {
            j--;
        }
        const prev = samples[j];
        const dt = cur.roastTimeSeconds - prev.roastTimeSeconds;
        if (dt >= 3) {
            const ror = ((cur.tempC - prev.tempC) / dt) * 60;
            out.push({ x: cur.roastTimeSeconds, rorCPerMin: ror });
        }
    }
    return out;
}

function playTone(freqHz: number, durationMs = 110, gain = 0.08): void {
    try {
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
                .webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freqHz;
        amp.gain.value = gain;
        osc.connect(amp);
        amp.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + durationMs / 1000);
        setTimeout(() => void ctx.close(), durationMs + 100);
    } catch {
        // Ignore audio autoplay/context restrictions
    }
}

export function SmoothnessDiagnosticsCard({
    samples,
    tempUnit,
    bleConnected,
    bleBusy,
    telemetryRunning,
    lastTelemetryAtMs,
    profileVerifyStatus,
    warmupProfileName,
    cooldownProfileName,
    onSendWarmupProfile,
    onSendCooldownProfile,
    hasActiveProfile,
    activeProfileEndSeconds,
    savedLogs,
    firstCrackSeconds,
    onMarkFirstCrack,
    onApplyTargetDropTime,
    onExtendRoast,
    onDropNow,
    onSaveRoastLog,
    onClearSamples,
}: SmoothnessDiagnosticsCardProps) {
    const [referenceLogId, setReferenceLogId] = useState<string>("");
    const [targetDevMode, setTargetDevMode] = useState<"seconds" | "dtr">("seconds");
    const [targetDevSeconds, setTargetDevSeconds] = useState<number>(43);
    const [targetDtrPct, setTargetDtrPct] = useState<number>(18);
    const [audioCuesEnabled, setAudioCuesEnabled] = useState<boolean>(false);
    const [warmupDismissed, setWarmupDismissed] = useState<boolean>(false);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const [liveActionMsg, setLiveActionMsg] = useState<string | null>(null);
    const lastBeepSecondRef = useRef<number | null>(null);
    const lastWarnTimeRef = useRef<number>(0);

    // Tick every second while telemetry is active to detect stale BLE packets (>3s)
    useEffect(() => {
        if (!telemetryRunning) return;
        const id = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [telemetryRunning]);

    const telemetryAgeSec =
        telemetryRunning && lastTelemetryAtMs !== null
            ? (nowMs - lastTelemetryAtMs) / 1000
            : null;
    const isTelemetryStale = telemetryAgeSec !== null && telemetryAgeSec > 3.5;

    const metrics = useMemo(() => computeSmoothnessMetrics(samples), [samples]);
    const latest = samples.length > 0 ? samples[samples.length - 1] : null;
    const referenceLog = useMemo(
        () => savedLogs.find((l) => l.id === referenceLogId) ?? null,
        [savedLogs, referenceLogId],
    );

    const toDisplayTemp = (c: number) =>
        tempUnit === "F" ? (c * 9) / 5 + 32 : c;
    const toDisplayRor = (cPerMin: number) =>
        tempUnit === "F" ? cPerMin * 1.8 : cPerMin;

    const rorSeries = useMemo(() => computeRollingRorSeries(samples, 15), [samples]);
    const currentRor =
        rorSeries.length > 0
            ? rorSeries[rorSeries.length - 1].rorCPerMin
            : null;

    const virtualBeanSeries = useMemo(() => {
        if (samples.length < 2) return [];
        return estimateVirtualBeanCurve(
            samples.map((s) => ({
                t: s.roastTimeSeconds,
                tempC: s.tempC,
                fanPct: (s.fanRaw / 255) * 100,
            })),
            {
                batchGrams: 50,
                ambientTempC: samples[0]?.tempC
                    ? Math.min(35, Math.max(10, samples[0].tempC))
                    : 22,
                firstCrackSeconds,
            },
        );
    }, [samples, firstCrackSeconds]);

    const latestVirtualBean =
        virtualBeanSeries.length > 0
            ? virtualBeanSeries[virtualBeanSeries.length - 1]
            : null;

    const repeatability = useMemo(
        () =>
            referenceLog
                ? computeRepeatabilityScore(samples, referenceLog.samples)
                : null,
        [samples, referenceLog],
    );

    // Thermal Soak "Ready-to-Charge" check against Reference Roast initial state
    const thermalSoak = useMemo(() => {
        if (!latest || !referenceLog || referenceLog.samples.length === 0) {
            return null;
        }
        const refStart = referenceLog.samples[0];
        const boardDelta =
            latest.boardTempC !== null && refStart.boardTempC !== null
                ? latest.boardTempC - refStart.boardTempC
                : null;
        const inletDelta = latest.tempC - refStart.tempC;
        const boardOk = boardDelta === null || Math.abs(boardDelta) <= 3;
        const inletOk = Math.abs(inletDelta) <= 5;
        return {
            ready: boardOk && inletOk,
            boardDelta,
            inletDelta,
        };
    }, [latest, referenceLog]);

    const currentTime = latest?.roastTimeSeconds ?? 0;
    const devSeconds =
        firstCrackSeconds !== null && currentTime >= firstCrackSeconds
            ? currentTime - firstCrackSeconds
            : null;
    const dtrPct =
        devSeconds !== null && currentTime > 0
            ? (devSeconds / currentTime) * 100
            : null;

    const computedTargetDropSec = useMemo(() => {
        if (firstCrackSeconds === null || firstCrackSeconds <= 0) return null;
        if (targetDevMode === "seconds") {
            return Math.round(firstCrackSeconds + Math.max(5, targetDevSeconds));
        }
        // DTR = (T_drop - T_1c) / T_drop  =>  T_drop = T_1c / (1 - DTR)
        const frac = Math.min(0.45, Math.max(0.05, targetDtrPct / 100));
        return Math.round(firstCrackSeconds / (1 - frac));
    }, [firstCrackSeconds, targetDevMode, targetDevSeconds, targetDtrPct]);

    // Optional Web Audio cues: 10s drop countdown + >4°C tracking alert
    const dropCueTime = computedTargetDropSec ?? activeProfileEndSeconds;
    useEffect(() => {
        if (!audioCuesEnabled || !latest) return;
        const t = latest.roastTimeSeconds;
        if (dropCueTime !== null && t > 5) {
            const remaining = Math.round(dropCueTime - t);
            if (
                (remaining === 10 ||
                    remaining === 5 ||
                    remaining === 3 ||
                    remaining === 2 ||
                    remaining === 1 ||
                    remaining === 0) &&
                lastBeepSecondRef.current !== remaining
            ) {
                lastBeepSecondRef.current = remaining;
                playTone(remaining === 0 ? 1046 : 784, remaining === 0 ? 220 : 90);
            }
        }
        if (t > 15 && Math.abs(latest.tempC - latest.setpointC) > 4) {
            const now = Date.now();
            if (now - lastWarnTimeRef.current > 15000) {
                lastWarnTimeRef.current = now;
                playTone(330, 140);
            }
        }
    }, [audioCuesEnabled, latest, dropCueTime]);

    const rorAndRefChartData = useMemo(() => {
        const datasets: any[] = [
            {
                label: `Measured Raw Inlet Temp (°${tempUnit})`,
                data: samples.map((s) => ({
                    x: s.roastTimeSeconds,
                    y: toDisplayTemp(s.tempC),
                })),
                borderColor: "#d84315",
                borderWidth: 2,
                pointRadius: 0,
                tension: 0,
                yAxisID: "temp",
            },
            {
                label: `Est. Inlet RoR (°${tempUnit}/min)`,
                data: rorSeries.map((r) => ({
                    x: r.x,
                    y: Number(toDisplayRor(r.rorCPerMin).toFixed(1)),
                })),
                borderColor: "#2e7d32",
                borderWidth: 1.8,
                pointRadius: 0,
                yAxisID: "ror",
            },
        ];

        if (
            samples.some(
                (s) => s.tempAboveC !== null && s.tempAboveC > 0,
            )
        ) {
            datasets.push({
                label: `Upper Probe / Exhaust (°${tempUnit})`,
                data: samples
                    .filter((s) => s.tempAboveC !== null && s.tempAboveC > 0)
                    .map((s) => ({
                        x: s.roastTimeSeconds,
                        y: toDisplayTemp(s.tempAboveC as number),
                    })),
                borderColor: "#7b1fa2",
                borderWidth: 2,
                pointRadius: 0,
                yAxisID: "temp",
            });
        }

        if (virtualBeanSeries.length > 1) {
            datasets.push({
                label: `Est. Virtual Bean (°${tempUnit})`,
                data: virtualBeanSeries.map((v) => ({
                    x: v.t,
                    y: toDisplayTemp(v.beanTempC),
                })),
                borderColor: "#5e35b1",
                borderDash: [3, 3],
                borderWidth: 1.8,
                pointRadius: 0,
                yAxisID: "temp",
            });
        }

        if (referenceLog) {
            datasets.push({
                label: `Reference: ${referenceLog.profileName} (°${tempUnit})`,
                data: referenceLog.samples.map((s) => ({
                    x: s.roastTimeSeconds,
                    y: toDisplayTemp(s.tempC),
                })),
                borderColor: "rgba(96, 125, 139, 0.7)",
                borderDash: [6, 4],
                borderWidth: 1.8,
                pointRadius: 0,
                yAxisID: "temp",
            });
        }

        return { datasets };
    }, [samples, rorSeries, referenceLog, tempUnit]);

    const pidChartData = useMemo(() => {
        return {
            datasets: [
                {
                    label: "Heater Output (%)",
                    data: samples
                        .filter((s) => s.heaterPct !== null)
                        .map((s) => ({
                            x: s.roastTimeSeconds,
                            y: s.heaterPct as number,
                        })),
                    borderColor: "#ef6c00",
                    borderWidth: 2,
                    pointRadius: 0,
                    yAxisID: "pct",
                },
                {
                    label: "Tracking Error (Temp - Setpoint °C)",
                    data: samples.map((s) => ({
                        x: s.roastTimeSeconds,
                        y: Number((s.tempC - s.setpointC).toFixed(2)),
                    })),
                    borderColor: "#c62828",
                    borderWidth: 1.8,
                    pointRadius: 0,
                    yAxisID: "err",
                },
            ],
        };
    }, [samples]);

    const liveControlsDisabled = !bleConnected || bleBusy || !hasActiveProfile;

    return (
        <Paper variant="outlined" sx={{ p: 2.5, mt: 2.5 }}>
            <Stack
                direction={{ xs: "column", md: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", md: "center" }}
                spacing={1.5}
                sx={{ mb: 2 }}
            >
                <Box>
                    <Typography variant="h6" fontWeight={700}>
                        Pro Roast Analytics, Live Control & PID-J Diagnostics
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Live RoR, DTR %, Reference Roast overlay, mid-roast Target
                        Development / Extend / Drop Now, and PID-J smoothness metrics.
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                    <FormControlLabel
                        control={
                            <Switch
                                size="small"
                                checked={audioCuesEnabled}
                                onChange={(e) => {
                                    const next = e.target.checked;
                                    setAudioCuesEnabled(next);
                                    if (next) playTone(660, 80);
                                }}
                            />
                        }
                        label={
                            <Stack direction="row" spacing={0.5} alignItems="center">
                                {audioCuesEnabled ? (
                                    <VolumeUpIcon fontSize="small" />
                                ) : (
                                    <VolumeOffIcon fontSize="small" />
                                )}
                                <Typography variant="caption">Audio Cues</Typography>
                            </Stack>
                        }
                        sx={{ mr: 0.5 }}
                    />
                    <Button
                        size="small"
                        variant="contained"
                        color="secondary"
                        startIcon={<FlagIcon />}
                        disabled={!latest}
                        onClick={onMarkFirstCrack}
                    >
                        {firstCrackSeconds !== null
                            ? `1C @ ${formatSec(firstCrackSeconds)}`
                            : "Mark 1C"}
                    </Button>
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<BookmarkAddIcon />}
                        disabled={samples.length < 2}
                        onClick={onSaveRoastLog}
                    >
                        Save Roast Log ({samples.length})
                    </Button>
                    <Button
                        size="small"
                        color="inherit"
                        startIcon={<DeleteSweepIcon />}
                        disabled={samples.length === 0}
                        onClick={onClearSamples}
                    >
                        Clear
                    </Button>
                </Stack>
            </Stack>

            {/* P0 Safety & Cold-Roaster Warmup Banners */}
            {isTelemetryStale && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    <strong>Telemetry Stale ({telemetryAgeSec?.toFixed(0)}s since last BLE packet):</strong>{" "}
                    Connection may have stalled or browser tab suspended. Your roaster continues executing
                    its loaded onboard profile safely with native thermal protections.
                </Alert>
            )}

            {profileVerifyStatus && (
                <Alert
                    severity={profileVerifyStatus.ok ? "success" : "error"}
                    sx={{ mb: 2 }}
                >
                    <strong>Upload Read-Back Check:</strong> {profileVerifyStatus.message}
                </Alert>
            )}

            {bleConnected &&
                !warmupDismissed &&
                latest &&
                latest.roastTimeSeconds < 2 &&
                latest.tempC < 35 &&
                warmupProfileName && (
                    <Alert
                        severity="info"
                        sx={{ mb: 2 }}
                        action={
                            <Stack direction="row" spacing={1}>
                                <Button
                                    size="small"
                                    variant="contained"
                                    disabled={bleBusy}
                                    onClick={() => {
                                        onSendWarmupProfile();
                                        setWarmupDismissed(true);
                                    }}
                                >
                                    Send Warmup
                                </Button>
                                <Button
                                    size="small"
                                    onClick={() => setWarmupDismissed(true)}
                                >
                                    Skip
                                </Button>
                            </Stack>
                        }
                    >
                        Cold roaster detected ({toDisplayTemp(latest.tempC).toFixed(1)}°
                        {tempUnit}). Send your <strong>{warmupProfileName}</strong>{" "}
                        warmup profile, then press the silver button?
                    </Alert>
                )}

            {/* Quick Warmup / Cooldown Buttons when configured */}
            {(warmupProfileName || cooldownProfileName) && bleConnected && (
                <Stack direction="row" spacing={1} sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
                    {warmupProfileName && (
                        <Button
                            size="small"
                            variant="outlined"
                            disabled={bleBusy}
                            onClick={onSendWarmupProfile}
                        >
                            Load Warmup: {warmupProfileName}
                        </Button>
                    )}
                    {cooldownProfileName && (
                        <Button
                            size="small"
                            variant="outlined"
                            disabled={bleBusy}
                            onClick={onSendCooldownProfile}
                        >
                            Load Cooldown: {cooldownProfileName}
                        </Button>
                    )}
                </Stack>
            )}

            {/* Live Pro Metrics Strip (Measured vs Estimated clearly labeled) */}
            <Stack
                direction="row"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
                sx={{ mb: 2 }}
            >
                <Chip
                    color="primary"
                    label={`Est. Inlet RoR: ${currentRor !== null ? `${toDisplayRor(currentRor).toFixed(1)}°${tempUnit}/min` : "—"}`}
                />
                <Chip
                    color={
                        latest?.tempAboveC && latest.tempAboveC > 0
                            ? "secondary"
                            : "default"
                    }
                    variant={
                        latest?.tempAboveC && latest.tempAboveC > 0
                            ? "filled"
                            : "outlined"
                    }
                    label={`Measured Upper Probe: ${
                        latest?.tempAboveC && latest.tempAboveC > 0
                            ? `${toDisplayTemp(latest.tempAboveC).toFixed(1)}°${tempUnit}`
                            : "0.0 (inactive)"
                    }`}
                />
                <Chip
                    color={dtrPct !== null ? "secondary" : "default"}
                    variant={dtrPct !== null ? "filled" : "outlined"}
                    label={`Dev: ${devSeconds !== null ? `${Math.round(devSeconds)}s (${dtrPct?.toFixed(1)}% DTR)` : "Mark 1C"}`}
                />
                <Chip
                    label={`Measured Monotonic: ${metrics.monotonicityPct.toFixed(0)}%`}
                    color={
                        metrics.monotonicityPct >= 90
                            ? "success"
                            : metrics.monotonicityPct >= 75
                              ? "warning"
                              : "error"
                    }
                />
                <Chip
                    variant="outlined"
                    label={`Est. Energy: ${metrics.totalEnergyKj.toFixed(1)} kJ`}
                />
                {latestVirtualBean && (
                    <Chip
                        variant="outlined"
                        color="secondary"
                        label={`Est. Bean Model: ${toDisplayTemp(latestVirtualBean.beanTempC).toFixed(1)}°${tempUnit}`}
                    />
                )}
                {repeatability && (
                    <Chip
                        color={
                            repeatability.scorePct >= 90
                                ? "success"
                                : repeatability.scorePct >= 75
                                  ? "warning"
                                  : "error"
                        }
                        label={`Inlet Match vs Ref: ${repeatability.scorePct.toFixed(0)}% (RMS ${repeatability.rmsDiffC.toFixed(2)}°C)`}
                    />
                )}
                {thermalSoak && currentTime < 5 && (
                    <Chip
                        color={thermalSoak.ready ? "success" : "warning"}
                        variant={thermalSoak.ready ? "filled" : "outlined"}
                        label={
                            thermalSoak.ready
                                ? "Thermal Soak: Ready to Charge"
                                : `Soak Δ: Inlet ${thermalSoak.inletDelta >= 0 ? "+" : ""}${thermalSoak.inletDelta.toFixed(1)}°C${
                                      thermalSoak.boardDelta !== null
                                          ? ` · Board ${thermalSoak.boardDelta >= 0 ? "+" : ""}${thermalSoak.boardDelta.toFixed(1)}°C`
                                          : ""
                                  }`
                        }
                    />
                )}
                <Chip
                    variant="outlined"
                    label={`RMS Err: ${metrics.rmsTrackingErrorC.toFixed(2)}°C`}
                />
                <Chip
                    variant="outlined"
                    label={`Heater σ: ${metrics.heaterStdDev.toFixed(1)}%`}
                />
                {metrics.fanRpmRmsError !== null && (
                    <Chip
                        variant="outlined"
                        label={`Fan RPM Err: ${Math.round(metrics.fanRpmRmsError)}`}
                    />
                )}
                {latest && (
                    <Chip
                        size="small"
                        variant="outlined"
                        label={`PID-J: P=${latest.p ?? "-"} I=${latest.i ?? "-"} D=${latest.d ?? "-"} J=${latest.j ?? "-"}`}
                    />
                )}
            </Stack>

            {/* Pro Mid-Roast Live Controls + Reference Overlay Selector */}
            <Box
                sx={{
                    p: 1.5,
                    mb: 2,
                    borderRadius: 1.5,
                    bgcolor: "action.hover",
                }}
            >
                <Stack
                    direction={{ xs: "column", lg: "row" }}
                    spacing={1.5}
                    alignItems={{ xs: "stretch", lg: "center" }}
                    justifyContent="space-between"
                >
                    <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                    >
                        <FormControl size="small" sx={{ minWidth: 145 }}>
                            <InputLabel>Target Dev</InputLabel>
                            <Select
                                label="Target Dev"
                                value={targetDevMode}
                                onChange={(e) =>
                                    setTargetDevMode(
                                        e.target.value as "seconds" | "dtr",
                                    )
                                }
                            >
                                <MenuItem value="seconds">Sec After 1C</MenuItem>
                                <MenuItem value="dtr">Target DTR %</MenuItem>
                            </Select>
                        </FormControl>

                        {targetDevMode === "seconds" ? (
                            <TextField
                                size="small"
                                type="number"
                                label="+Sec after 1C"
                                value={targetDevSeconds}
                                onChange={(e) =>
                                    setTargetDevSeconds(
                                        Number(e.target.value) || 30,
                                    )
                                }
                                sx={{ width: 120 }}
                            />
                        ) : (
                            <TextField
                                size="small"
                                type="number"
                                label="Target DTR %"
                                value={targetDtrPct}
                                onChange={(e) =>
                                    setTargetDtrPct(Number(e.target.value) || 18)
                                }
                                sx={{ width: 120 }}
                            />
                        )}

                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<TrackChangesIcon />}
                            disabled={
                                liveControlsDisabled ||
                                computedTargetDropSec === null
                            }
                            onClick={() => {
                                if (computedTargetDropSec === null) return;
                                onApplyTargetDropTime(computedTargetDropSec);
                                setLiveActionMsg(
                                    `Sent live drop target: ${formatSec(computedTargetDropSec)}`,
                                );
                            }}
                        >
                            {computedTargetDropSec !== null
                                ? `Set Drop @ ${formatSec(computedTargetDropSec)}`
                                : "Set Drop (Mark 1C First)"}
                        </Button>
                    </Stack>

                    <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                    >
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<AddAlarmIcon />}
                            disabled={liveControlsDisabled}
                            onClick={() => {
                                onExtendRoast(15);
                                setLiveActionMsg("Extended active profile by +15s.");
                            }}
                        >
                            +15s
                        </Button>
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<AddAlarmIcon />}
                            disabled={liveControlsDisabled}
                            onClick={() => {
                                onExtendRoast(30);
                                setLiveActionMsg("Extended active profile by +30s.");
                            }}
                        >
                            +30s
                        </Button>
                        <Button
                            size="small"
                            variant="contained"
                            color="error"
                            startIcon={<StopCircleIcon />}
                            disabled={liveControlsDisabled || !latest}
                            onClick={() => {
                                onDropNow();
                                setLiveActionMsg(
                                    "Sent immediate Drop Now (cooldown transition).",
                                );
                            }}
                        >
                            Drop Now
                        </Button>

                        <FormControl size="small" sx={{ minWidth: 190 }}>
                            <InputLabel>Reference Overlay</InputLabel>
                            <Select
                                label="Reference Overlay"
                                value={referenceLogId}
                                onChange={(e) =>
                                    setReferenceLogId(e.target.value)
                                }
                            >
                                <MenuItem value="">None</MenuItem>
                                {savedLogs.map((log) => (
                                    <MenuItem key={log.id} value={log.id}>
                                        {log.profileName} (
                                        {log.roastedAt.slice(5, 16).replace("T", " ")}
                                        )
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Stack>
                </Stack>
            </Box>

            {liveActionMsg && (
                <Alert
                    severity="info"
                    sx={{ mb: 2 }}
                    onClose={() => setLiveActionMsg(null)}
                >
                    {liveActionMsg}
                </Alert>
            )}

            {samples.length > 1 ? (
                <Stack spacing={2}>
                    <Box sx={{ height: 240 }}>
                        <Line
                            data={rorAndRefChartData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    x: {
                                        type: "linear",
                                        title: {
                                            display: true,
                                            text: "Roast Time (s)",
                                        },
                                    },
                                    temp: {
                                        position: "left",
                                        title: {
                                            display: true,
                                            text: `Inlet Temp (°${tempUnit})`,
                                        },
                                    },
                                    ror: {
                                        position: "right",
                                        grid: { drawOnChartArea: false },
                                        title: {
                                            display: true,
                                            text: `RoR (°${tempUnit}/min)`,
                                        },
                                    },
                                },
                            }}
                        />
                    </Box>
                    <Divider />
                    <Box sx={{ height: 200 }}>
                        <Line
                            data={pidChartData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    x: {
                                        type: "linear",
                                        title: {
                                            display: true,
                                            text: "Roast Time (s)",
                                        },
                                    },
                                    pct: {
                                        position: "left",
                                        min: 0,
                                        max: 100,
                                        title: {
                                            display: true,
                                            text: "Heater (%)",
                                        },
                                    },
                                    err: {
                                        position: "right",
                                        grid: { drawOnChartArea: false },
                                        title: {
                                            display: true,
                                            text: "Temp - Setpoint (°C)",
                                        },
                                    },
                                },
                            }}
                        />
                    </Box>
                </Stack>
            ) : (
                <Typography variant="body2" color="text.secondary">
                    Start live telemetry above to view Live RoR, DTR %, Reference
                    Roast overlay, and PID-J heater smoothness in real time.
                </Typography>
            )}
        </Paper>
    );
}
