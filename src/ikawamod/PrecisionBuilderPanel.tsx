import { useMemo, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import BluetoothConnectedIcon from "@mui/icons-material/BluetoothConnected";
import BookmarkAddIcon from "@mui/icons-material/BookmarkAdd";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditIcon from "@mui/icons-material/Edit";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { Line } from "react-chartjs-2";
import type { IkawaProfile } from "../types/profile";
import {
    compileBurnerStepsToProfile,
    compileGdmToProfile,
    compileRoRSegmentsToProfile,
    computeAucCMin,
    computeBatchAmbientOffsetC,
    estimateVirtualBeanCurve,
} from "./algorithms";
import type {
    BuilderSpec,
    BurnerBuilderSpec,
    DropTrigger,
    DropTriggerMode,
    GdmBuilderSpec,
    RoRBuilderSpec,
} from "./types";

interface PrecisionBuilderPanelProps {
    tempUnit: "C" | "F";
    setTempUnit: (v: "C" | "F") => void;
    bleConnected: boolean;
    bleBusy: boolean;
    initialSpec?: BuilderSpec | null;
    onLoadIntoEditor: (profile: IkawaProfile) => void;
    onSaveToLibrary: (profile: IkawaProfile, spec: BuilderSpec) => void;
    onSendToRoaster: (profile: IkawaProfile) => void;
}

const DEFAULT_ROR_SPEC: RoRBuilderSpec = {
    kind: "ror",
    name: "Steady RoR + 1C Runway",
    startTempC: 150,
    startFanPercent: 75,
    cooldownSeconds: 90,
    segments: [
        { id: "s1", label: "Drying", rorCPerMin: 24, durationSeconds: 90, fanPercent: 75 },
        { id: "s2", label: "Maillard", rorCPerMin: 16, durationSeconds: 120, fanPercent: 72 },
        { id: "s3", label: "Pre-1C", rorCPerMin: 10, durationSeconds: 90, fanPercent: 70 },
        { id: "s4", label: "Dev Runway (1:15)", rorCPerMin: 6, durationSeconds: 75, fanPercent: 68 },
    ],
    dropTrigger: {
        mode: "after_1c",
        totalTimeSeconds: 345,
        firstCrackSeconds: 300,
        afterFirstCrackSeconds: 43,
        targetTempC: 224,
    },
};

const DEFAULT_BURNER_SPEC: BurnerBuilderSpec = {
    kind: "burner",
    name: "Stepped Gas-Burner Fluid Bed",
    ambientTempC: 22,
    chargeTempC: 145,
    thermalTauSeconds: 35,
    cooldownSeconds: 90,
    steps: [
        { id: "b1", label: "High Charge", heatPowerPct: 88, fanPercent: 78, durationSeconds: 90 },
        { id: "b2", label: "Mid Maillard", heatPowerPct: 82, fanPercent: 75, durationSeconds: 110 },
        { id: "b3", label: "Approach 1C", heatPowerPct: 76, fanPercent: 72, durationSeconds: 90 },
        { id: "b4", label: "Dev Coast", heatPowerPct: 70, fanPercent: 70, durationSeconds: 75 },
    ],
    dropTrigger: {
        mode: "after_1c",
        totalTimeSeconds: 335,
        firstCrackSeconds: 290,
        afterFirstCrackSeconds: 45,
        targetTempC: 222,
    },
};

const DEFAULT_GDM_SPEC: GdmBuilderSpec = {
    kind: "gdm",
    name: "GDM528 Declining-RoR",
    curveK: 6,
    startTempC: 165,
    startTimeSeconds: 30,
    stopTempC: 255,
    dropTimeSeconds: 360,
    fanPercent: 80,
    cooldownSeconds: 90,
    dropTrigger: {
        mode: "none",
        totalTimeSeconds: 360,
        firstCrackSeconds: 300,
        afterFirstCrackSeconds: 45,
        targetTempC: 245,
    },
};

function formatSec(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
}

export function PrecisionBuilderPanel({
    tempUnit,
    setTempUnit,
    bleConnected,
    bleBusy,
    initialSpec,
    onLoadIntoEditor,
    onSaveToLibrary,
    onSendToRoaster,
}: PrecisionBuilderPanelProps) {
    const [mode, setMode] = useState<"ror" | "burner" | "gdm">(
        initialSpec?.kind ?? "gdm",
    );
    const [rorSpec, setRorSpec] = useState<RoRBuilderSpec>(
        initialSpec?.kind === "ror" ? initialSpec : DEFAULT_ROR_SPEC,
    );
    const [burnerSpec, setBurnerSpec] = useState<BurnerBuilderSpec>(
        initialSpec?.kind === "burner" ? initialSpec : DEFAULT_BURNER_SPEC,
    );
    const [gdmSpec, setGdmSpec] = useState<GdmBuilderSpec>(
        initialSpec?.kind === "gdm" ? initialSpec : DEFAULT_GDM_SPEC,
    );
    const [constantFanLock, setConstantFanLock] = useState<boolean>(true);
    const [steadyFanPercent, setSteadyFanPercent] = useState<number>(75);
    const [batchGrams, setBatchGrams] = useState<number>(50);
    const [ambientTempC, setAmbientTempC] = useState<number>(22);
    const [applyBatchCompensation, setApplyBatchCompensation] =
        useState<boolean>(false);
    const [showVirtualBean, setShowVirtualBean] = useState<boolean>(true);
    const [savedBanner, setSavedBanner] = useState<string | null>(null);

    const envOffsetC = useMemo(
        () =>
            applyBatchCompensation
                ? computeBatchAmbientOffsetC(batchGrams, ambientTempC)
                : 0,
        [applyBatchCompensation, batchGrams, ambientTempC],
    );

    const effectiveRorSpec: RoRBuilderSpec = useMemo(
        () =>
            constantFanLock
                ? {
                      ...rorSpec,
                      startFanPercent: steadyFanPercent,
                      segments: rorSpec.segments.map((s) => ({
                          ...s,
                          fanPercent: steadyFanPercent,
                      })),
                  }
                : rorSpec,
        [rorSpec, constantFanLock, steadyFanPercent],
    );

    const effectiveBurnerSpec: BurnerBuilderSpec = useMemo(
        () =>
            constantFanLock
                ? {
                      ...burnerSpec,
                      steps: burnerSpec.steps.map((s) => ({
                          ...s,
                          fanPercent: steadyFanPercent,
                      })),
                  }
                : burnerSpec,
        [burnerSpec, constantFanLock, steadyFanPercent],
    );

    const effectiveGdmSpec: GdmBuilderSpec = useMemo(
        () =>
            constantFanLock
                ? { ...gdmSpec, fanPercent: steadyFanPercent }
                : gdmSpec,
        [gdmSpec, constantFanLock, steadyFanPercent],
    );

    const activeSpec: BuilderSpec =
        mode === "ror"
            ? effectiveRorSpec
            : mode === "burner"
              ? effectiveBurnerSpec
              : effectiveGdmSpec;

    const compiled = useMemo(() => {
        const base =
            mode === "ror"
                ? compileRoRSegmentsToProfile(effectiveRorSpec)
                : mode === "burner"
                  ? compileBurnerStepsToProfile(effectiveBurnerSpec)
                  : compileGdmToProfile(effectiveGdmSpec);
        if (Math.abs(envOffsetC) < 0.05) return base;
        const deltaRaw = Math.round(envOffsetC * 10);
        return {
            ...base,
            runwayTempSeries: base.runwayTempSeries.map((p) => ({
                ...p,
                tempC: Math.min(285, Math.max(30, p.tempC + envOffsetC)),
            })),
            effectiveDropTempC: Math.min(
                285,
                Math.max(30, base.effectiveDropTempC + envOffsetC),
            ),
            profile: {
                ...base.profile,
                curve_points: base.profile.curve_points.map((pt) => ({
                    ...pt,
                    y: Math.min(2850, Math.max(300, pt.y + deltaRaw)),
                })),
            },
        };
    }, [mode, effectiveRorSpec, effectiveBurnerSpec, envOffsetC]);

    const virtualBeanSeries = useMemo(() => {
        const inletWithFan = compiled.runwayTempSeries.map((p, idx) => ({
            t: p.t,
            tempC: p.tempC,
            fanPct: compiled.runwayFanSeries[idx]?.fanPct ?? steadyFanPercent,
        }));
        return estimateVirtualBeanCurve(inletWithFan, {
            batchGrams,
            ambientTempC,
        });
    }, [compiled, batchGrams, ambientTempC, steadyFanPercent]);

    const toDisplayTemp = (c: number) =>
        tempUnit === "F" ? (c * 9) / 5 + 32 : c;
    const fromDisplayTemp = (val: number) =>
        tempUnit === "F" ? ((val - 32) * 5) / 9 : val;
    const toDisplayRor = (cPerMin: number) =>
        tempUnit === "F" ? cPerMin * 1.8 : cPerMin;
    const fromDisplayRor = (val: number) =>
        tempUnit === "F" ? val / 1.8 : val;

    const updateDropTrigger = (patch: Partial<DropTrigger>) => {
        if (mode === "ror") {
            setRorSpec((prev) => ({
                ...prev,
                dropTrigger: { ...prev.dropTrigger, ...patch },
            }));
        } else if (mode === "burner") {
            setBurnerSpec((prev) => ({
                ...prev,
                dropTrigger: { ...prev.dropTrigger, ...patch },
            }));
        } else {
            setGdmSpec((prev) => ({
                ...prev,
                dropTrigger: { ...prev.dropTrigger, ...patch },
            }));
        }
    };

    const estAucCMin = useMemo(
        () =>
            computeAucCMin(
                virtualBeanSeries
                    .filter((p) => p.t <= compiled.effectiveDropTimeSeconds)
                    .map((p) => ({ t: p.t, tempC: p.beanTempC })),
                110,
            ),
        [virtualBeanSeries, compiled.effectiveDropTimeSeconds],
    );

    const chartData = useMemo(() => {
        const dropT = compiled.effectiveDropTimeSeconds;
        const dropTemp = toDisplayTemp(compiled.effectiveDropTempC);
        const runwayPts = compiled.runwayTempSeries.map((p) => ({
            x: p.t,
            y: toDisplayTemp(p.tempC),
        }));
        const compiledPts = compiled.profile.curve_points.map((p) => ({
            x: p.x / 10,
            y: toDisplayTemp(p.y / 10),
        }));
        const fanPts = compiled.profile.annotations.map((p) => ({
            x: p.x / 10,
            y: (p.y / 255) * 100,
        }));
        const virtualBeanPts = virtualBeanSeries
            .filter((p) => p.t <= dropT + 5)
            .map((p) => ({
                x: p.t,
                y: toDisplayTemp(p.beanTempC),
            }));

        return {
            datasets: [
                {
                    label: "Full Runway (Target Physics / RoR)",
                    data: runwayPts,
                    borderColor: "rgba(120, 144, 156, 0.55)",
                    borderDash: [6, 4],
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.15,
                },
                {
                    label: `Compiled IKAWA Profile (${compiledPts.length} pts → Drop @ ${formatSec(dropT)})`,
                    data: compiledPts,
                    borderColor: "#d84315",
                    backgroundColor: "#d84315",
                    borderWidth: 2.5,
                    pointRadius: 4,
                    tension: 0.1,
                },
                ...(showVirtualBean
                    ? [
                          {
                              label: `Est. Virtual Bean Temp (${batchGrams}g)`,
                              data: virtualBeanPts,
                              borderColor: "#7b1fa2",
                              borderWidth: 2,
                              borderDash: [3, 3],
                              pointRadius: 0,
                              tension: 0.2,
                          },
                      ]
                    : []),
                {
                    label: "Drop Point",
                    data: [{ x: dropT, y: dropTemp }],
                    borderColor: "#2e7d32",
                    backgroundColor: "#2e7d32",
                    pointRadius: 7,
                    pointStyle: "rectRot",
                    showLine: false,
                },
                {
                    label: "Fan Airflow (%)",
                    data: fanPts,
                    borderColor: "#0288d1",
                    borderWidth: 1.5,
                    pointRadius: 3,
                    yAxisID: "fan",
                },
            ],
        };
    }, [compiled, virtualBeanSeries, showVirtualBean, batchGrams, tempUnit]);

    return (
        <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
                <Stack
                    direction={{ xs: "column", md: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "flex-start", md: "center" }}
                    spacing={2}
                >
                    <Box>
                        <Typography variant="h6" fontWeight={700}>
                            Precision Profile Lab
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Design monotonic air-temperature ramps by exact RoR or
                            physics-based stepped burner power, with a configurable
                            runway drop trigger.
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                        <ToggleButtonGroup
                            size="small"
                            exclusive
                            value={tempUnit}
                            onChange={(_, v) => v && setTempUnit(v)}
                        >
                            <ToggleButton value="F">°F</ToggleButton>
                            <ToggleButton value="C">°C</ToggleButton>
                        </ToggleButtonGroup>
                        <ToggleButtonGroup
                            size="small"
                            exclusive
                            value={mode}
                            onChange={(_, v) => v && setMode(v)}
                        >
                            <ToggleButton value="gdm">
                                GDM528 Curve
                            </ToggleButton>
                            <ToggleButton value="ror">
                                <ShowChartIcon fontSize="small" sx={{ mr: 0.75 }} />
                                RoR Segments
                            </ToggleButton>
                            <ToggleButton value="burner">
                                <LocalFireDepartmentIcon
                                    fontSize="small"
                                    sx={{ mr: 0.75 }}
                                />
                                Stepped Burner
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Stack>
                </Stack>

                <Box sx={{ height: 300, mt: 2 }}>
                    <Line
                        data={chartData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            scales: {
                                x: {
                                    type: "linear",
                                    title: { display: true, text: "Time (s)" },
                                },
                                y: {
                                    title: {
                                        display: true,
                                        text: `Inlet Temp (°${tempUnit})`,
                                    },
                                },
                                fan: {
                                    position: "right",
                                    min: 0,
                                    max: 100,
                                    grid: { drawOnChartArea: false },
                                    title: { display: true, text: "Fan (%)" },
                                },
                            },
                        }}
                    />
                </Box>

                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                    useFlexGap
                    sx={{ mt: 2 }}
                >
                    <Chip
                        color="success"
                        label={`Effective Drop: ${formatSec(compiled.effectiveDropTimeSeconds)} @ ${toDisplayTemp(compiled.effectiveDropTempC).toFixed(1)}°${tempUnit}`}
                    />
                    <Chip
                        variant="outlined"
                        label={`Compiled: ${compiled.profile.curve_points.length} temp pts / ${compiled.profile.annotations.length} fan pts`}
                    />
                    <Chip
                        variant="outlined"
                        color="secondary"
                        label={`Est. Bean AUC: ${Math.round(estAucCMin)}°C·min`}
                    />
                    <Box sx={{ flexGrow: 1 }} />
                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={<EditIcon />}
                        onClick={() => onLoadIntoEditor(compiled.profile)}
                    >
                        Open in Editor
                    </Button>
                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={<BookmarkAddIcon />}
                        onClick={() => {
                            onSaveToLibrary(compiled.profile, activeSpec);
                            setSavedBanner(
                                `Saved "${compiled.profile.profile_name}" to Library.`,
                            );
                        }}
                    >
                        Save to Library
                    </Button>
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<BluetoothConnectedIcon />}
                        disabled={!bleConnected || bleBusy}
                        onClick={() => onSendToRoaster(compiled.profile)}
                    >
                        Send to Roaster
                    </Button>
                </Stack>

                {savedBanner && (
                    <Alert
                        severity="success"
                        sx={{ mt: 1.5 }}
                        onClose={() => setSavedBanner(null)}
                    >
                        {savedBanner}
                    </Alert>
                )}

                {compiled.warnings.map((w) => (
                    <Alert severity="warning" key={w} sx={{ mt: 1.5 }}>
                        {w}
                    </Alert>
                ))}
            </Paper>

            {/* Decoupled Fan Control */}
            <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "flex-start", sm: "center" }}
                    spacing={1.5}
                >
                    <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                            Decoupled Fan Control
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Keep fan speed rock-steady across the entire roast while
                            heat ramps independently (or unlock to vary fan per
                            segment).
                        </Typography>
                    </Box>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={constantFanLock}
                                    onChange={(e) =>
                                        setConstantFanLock(e.target.checked)
                                    }
                                    size="small"
                                />
                            }
                            label="Steady Fan Lock"
                        />
                        {constantFanLock && (
                            <TextField
                                size="small"
                                type="number"
                                label="Steady Fan (%)"
                                value={steadyFanPercent}
                                onChange={(e) =>
                                    setSteadyFanPercent(
                                        Math.min(
                                            100,
                                            Math.max(35, Number(e.target.value) || 75),
                                        ),
                                    )
                                }
                                sx={{ width: 135 }}
                            />
                        )}
                    </Stack>
                </Stack>
            </Paper>

            {/* Batch Weight, Ambient Compensation & Virtual Bean Preview */}
            <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack
                    direction={{ xs: "column", md: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "flex-start", md: "center" }}
                    spacing={1.5}
                >
                    <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                            Virtual Bean Model & Batch/Ambient Scaler
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Estimate bean heating curve for your batch weight and
                            optionally apply energy-balance compensation vs. a 50g /
                            22°C baseline.
                        </Typography>
                    </Box>
                    <Stack
                        direction="row"
                        spacing={1.25}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                    >
                        <TextField
                            size="small"
                            type="number"
                            label="Batch (g)"
                            value={batchGrams}
                            onChange={(e) =>
                                setBatchGrams(
                                    Math.min(
                                        100,
                                        Math.max(25, Number(e.target.value) || 50),
                                    ),
                                )
                            }
                            sx={{ width: 100 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label={`Ambient (°${tempUnit})`}
                            value={Math.round(toDisplayTemp(ambientTempC))}
                            onChange={(e) =>
                                setAmbientTempC(
                                    fromDisplayTemp(Number(e.target.value) || 22),
                                )
                            }
                            sx={{ width: 120 }}
                        />
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={showVirtualBean}
                                    onChange={(e) =>
                                        setShowVirtualBean(e.target.checked)
                                    }
                                    size="small"
                                />
                            }
                            label="Virtual Bean"
                        />
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={applyBatchCompensation}
                                    onChange={(e) =>
                                        setApplyBatchCompensation(
                                            e.target.checked,
                                        )
                                    }
                                    size="small"
                                />
                            }
                            label={`Auto-Offset (${envOffsetC >= 0 ? "+" : ""}${(tempUnit === "F" ? envOffsetC * 1.8 : envOffsetC).toFixed(1)}°${tempUnit})`}
                        />
                    </Stack>
                </Stack>
            </Paper>

            {/* Drop Trigger Panel (Shared by both modes) */}
            <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    Runway Drop Trigger
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Keep a full runway curve (e.g. extending 1:15 past 1C) and pick
                    where to drop without redrawing the profile.
                </Typography>
                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    alignItems="center"
                >
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                        <InputLabel>Drop Mode</InputLabel>
                        <Select
                            label="Drop Mode"
                            value={activeSpec.dropTrigger.mode}
                            onChange={(e) =>
                                updateDropTrigger({
                                    mode: e.target.value as DropTriggerMode,
                                })
                            }
                        >
                            <MenuItem value="none">Full Runway (No Cutoff)</MenuItem>
                            <MenuItem value="after_1c">Seconds After 1C</MenuItem>
                            <MenuItem value="total_time">Exact Total Time</MenuItem>
                            <MenuItem value="target_temp">Target Inlet Temp</MenuItem>
                        </Select>
                    </FormControl>

                    {activeSpec.dropTrigger.mode === "after_1c" && (
                        <>
                            <TextField
                                size="small"
                                type="number"
                                label="1C Time (s)"
                                value={activeSpec.dropTrigger.firstCrackSeconds}
                                onChange={(e) =>
                                    updateDropTrigger({
                                        firstCrackSeconds:
                                            Number(e.target.value) || 0,
                                    })
                                }
                                sx={{ width: 130 }}
                            />
                            <TextField
                                size="small"
                                type="number"
                                label="Drop After 1C (s)"
                                value={activeSpec.dropTrigger.afterFirstCrackSeconds}
                                onChange={(e) =>
                                    updateDropTrigger({
                                        afterFirstCrackSeconds:
                                            Number(e.target.value) || 0,
                                    })
                                }
                                sx={{ width: 150 }}
                            />
                        </>
                    )}

                    {activeSpec.dropTrigger.mode === "total_time" && (
                        <TextField
                            size="small"
                            type="number"
                            label="Drop Time (s)"
                            value={activeSpec.dropTrigger.totalTimeSeconds}
                            onChange={(e) =>
                                updateDropTrigger({
                                    totalTimeSeconds: Number(e.target.value) || 60,
                                })
                            }
                            sx={{ width: 150 }}
                        />
                    )}

                    {activeSpec.dropTrigger.mode === "target_temp" && (
                        <TextField
                            size="small"
                            type="number"
                            label={`Drop Temp (°${tempUnit})`}
                            value={Math.round(
                                toDisplayTemp(activeSpec.dropTrigger.targetTempC),
                            )}
                            onChange={(e) =>
                                updateDropTrigger({
                                    targetTempC: fromDisplayTemp(
                                        Number(e.target.value) || 200,
                                    ),
                                })
                            }
                            sx={{ width: 160 }}
                        />
                    )}
                </Stack>
            </Paper>

            {/* Mode-Specific Controls */}
            {mode === "gdm" ? (
                <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                        GDM528 Declining-RoR Inlet Generator
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        4-input parametric curve producing a linearly declining inlet
                        RoR from 0:30 to drop (Curve 0 = straight line, 10 = flat
                        finish).
                    </Typography>
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1.5}
                        flexWrap="wrap"
                        useFlexGap
                    >
                        <TextField
                            size="small"
                            label="Profile Name"
                            value={gdmSpec.name}
                            onChange={(e) =>
                                setGdmSpec({ ...gdmSpec, name: e.target.value })
                            }
                            sx={{ minWidth: 210, flexGrow: 1 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label="Curve (0-10)"
                            inputProps={{ min: 0, max: 10, step: 0.5 }}
                            value={gdmSpec.curveK}
                            onChange={(e) =>
                                setGdmSpec({
                                    ...gdmSpec,
                                    curveK: Math.min(
                                        10,
                                        Math.max(0, Number(e.target.value) || 0),
                                    ),
                                })
                            }
                            sx={{ width: 120 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label="Start Time (s)"
                            value={gdmSpec.startTimeSeconds}
                            onChange={(e) =>
                                setGdmSpec({
                                    ...gdmSpec,
                                    startTimeSeconds:
                                        Number(e.target.value) || 30,
                                })
                            }
                            sx={{ width: 125 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label={`Start Temp (°${tempUnit})`}
                            value={Math.round(toDisplayTemp(gdmSpec.startTempC))}
                            onChange={(e) =>
                                setGdmSpec({
                                    ...gdmSpec,
                                    startTempC: fromDisplayTemp(
                                        Number(e.target.value) || 165,
                                    ),
                                })
                            }
                            sx={{ width: 140 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label={`Stop Temp (°${tempUnit})`}
                            value={Math.round(toDisplayTemp(gdmSpec.stopTempC))}
                            onChange={(e) =>
                                setGdmSpec({
                                    ...gdmSpec,
                                    stopTempC: fromDisplayTemp(
                                        Number(e.target.value) || 255,
                                    ),
                                })
                            }
                            sx={{ width: 140 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label="Drop Time (s)"
                            value={gdmSpec.dropTimeSeconds}
                            onChange={(e) =>
                                setGdmSpec({
                                    ...gdmSpec,
                                    dropTimeSeconds:
                                        Number(e.target.value) || 360,
                                })
                            }
                            sx={{ width: 125 }}
                        />
                    </Stack>
                </Paper>
            ) : mode === "ror" ? (
                <Paper variant="outlined" sx={{ p: 2 }}>
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1.5}
                        sx={{ mb: 2 }}
                    >
                        <TextField
                            size="small"
                            label="Profile Name"
                            value={rorSpec.name}
                            onChange={(e) =>
                                setRorSpec({ ...rorSpec, name: e.target.value })
                            }
                            fullWidth
                        />
                        <TextField
                            size="small"
                            type="number"
                            label={`Charge Temp (°${tempUnit})`}
                            value={Math.round(toDisplayTemp(rorSpec.startTempC))}
                            onChange={(e) =>
                                setRorSpec({
                                    ...rorSpec,
                                    startTempC: fromDisplayTemp(
                                        Number(e.target.value) || 150,
                                    ),
                                })
                            }
                            sx={{ width: 150 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label="Start Fan (%)"
                            value={rorSpec.startFanPercent}
                            onChange={(e) =>
                                setRorSpec({
                                    ...rorSpec,
                                    startFanPercent: Number(e.target.value) || 70,
                                })
                            }
                            sx={{ width: 130 }}
                        />
                    </Stack>

                    <Stack spacing={1.25}>
                        {rorSpec.segments.map((seg, idx) => (
                            <Stack
                                key={seg.id}
                                direction={{ xs: "column", sm: "row" }}
                                spacing={1}
                                alignItems="center"
                            >
                                <TextField
                                    size="small"
                                    label={`Segment ${idx + 1}`}
                                    value={seg.label}
                                    onChange={(e) => {
                                        const next = [...rorSpec.segments];
                                        next[idx] = { ...seg, label: e.target.value };
                                        setRorSpec({ ...rorSpec, segments: next });
                                    }}
                                    sx={{ minWidth: 160 }}
                                />
                                <TextField
                                    size="small"
                                    type="number"
                                    label={`RoR (°${tempUnit}/min)`}
                                    value={Number(
                                        toDisplayRor(seg.rorCPerMin).toFixed(1),
                                    )}
                                    onChange={(e) => {
                                        const next = [...rorSpec.segments];
                                        next[idx] = {
                                            ...seg,
                                            rorCPerMin: fromDisplayRor(
                                                Number(e.target.value) || 0,
                                            ),
                                        };
                                        setRorSpec({ ...rorSpec, segments: next });
                                    }}
                                    sx={{ width: 150 }}
                                />
                                <TextField
                                    size="small"
                                    type="number"
                                    label="Duration (s)"
                                    value={seg.durationSeconds}
                                    onChange={(e) => {
                                        const next = [...rorSpec.segments];
                                        next[idx] = {
                                            ...seg,
                                            durationSeconds:
                                                Number(e.target.value) || 10,
                                        };
                                        setRorSpec({ ...rorSpec, segments: next });
                                    }}
                                    sx={{ width: 120 }}
                                />
                                <TextField
                                    size="small"
                                    type="number"
                                    label="End Fan (%)"
                                    value={seg.fanPercent}
                                    onChange={(e) => {
                                        const next = [...rorSpec.segments];
                                        next[idx] = {
                                            ...seg,
                                            fanPercent: Number(e.target.value) || 70,
                                        };
                                        setRorSpec({ ...rorSpec, segments: next });
                                    }}
                                    sx={{ width: 120 }}
                                />
                                <IconButton
                                    size="small"
                                    color="error"
                                    disabled={rorSpec.segments.length <= 1}
                                    onClick={() =>
                                        setRorSpec({
                                            ...rorSpec,
                                            segments: rorSpec.segments.filter(
                                                (_, i) => i !== idx,
                                            ),
                                        })
                                    }
                                >
                                    <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                            </Stack>
                        ))}
                    </Stack>

                    <Button
                        size="small"
                        startIcon={<AddIcon />}
                        sx={{ mt: 1.5 }}
                        onClick={() =>
                            setRorSpec({
                                ...rorSpec,
                                segments: [
                                    ...rorSpec.segments,
                                    {
                                        id: `s${Date.now()}`,
                                        label: `Segment ${rorSpec.segments.length + 1}`,
                                        rorCPerMin: 6,
                                        durationSeconds: 60,
                                        fanPercent: 70,
                                    },
                                ],
                            })
                        }
                    >
                        Add RoR Segment
                    </Button>
                </Paper>
            ) : (
                <Paper variant="outlined" sx={{ p: 2 }}>
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1.5}
                        sx={{ mb: 2 }}
                    >
                        <TextField
                            size="small"
                            label="Profile Name"
                            value={burnerSpec.name}
                            onChange={(e) =>
                                setBurnerSpec({
                                    ...burnerSpec,
                                    name: e.target.value,
                                })
                            }
                            fullWidth
                        />
                        <TextField
                            size="small"
                            type="number"
                            label={`Charge (°${tempUnit})`}
                            value={Math.round(
                                toDisplayTemp(burnerSpec.chargeTempC),
                            )}
                            onChange={(e) =>
                                setBurnerSpec({
                                    ...burnerSpec,
                                    chargeTempC: fromDisplayTemp(
                                        Number(e.target.value) || 145,
                                    ),
                                })
                            }
                            sx={{ width: 135 }}
                        />
                        <TextField
                            size="small"
                            type="number"
                            label="Thermal Inertia τ (s)"
                            value={burnerSpec.thermalTauSeconds}
                            onChange={(e) =>
                                setBurnerSpec({
                                    ...burnerSpec,
                                    thermalTauSeconds:
                                        Number(e.target.value) || 35,
                                })
                            }
                            sx={{ width: 165 }}
                        />
                    </Stack>

                    <Stack spacing={1.25}>
                        {burnerSpec.steps.map((step, idx) => (
                            <Stack
                                key={step.id}
                                direction={{ xs: "column", sm: "row" }}
                                spacing={1}
                                alignItems="center"
                            >
                                <TextField
                                    size="small"
                                    label={`Burner Step ${idx + 1}`}
                                    value={step.label}
                                    onChange={(e) => {
                                        const next = [...burnerSpec.steps];
                                        next[idx] = { ...step, label: e.target.value };
                                        setBurnerSpec({ ...burnerSpec, steps: next });
                                    }}
                                    sx={{ minWidth: 160 }}
                                />
                                <TextField
                                    size="small"
                                    type="number"
                                    label="Heat Power (%)"
                                    value={step.heatPowerPct}
                                    onChange={(e) => {
                                        const next = [...burnerSpec.steps];
                                        next[idx] = {
                                            ...step,
                                            heatPowerPct:
                                                Number(e.target.value) || 0,
                                        };
                                        setBurnerSpec({ ...burnerSpec, steps: next });
                                    }}
                                    sx={{ width: 135 }}
                                />
                                <TextField
                                    size="small"
                                    type="number"
                                    label="Fan (%)"
                                    value={step.fanPercent}
                                    onChange={(e) => {
                                        const next = [...burnerSpec.steps];
                                        next[idx] = {
                                            ...step,
                                            fanPercent: Number(e.target.value) || 70,
                                        };
                                        setBurnerSpec({ ...burnerSpec, steps: next });
                                    }}
                                    sx={{ width: 110 }}
                                />
                                <TextField
                                    size="small"
                                    type="number"
                                    label="Duration (s)"
                                    value={step.durationSeconds}
                                    onChange={(e) => {
                                        const next = [...burnerSpec.steps];
                                        next[idx] = {
                                            ...step,
                                            durationSeconds:
                                                Number(e.target.value) || 10,
                                        };
                                        setBurnerSpec({ ...burnerSpec, steps: next });
                                    }}
                                    sx={{ width: 120 }}
                                />
                                <IconButton
                                    size="small"
                                    color="error"
                                    disabled={burnerSpec.steps.length <= 1}
                                    onClick={() =>
                                        setBurnerSpec({
                                            ...burnerSpec,
                                            steps: burnerSpec.steps.filter(
                                                (_, i) => i !== idx,
                                            ),
                                        })
                                    }
                                >
                                    <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                            </Stack>
                        ))}
                    </Stack>

                    <Button
                        size="small"
                        startIcon={<AddIcon />}
                        sx={{ mt: 1.5 }}
                        onClick={() =>
                            setBurnerSpec({
                                ...burnerSpec,
                                steps: [
                                    ...burnerSpec.steps,
                                    {
                                        id: `b${Date.now()}`,
                                        label: `Step ${burnerSpec.steps.length + 1}`,
                                        heatPowerPct: 70,
                                        fanPercent: 70,
                                        durationSeconds: 60,
                                    },
                                ],
                            })
                        }
                    >
                        Add Burner Step
                    </Button>
                </Paper>
            )}
        </Stack>
    );
}
