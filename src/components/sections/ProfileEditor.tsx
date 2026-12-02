import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Alert from "@mui/material/Alert";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import HistoryIcon from "@mui/icons-material/History";
import SaveIcon from "@mui/icons-material/Save";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import type {
    DropPreset,
    LibraryProfile,
    ProfileRevision,
} from "../../ikawamod/types";
import { ProfileChart } from "../chart/ProfileChart";
import { TemperaturePointsTable } from "../tables/TemperaturePointsTable";
import { AirflowPointsTable } from "../tables/AirflowPointsTable";

interface ProfileEditorProps {
    profile: any;
    lastParsedWasPro: boolean;
    isDownsampledForHome: boolean;
    setProfile: (updater: any) => void;
    chartRef: React.MutableRefObject<any>;
    chartData: any;
    chartOptions: any;
    dragInfo: { idx: number; secs: number; rawX: number; rawY: number } | null;
    handlePointerDown: (e: any) => void;
    handlePointerMove: (e: any) => void;
    handleAirPointerMove: (e: any) => void;
    handlePointerUp: () => void;
    tempUnit: "C" | "F";
    setTempUnit: (v: "C" | "F") => void;
    snapEnabled: boolean;
    setSnapEnabled: (v: boolean) => void;
    tempUnitLabel: string;
    points: Array<{ index: number; x: number; y: number }>;
    displayAirflowPoints: Array<{
        index: number;
        x: number;
        y: number;
        source: "annotation" | "meta";
    }>;
    maxRoastSeconds: number;
    maxTempDisplay: number;
    addPoint: () => void;
    addAirflowPoint: () => void;
    setPointTimeSeconds: (idx: number, value: string) => void;
    setPointTempDegrees: (idx: number, value: string) => void;
    removePoint: (idx: number) => void;
    tempToDisplay: (celsius: number) => number;
    lastAnnotationIndex: number;
    setAirflowTimeSeconds: (
        idx: number,
        value: string,
        source?: "annotation" | "meta",
    ) => void;
    airflowRawToPercent: (raw: number) => number;
    airflowPercentToRaw: (pct: number) => number;
    updateAirflowPoint: (
        idx: number,
        field: "x" | "y",
        val: number,
        source?: "annotation" | "meta",
    ) => void;
    removeAirflowPoint: (idx: number) => void;
    isValid: boolean;
    validationErrors: string[];
    canDirectBleSend: boolean;
    canOpenInHome: boolean;
    homeExportReason: string;
    activeLibraryItem?: LibraryProfile | null;
    libraryProfiles?: LibraryProfile[];
    overlayProfileIds?: string[];
    onChangeOverlayProfileIds?: (ids: string[]) => void;
    onSaveAsNextRevision?: (note: string) => void;
    onLoadRevision?: (rev: ProfileRevision) => void;
    onAddDropPreset?: (preset: DropPreset) => void;
    onDeleteDropPreset?: (presetId: string) => void;
}

export function ProfileEditor({
    profile,
    lastParsedWasPro,
    isDownsampledForHome,
    setProfile,
    chartRef,
    chartData,
    chartOptions,
    dragInfo,
    handlePointerDown,
    handlePointerMove,
    handleAirPointerMove,
    handlePointerUp,
    tempUnit,
    setTempUnit,
    snapEnabled,
    setSnapEnabled,
    tempUnitLabel,
    points,
    displayAirflowPoints,
    maxRoastSeconds,
    maxTempDisplay,
    addPoint,
    addAirflowPoint,
    setPointTimeSeconds,
    setPointTempDegrees,
    removePoint,
    tempToDisplay,
    lastAnnotationIndex,
    setAirflowTimeSeconds,
    airflowRawToPercent,
    airflowPercentToRaw,
    updateAirflowPoint,
    removeAirflowPoint,
    isValid,
    validationErrors,
    canDirectBleSend,
    canOpenInHome,
    homeExportReason,
    activeLibraryItem,
    libraryProfiles = [],
    overlayProfileIds = [],
    onChangeOverlayProfileIds,
    onSaveAsNextRevision,
    onLoadRevision,
    onAddDropPreset,
    onDeleteDropPreset,
}: ProfileEditorProps) {
    const [selectedPointIdx, setSelectedPointIdx] = useState<number>(0);
    const [selectedSegmentIdx, setSelectedSegmentIdx] = useState<number | null>(
        null,
    );
    const [revNote, setRevNote] = useState<string>("");
    const [dialInMsg, setDialInMsg] = useState<string | null>(null);
    const [presetLabel, setPresetLabel] = useState<string>("Light Sweet Spot");
    const [presetTimeSec, setPresetTimeSec] = useState<number>(340);
    const activePt =
        points.find((p) => p.index === selectedPointIdx) ?? points[0] ?? null;

    const nudgeTime = (deltaSec: number) => {
        if (!activePt || activePt.index === 0) return;
        const curSec = Math.round(activePt.x / 10);
        setPointTimeSeconds(activePt.index, String(Math.max(1, curSec + deltaSec)));
    };

    const nudgeTemp = (deltaDeg: number) => {
        if (!activePt) return;
        const curDeg = Math.round(tempToDisplay(activePt.y / 10));
        setPointTempDegrees(activePt.index, String(curDeg + deltaDeg));
    };

    // Phase-duration scaler (Drying / Maillard / Development)
    const totalSec =
        points.length > 0 ? Math.max(1, points[points.length - 1].x / 10) : 0;
    const [dryRatio, setDryRatio] = useState<number>(0.4);
    const [mailRatio, setMailRatio] = useState<number>(0.39);
    const dryEndSec = totalSec * dryRatio;
    const mailEndSec = totalSec * Math.min(0.95, dryRatio + mailRatio);
    const devSec = Math.max(0, totalSec - mailEndSec);

    const fmtSec = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = Math.round(sec % 60);
        return `${m}:${String(s).padStart(2, "0")}`;
    };

    const scalePhase = (
        phase: "drying" | "maillard" | "development",
        deltaSec: number,
    ) => {
        if (!profile || points.length < 2) return;
        const t0 = 0;
        const t1 = dryEndSec;
        const t2 = mailEndSec;
        const t3 = totalSec;

        const [pStart, pEnd] =
            phase === "drying"
                ? [t0, t1]
                : phase === "maillard"
                  ? [t1, t2]
                  : [t2, t3];
        const oldDur = Math.max(5, pEnd - pStart);
        const newDur = Math.max(10, oldDur + deltaSec);
        const actualDelta = newDur - oldDur;
        if (Math.abs(actualDelta) < 0.5) return;
        if (totalSec + actualDelta > maxRoastSeconds) return;

        const mapTime = (tSec: number) => {
            if (tSec <= pStart) return tSec;
            if (tSec <= pEnd) {
                return pStart + ((tSec - pStart) / oldDur) * newDur;
            }
            return tSec + actualDelta;
        };

        const nextTotal = totalSec + actualDelta;
        const nextDryEnd =
            phase === "drying" ? t1 + actualDelta : t1;
        const nextMailEnd =
            phase === "development" ? t2 : t2 + actualDelta;
        setDryRatio(Math.min(0.8, Math.max(0.1, nextDryEnd / nextTotal)));
        setMailRatio(
            Math.min(
                0.8,
                Math.max(0.1, (nextMailEnd - nextDryEnd) / nextTotal),
            ),
        );

        setProfile((prev: any) => {
            if (!prev) return prev;
            const mapArr = (arr: any[]) =>
                (arr || []).map((pt: any, idx: number) => ({
                    ...pt,
                    x: idx === 0 ? 0 : Math.round(mapTime(pt.x / 10) * 10),
                }));
            const nextCurve = mapArr(prev.curve_points);
            const nextAir = mapArr(prev.annotations);
            const nextMeta = (prev.meta_points || []).map((pt: any) => ({
                ...pt,
                x: Math.round((pt.x / 10 + actualDelta) * 10),
            }));
            return {
                ...prev,
                curve_points: nextCurve,
                annotations: nextAir,
                meta_points: nextMeta,
            };
        });
    };

    const shiftTempRange = (
        minFrac: number,
        maxFrac: number,
        deltaC: number,
    ) => {
        if (!profile || points.length < 2) return;
        const deltaRaw = Math.round(deltaC * 10);
        setProfile((prev: any) => {
            if (!prev) return prev;
            const pts = prev.curve_points || [];
            const endX = pts.length > 0 ? Math.max(1, pts[pts.length - 1].x) : 1;
            const nextCurve = pts.map((pt: any, idx: number) => {
                if (idx === 0) return pt;
                const frac = pt.x / endX;
                if (frac >= minFrac && frac <= maxFrac) {
                    return {
                        ...pt,
                        y: Math.min(2850, Math.max(300, pt.y + deltaRaw)),
                    };
                }
                return pt;
            });
            return { ...prev, curve_points: nextCurve };
        });
    };

    const applyDialIn = (
        id:
            | "sour"
            | "baked"
            | "roasty"
            | "fc_fast"
            | "fc_slow",
    ) => {
        if (id === "sour") {
            scalePhase("development", 10);
            shiftTempRange(0.7, 1.0, 2);
            setDialInMsg("Applied: +10s Development & +2°C finish for sweeter development.");
        } else if (id === "baked") {
            scalePhase("maillard", -10);
            shiftTempRange(0.45, 0.85, 3);
            setDialInMsg("Applied: -10s Maillard & +3°C mid-roast push to restore momentum.");
        } else if (id === "roasty") {
            scalePhase("development", -10);
            shiftTempRange(0.7, 1.0, -4);
            setDialInMsg("Applied: -10s Development & -4°C finish to clean up roastiness.");
        } else if (id === "fc_fast") {
            scalePhase("drying", 10);
            shiftTempRange(0.1, 0.5, -3);
            setDialInMsg("Applied: +10s Drying & -3°C early ramp to slow approach to 1C.");
        } else if (id === "fc_slow") {
            scalePhase("drying", -10);
            shiftTempRange(0.1, 0.5, 4);
            setDialInMsg("Applied: -10s Drying & +4°C early ramp to reach 1C earlier.");
        }
    };

    const nextRevNumber =
        (activeLibraryItem?.revisions?.length ?? 0) + 1;

    // Build segment descriptors (between consecutive temp points)
    const segments = points.slice(0, -1).map((a, idx) => {
        const b = points[idx + 1];
        const startSec = a.x / 10;
        const endSec = b.x / 10;
        const durSec = Math.max(1, endSec - startSec);
        const startTempC = a.y / 10;
        const endTempC = b.y / 10;
        const rorCPerMin = ((endTempC - startTempC) / durSec) * 60;
        return {
            idx,
            startPointIndex: a.index,
            endPointIndex: b.index,
            startSec,
            endSec,
            durSec,
            startTempC,
            endTempC,
            rorCPerMin,
        };
    });

    const activeSeg =
        selectedSegmentIdx !== null ? segments[selectedSegmentIdx] ?? null : null;

    const updateSegmentRor = (segIdx: number, newRorDisplay: number) => {
        const seg = segments[segIdx];
        if (!seg) return;
        const newRorC = tempUnit === "F" ? newRorDisplay / 1.8 : newRorDisplay;
        const nextEndTempC = seg.startTempC + (newRorC / 60) * seg.durSec;
        setPointTempDegrees(
            seg.endPointIndex,
            String(Math.round(tempToDisplay(nextEndTempC))),
        );
    };

    const applyDropPresetTime = (dropSeconds: number) => {
        if (!profile || points.length < 2) return;
        const dropX = Math.round(Math.max(10, dropSeconds) * 10);
        setProfile((prev: any) => {
            if (!prev) return prev;
            const pts = [...(prev.curve_points || [])].sort((a, b) => a.x - b.x);
            let dropY = pts[pts.length - 1].y;
            for (let i = 1; i < pts.length; i++) {
                if (pts[i].x >= dropX) {
                    const a = pts[i - 1];
                    const b = pts[i];
                    const frac = b.x > a.x ? (dropX - a.x) / (b.x - a.x) : 1;
                    dropY = Math.round(a.y + frac * (b.y - a.y));
                    break;
                }
            }
            const nextCurve = [
                ...pts.filter((p) => p.x < dropX),
                { x: dropX, y: dropY },
            ];
            const fanPts = [...(prev.annotations || [])].sort((a, b) => a.x - b.x);
            const lastFanY = fanPts.length > 0 ? fanPts[fanPts.length - 1].y : 200;
            const nextFan = [
                ...fanPts.filter((p) => p.x < dropX),
                { x: dropX, y: lastFanY },
            ];
            return {
                ...prev,
                curve_points: nextCurve,
                annotations: nextFan,
                meta_points: [{ x: dropX + 900, y: prev.meta_points?.[0]?.y ?? 205 }],
            };
        });
    };

    return (
        <>
            <div className="controls" style={{ alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                    <Box sx={{ mb: 2 }} />
                    {lastParsedWasPro && profile && !isDownsampledForHome && (
                        <Alert severity="info" sx={{ mb: 1 }}>
                            Pro profile detected. Direct roaster send is
                            available, but IKAWA Home export still requires Pro
                            to Home conversion.
                        </Alert>
                    )}
                    {isDownsampledForHome && profile && (
                        <Typography
                            variant="body2"
                            color="success.main"
                            sx={{ mb: 1 }}
                        >
                            Downsampled to Home-compatible profile.
                        </Typography>
                    )}
                    {profile && (
                        <Box sx={{ display: "grid", gap: 1, mb: 1 }}>
                            <Alert
                                severity={canDirectBleSend ? "success" : "warning"}
                            >
                                {canDirectBleSend
                                    ? "Direct roaster send is available for this profile."
                                    : "Direct roaster send is blocked until the validation issues below are fixed."}
                            </Alert>
                            <Alert
                                severity={canOpenInHome ? "success" : "info"}
                            >
                                {canOpenInHome
                                    ? "IKAWA Home share-link export is available."
                                    : homeExportReason ||
                                      "IKAWA Home share-link export is not currently available."}
                            </Alert>
                        </Box>
                    )}
                </div>
            </div>

            <TextField
                label="Coffee name"
                value={profile.profile_name || ""}
                onChange={(e) =>
                    setProfile((prev: any) => ({
                        ...prev,
                        profile_name: e.target.value,
                    }))
                }
                variant="outlined"
                size="small"
                fullWidth
                sx={{ mt: 2, mb: 1 }}
            />
            <TextField
                label="Origin (Optional)"
                value={profile.metadata?.origin || profile.metadata?.farm || ""}
                onChange={(e) =>
                    setProfile((prev: any) => ({
                        ...prev,
                        metadata: {
                            ...(prev.metadata || {}),
                            origin: e.target.value,
                        },
                    }))
                }
                variant="outlined"
                size="small"
                fullWidth
                sx={{ mb: 1 }}
            />

            {/* Revision History, Profile Overlay & Save as Rev N+1 */}
            {onSaveAsNextRevision && (
                <Paper variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
                    <Stack
                        direction={{ xs: "column", md: "row" }}
                        spacing={1.25}
                        alignItems={{ xs: "stretch", md: "center" }}
                        justifyContent="space-between"
                    >
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            <HistoryIcon fontSize="small" color="action" />
                            <Typography variant="body2" fontWeight={700}>
                                {activeLibraryItem
                                    ? `${activeLibraryItem.name} (rev ${activeLibraryItem.revisions?.length || 1})`
                                    : "Unsaved Draft"}
                            </Typography>
                            {onChangeOverlayProfileIds &&
                                libraryProfiles.length > 0 && (
                                    <FormControl size="small" sx={{ minWidth: 185 }}>
                                        <InputLabel>Overlay Profile</InputLabel>
                                        <Select
                                            label="Overlay Profile"
                                            value={overlayProfileIds[0] || ""}
                                            onChange={(e) => {
                                                const v = e.target.value;
                                                onChangeOverlayProfileIds(
                                                    v ? [v] : [],
                                                );
                                            }}
                                        >
                                            <MenuItem value="">None</MenuItem>
                                            {libraryProfiles.map((lp) => (
                                                <MenuItem key={lp.id} value={lp.id}>
                                                    {lp.name}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}
                            {activeLibraryItem?.revisions &&
                                activeLibraryItem.revisions.length > 0 &&
                                onLoadRevision && (
                                    <FormControl size="small" sx={{ minWidth: 150 }}>
                                        <InputLabel>Load Revision</InputLabel>
                                        <Select
                                            label="Load Revision"
                                            value=""
                                            onChange={(e) => {
                                                const r =
                                                    activeLibraryItem.revisions?.find(
                                                        (x) =>
                                                            x.rev ===
                                                            Number(e.target.value),
                                                    );
                                                if (r) onLoadRevision(r);
                                            }}
                                        >
                                            {activeLibraryItem.revisions.map((r) => (
                                                <MenuItem key={r.rev} value={r.rev}>
                                                    rev {r.rev}
                                                    {r.note ? ` — ${r.note}` : ""}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                            <TextField
                                size="small"
                                placeholder="Revision note (e.g. +10s dev)"
                                value={revNote}
                                onChange={(e) => setRevNote(e.target.value)}
                                sx={{ minWidth: 200 }}
                            />
                            <Button
                                size="small"
                                variant="contained"
                                startIcon={<SaveIcon />}
                                onClick={() => {
                                    onSaveAsNextRevision(revNote.trim());
                                    setRevNote("");
                                }}
                            >
                                Save as rev {activeLibraryItem ? nextRevNumber : 1}
                            </Button>
                        </Stack>
                    </Stack>
                </Paper>
            )}

            <Box
                sx={{
                    position: "sticky",
                    top: { xs: 8, sm: 12, lg: 16 },
                    zIndex: 2,
                    backgroundColor: "background.paper",
                    pb: 1,
                    mb: 1,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                }}
            >
                <ProfileChart
                    chartRef={chartRef}
                    chartData={chartData}
                    chartOptions={chartOptions}
                    dragInfo={dragInfo}
                    handlePointerDown={handlePointerDown}
                    handlePointerMove={handlePointerMove}
                    handleAirPointerMove={handleAirPointerMove}
                    handlePointerUp={handlePointerUp}
                />

                {points.length >= 2 && (
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1}
                        sx={{ mt: 1 }}
                    >
                        {(
                            [
                                {
                                    key: "drying" as const,
                                    label: "Drying",
                                    dur: dryEndSec,
                                    pct: (dryEndSec / totalSec) * 100,
                                },
                                {
                                    key: "maillard" as const,
                                    label: "Maillard",
                                    dur: mailEndSec - dryEndSec,
                                    pct:
                                        ((mailEndSec - dryEndSec) / totalSec) *
                                        100,
                                },
                                {
                                    key: "development" as const,
                                    label: "Development",
                                    dur: devSec,
                                    pct: (devSec / totalSec) * 100,
                                },
                            ] as const
                        ).map((ph) => (
                            <Paper
                                key={ph.key}
                                variant="outlined"
                                sx={{
                                    px: 1.5,
                                    py: 0.75,
                                    flex: 1,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                }}
                            >
                                <Box>
                                    <Typography
                                        variant="caption"
                                        fontWeight={700}
                                        display="block"
                                    >
                                        {ph.label}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {fmtSec(ph.dur)} · {Math.round(ph.pct)}%
                                    </Typography>
                                </Box>
                                <Stack direction="row" spacing={0.25}>
                                    <Tooltip title={`Shorten ${ph.label} by 5s`}>
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                scalePhase(ph.key, -5)
                                            }
                                        >
                                            <RemoveIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={`Extend ${ph.label} by 5s`}>
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                scalePhase(ph.key, 5)
                                            }
                                        >
                                            <AddIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Stack>
                            </Paper>
                        ))}
                    </Stack>
                )}

                {points.length >= 2 && (
                    <Box sx={{ mt: 1 }}>
                        <Stack
                            direction="row"
                            spacing={0.75}
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                        >
                            <Chip
                                size="small"
                                icon={<AutoFixHighIcon fontSize="small" />}
                                label="Dial In:"
                                variant="outlined"
                                color="primary"
                            />
                            <Chip
                                size="small"
                                label="Sour / Underdev"
                                onClick={() => applyDialIn("sour")}
                            />
                            <Chip
                                size="small"
                                label="Baked / Flat"
                                onClick={() => applyDialIn("baked")}
                            />
                            <Chip
                                size="small"
                                label="Roasty / Bitter"
                                onClick={() => applyDialIn("roasty")}
                            />
                            <Chip
                                size="small"
                                label="1C Too Fast"
                                onClick={() => applyDialIn("fc_fast")}
                            />
                            <Chip
                                size="small"
                                label="1C Too Slow"
                                onClick={() => applyDialIn("fc_slow")}
                            />
                        </Stack>
                        {dialInMsg && (
                            <Alert
                                severity="info"
                                sx={{ mt: 1, py: 0 }}
                                onClose={() => setDialInMsg(null)}
                            >
                                {dialInMsg}
                            </Alert>
                        )}
                    </Box>
                )}

                {/* Clickable Segment Inspector (Start Temp / End Temp / RoR) */}
                {segments.length > 0 && (
                    <Box sx={{ mt: 1 }}>
                        <Stack
                            direction="row"
                            spacing={0.5}
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                        >
                            <Typography variant="caption" fontWeight={700} sx={{ mr: 0.5 }}>
                                Segments:
                            </Typography>
                            {segments.map((seg) => {
                                const rorDisp =
                                    tempUnit === "F"
                                        ? seg.rorCPerMin * 1.8
                                        : seg.rorCPerMin;
                                return (
                                    <Chip
                                        key={seg.idx}
                                        size="small"
                                        variant={
                                            selectedSegmentIdx === seg.idx
                                                ? "filled"
                                                : "outlined"
                                        }
                                        color={
                                            selectedSegmentIdx === seg.idx
                                                ? "secondary"
                                                : "default"
                                        }
                                        label={`S${seg.idx + 1} (${fmtSec(seg.startSec)}–${fmtSec(seg.endSec)} · ${rorDisp >= 0 ? "+" : ""}${rorDisp.toFixed(1)}${tempUnitLabel}/m)`}
                                        onClick={() =>
                                            setSelectedSegmentIdx(
                                                selectedSegmentIdx === seg.idx
                                                    ? null
                                                    : seg.idx,
                                            )
                                        }
                                    />
                                );
                            })}
                        </Stack>
                        {activeSeg && (
                            <Paper
                                variant="outlined"
                                sx={{ p: 1.25, mt: 1, bgcolor: "action.hover" }}
                            >
                                <Stack
                                    direction={{ xs: "column", sm: "row" }}
                                    spacing={1}
                                    alignItems="center"
                                    flexWrap="wrap"
                                >
                                    <Typography variant="caption" fontWeight={700}>
                                        Segment {activeSeg.idx + 1} ({fmtSec(activeSeg.durSec)})
                                    </Typography>
                                    <TextField
                                        size="small"
                                        type="number"
                                        label={`Start (${tempUnitLabel})`}
                                        disabled={activeSeg.startPointIndex === 0}
                                        value={Math.round(
                                            tempToDisplay(activeSeg.startTempC),
                                        )}
                                        onChange={(e) =>
                                            setPointTempDegrees(
                                                activeSeg.startPointIndex,
                                                e.target.value,
                                            )
                                        }
                                        sx={{ width: 105 }}
                                    />
                                    <TextField
                                        size="small"
                                        type="number"
                                        label={`End (${tempUnitLabel})`}
                                        value={Math.round(
                                            tempToDisplay(activeSeg.endTempC),
                                        )}
                                        onChange={(e) =>
                                            setPointTempDegrees(
                                                activeSeg.endPointIndex,
                                                e.target.value,
                                            )
                                        }
                                        sx={{ width: 105 }}
                                    />
                                    <TextField
                                        size="small"
                                        type="number"
                                        label={`RoR (${tempUnitLabel}/min)`}
                                        value={Number(
                                            (tempUnit === "F"
                                                ? activeSeg.rorCPerMin * 1.8
                                                : activeSeg.rorCPerMin
                                            ).toFixed(1),
                                        )}
                                        onChange={(e) =>
                                            updateSegmentRor(
                                                activeSeg.idx,
                                                Number(e.target.value) || 0,
                                            )
                                        }
                                        sx={{ width: 130 }}
                                    />
                                </Stack>
                            </Paper>
                        )}
                    </Box>
                )}

                {/* Preset Drop Stops inside a Profile (for Omni / Batching) */}
                {activeLibraryItem && onAddDropPreset && (
                    <Box sx={{ mt: 1 }}>
                        <Stack
                            direction="row"
                            spacing={0.75}
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                        >
                            <Typography variant="caption" fontWeight={700}>
                                Drop Presets:
                            </Typography>
                            {(activeLibraryItem.dropPresets || []).map((dp) => (
                                <Chip
                                    key={dp.id}
                                    size="small"
                                    color="success"
                                    variant="outlined"
                                    label={`${dp.label} @ ${fmtSec(dp.timeSeconds)}`}
                                    onClick={() => applyDropPresetTime(dp.timeSeconds)}
                                    onDelete={
                                        onDeleteDropPreset
                                            ? () => onDeleteDropPreset(dp.id)
                                            : undefined
                                    }
                                />
                            ))}
                            <TextField
                                size="small"
                                placeholder="Preset name"
                                value={presetLabel}
                                onChange={(e) => setPresetLabel(e.target.value)}
                                sx={{ width: 135 }}
                            />
                            <TextField
                                size="small"
                                type="number"
                                label="Drop (s)"
                                value={presetTimeSec}
                                onChange={(e) =>
                                    setPresetTimeSec(Number(e.target.value) || 300)
                                }
                                sx={{ width: 95 }}
                            />
                            <Button
                                size="small"
                                variant="outlined"
                                onClick={() =>
                                    onAddDropPreset({
                                        id: `dp_${Date.now()}`,
                                        label: presetLabel.trim() || "Drop",
                                        mode: "time",
                                        timeSeconds: presetTimeSec,
                                        tempC: 220,
                                    })
                                }
                            >
                                + Preset
                            </Button>
                        </Stack>
                    </Box>
                )}
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        mt: 1,
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                    }}
                >
                    <ToggleButtonGroup
                        size="small"
                        value={tempUnit}
                        exclusive
                        onChange={(_, v) => v && setTempUnit(v)}
                    >
                        <ToggleButton value="C">°C</ToggleButton>
                        <ToggleButton value="F">°F</ToggleButton>
                    </ToggleButtonGroup>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={snapEnabled}
                                onChange={(e) => setSnapEnabled(e.target.checked)}
                                size="small"
                            />
                        }
                        label={`Snap 1s / 1${tempUnitLabel}`}
                    />
                </Box>

                {points.length > 0 && activePt && (
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1.5}
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{
                            mt: 1.5,
                            p: 1.25,
                            borderRadius: 1.5,
                            bgcolor: "action.hover",
                        }}
                    >
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {points.map((pt) => (
                                <Chip
                                    key={pt.index}
                                    size="small"
                                    label={`Pt ${pt.index + 1}: ${Math.round(pt.x / 10)}s · ${Math.round(tempToDisplay(pt.y / 10))}${tempUnitLabel}`}
                                    color={
                                        pt.index === activePt.index
                                            ? "primary"
                                            : "default"
                                    }
                                    onClick={() => setSelectedPointIdx(pt.index)}
                                />
                            ))}
                        </Stack>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                            <Tooltip title="-1 second">
                                <span>
                                    <IconButton
                                        size="small"
                                        disabled={activePt.index === 0}
                                        onClick={() => nudgeTime(-1)}
                                    >
                                        <ArrowBackIcon fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                            <Stack spacing={0.25}>
                                <Tooltip title={`+1${tempUnitLabel}`}>
                                    <IconButton
                                        size="small"
                                        onClick={() => nudgeTemp(1)}
                                    >
                                        <ArrowUpwardIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title={`-1${tempUnitLabel}`}>
                                    <IconButton
                                        size="small"
                                        onClick={() => nudgeTemp(-1)}
                                    >
                                        <ArrowDownwardIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                            <Tooltip title="+1 second">
                                <span>
                                    <IconButton
                                        size="small"
                                        disabled={activePt.index === 0}
                                        onClick={() => nudgeTime(1)}
                                    >
                                        <ArrowForwardIcon fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        </Stack>
                    </Stack>
                )}
            </Box>

            <TemperaturePointsTable
                points={points}
                tempUnitLabel={tempUnitLabel}
                maxRoastSeconds={maxRoastSeconds}
                maxTempDisplay={maxTempDisplay}
                addPoint={addPoint}
                setPointTimeSeconds={setPointTimeSeconds}
                setPointTempDegrees={setPointTempDegrees}
                removePoint={removePoint}
                tempToDisplay={tempToDisplay}
            />

            <AirflowPointsTable
                displayAirflowPoints={displayAirflowPoints}
                maxRoastSeconds={maxRoastSeconds}
                lastAnnotationIndex={lastAnnotationIndex}
                addAirflowPoint={addAirflowPoint}
                setAirflowTimeSeconds={setAirflowTimeSeconds}
                airflowRawToPercent={airflowRawToPercent}
                airflowPercentToRaw={airflowPercentToRaw}
                updateAirflowPoint={updateAirflowPoint}
                removeAirflowPoint={removeAirflowPoint}
            />

            {profile.roast_markers && profile.roast_markers.length > 0 && (
                <Box sx={{ mb: 2, p: 2, background: "#fafafa", borderRadius: 1 }}>
                    <Typography variant="h6" sx={{ mb: 1 }}>
                        Roast Stages
                    </Typography>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                        {profile.roast_markers.map((m: any, i: number) => (
                            <Box
                                key={i}
                                sx={{ display: "flex", justifyContent: "space-between" }}
                            >
                                <div>
                                    <strong>{m.label || m.stage}</strong>
                                </div>
                                <div style={{ color: "text.secondary" }}>
                                    {typeof m.time_raw === "number"
                                        ? `${Math.floor(m.time_raw / 10 / 60)}:${String(
                                              Math.round((m.time_raw / 10) % 60),
                                          ).padStart(2, "0")} min`
                                        : "-"}
                                </div>
                            </Box>
                        ))}
                    </Box>
                </Box>
            )}

            {!isValid && (
                <Box sx={{ mb: 2 }}>
                    {validationErrors.map((err, i) => (
                        <Typography key={i} color="error" variant="body2">
                            {err}
                        </Typography>
                    ))}
                </Box>
            )}

            <Accordion
                sx={{ mt: 1 }}
                defaultExpanded={false}
                TransitionProps={{ unmountOnExit: true }}
            >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="body2">Parsed profile (debug)</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Box
                        component="pre"
                        sx={{
                            m: 0,
                            maxHeight: 200,
                            overflow: "auto",
                            p: 1,
                            borderRadius: 1,
                            backgroundColor: (theme) =>
                                theme.palette.mode === "dark"
                                    ? "rgba(9, 13, 17, 0.94)"
                                    : "rgba(18, 24, 28, 0.06)",
                            color: (theme) =>
                                theme.palette.mode === "dark"
                                    ? "rgb(208, 239, 227)"
                                    : theme.palette.text.primary,
                            fontFamily:
                                '"SFMono-Regular", "Menlo", "Consolas", monospace',
                            fontSize: 12,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                        }}
                    >
                        {JSON.stringify(profile, null, 2)}
                    </Box>
                </AccordionDetails>
            </Accordion>
        </>
    );
}
