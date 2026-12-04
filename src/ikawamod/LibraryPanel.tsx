import { useMemo, useRef, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DownloadIcon from "@mui/icons-material/Download";
import EditIcon from "@mui/icons-material/Edit";
import FolderIcon from "@mui/icons-material/Folder";
import ScienceIcon from "@mui/icons-material/Science";
import UploadIcon from "@mui/icons-material/Upload";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Line } from "react-chartjs-2";
import type { IkawaProfile } from "../types/profile";
import {
    exportLibraryJson,
    exportRoastLogArtisanAlog,
    exportRoastLogCsv,
    formatExactDateTime,
    parseLibraryJson,
} from "./storage";
import type {
    BuilderSpec,
    DateFormatStyle,
    LibraryProfile,
    SavedRoastLog,
} from "./types";

interface LibraryPanelProps {
    profiles: LibraryProfile[];
    roastLogs: SavedRoastLog[];
    currentProfile: IkawaProfile | null;
    tempUnit: "C" | "F";
    dateFormat: DateFormatStyle;
    onChangeDateFormat: (fmt: DateFormatStyle) => void;
    warmupProfileId: string;
    cooldownProfileId: string;
    onSetWarmupProfileId: (id: string) => void;
    onSetCooldownProfileId: (id: string) => void;
    onSaveCurrentProfile: (meta: {
        name: string;
        folder: string;
        tags: string[];
        beanOrigin: string;
        beanProcess: string;
        batchGrams: number;
        notes: string;
    }) => void;
    onLoadProfileInEditor: (item: LibraryProfile) => void;
    onLoadBuilderSpec: (spec: BuilderSpec) => void;
    onDuplicateProfile: (id: string) => void;
    onDeleteProfile: (id: string) => void;
    onUpdateLog: (id: string, patch: Partial<SavedRoastLog>) => void;
    onDeleteLog: (id: string) => void;
    onLoadStarterLibrary: () => void;
    onImportLibrary: (data: {
        profiles: LibraryProfile[];
        logs: SavedRoastLog[];
    }) => void;
}

function formatSec(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
}

export function LibraryPanel({
    profiles,
    roastLogs,
    currentProfile,
    tempUnit,
    dateFormat,
    onChangeDateFormat,
    warmupProfileId,
    cooldownProfileId,
    onSetWarmupProfileId,
    onSetCooldownProfileId,
    onSaveCurrentProfile,
    onLoadProfileInEditor,
    onLoadBuilderSpec,
    onDuplicateProfile,
    onDeleteProfile,
    onUpdateLog,
    onDeleteLog,
    onLoadStarterLibrary,
    onImportLibrary,
}: LibraryPanelProps) {
    const [subTab, setSubTab] = useState<"profiles" | "logs">("profiles");
    const [search, setSearch] = useState("");
    const [selectedFolder, setSelectedFolder] = useState<string>("All");
    const [selectedTag, setSelectedTag] = useState<string | null>(null);
    const [importMsg, setImportMsg] = useState<string | null>(null);

    // Quick-save current editor profile form
    const [showSaveForm, setShowSaveForm] = useState(false);
    const [saveName, setSaveName] = useState("");
    const [saveFolder, setSaveFolder] = useState("Washed");
    const [saveTags, setSaveTags] = useState("light, filter");
    const [saveOrigin, setSaveOrigin] = useState("");
    const [saveProcess, setSaveProcess] = useState("Washed");
    const [saveBatchGrams, setSaveBatchGrams] = useState(50);
    const [saveNotes, setSaveNotes] = useState("");

    // Repeatability comparison (Roast A vs Roast B)
    const [compareLogIds, setCompareLogIds] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const folders = useMemo(() => {
        const set = new Set<string>(["All"]);
        profiles.forEach((p) => set.add(p.folder || "Uncategorized"));
        return Array.from(set);
    }, [profiles]);

    const allTags = useMemo(() => {
        const set = new Set<string>();
        profiles.forEach((p) => p.tags.forEach((t) => set.add(t)));
        return Array.from(set).sort();
    }, [profiles]);

    const filteredProfiles = useMemo(() => {
        const q = search.trim().toLowerCase();
        return profiles.filter((p) => {
            if (
                selectedFolder !== "All" &&
                (p.folder || "Uncategorized") !== selectedFolder
            ) {
                return false;
            }
            if (selectedTag && !p.tags.includes(selectedTag)) {
                return false;
            }
            if (!q) return true;
            return (
                p.name.toLowerCase().includes(q) ||
                p.beanOrigin.toLowerCase().includes(q) ||
                p.beanProcess.toLowerCase().includes(q) ||
                p.notes.toLowerCase().includes(q) ||
                p.tags.some((t) => t.toLowerCase().includes(q))
            );
        });
    }, [profiles, search, selectedFolder, selectedTag]);

    const handleExportJson = () => {
        const blob = new Blob([exportLibraryJson(profiles, roastLogs)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ikawamod-library-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = parseLibraryJson(text);
            onImportLibrary(parsed);
            setImportMsg(
                `Imported ${parsed.profiles.length} profile(s) and ${parsed.logs.length} roast log(s).`,
            );
        } catch (err) {
            setImportMsg(
                `Import failed: ${err instanceof Error ? err.message : String(err)}`,
            );
        } finally {
            e.target.value = "";
        }
    };

    const handleDownloadCsv = (log: SavedRoastLog) => {
        const csv = exportRoastLogCsv(log);
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${log.profileName.replace(/[^a-z0-9_-]/gi, "_")}-${log.roastedAt.slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleDownloadAlog = (log: SavedRoastLog) => {
        const alog = exportRoastLogArtisanAlog(log);
        const blob = new Blob([alog], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${log.profileName.replace(/[^a-z0-9_-]/gi, "_")}-${log.roastedAt.slice(0, 10)}.alog`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const toggleCompare = (id: string) => {
        setCompareLogIds((prev) => {
            if (prev.includes(id)) return prev.filter((x) => x !== id);
            return [...prev.slice(-1), id];
        });
    };

    const toDisplayTemp = (c: number) =>
        tempUnit === "F" ? (c * 9) / 5 + 32 : c;

    const comparedLogs = useMemo(
        () => roastLogs.filter((l) => compareLogIds.includes(l.id)),
        [roastLogs, compareLogIds],
    );

    const compareChartData = useMemo(() => {
        const colors = ["#d84315", "#1565c0"];
        return {
            datasets: comparedLogs.flatMap((log, idx) => [
                {
                    label: `${log.profileName} (${log.roastedAt.slice(5, 16).replace("T", " ")}) Temp`,
                    data: log.samples.map((s) => ({
                        x: s.roastTimeSeconds,
                        y: toDisplayTemp(s.tempC),
                    })),
                    borderColor: colors[idx % colors.length],
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.1,
                },
                {
                    label: `${log.profileName} Heater %`,
                    data: log.samples
                        .filter((s) => s.heaterPct !== null)
                        .map((s) => ({
                            x: s.roastTimeSeconds,
                            y: s.heaterPct as number,
                        })),
                    borderColor: colors[idx % colors.length],
                    borderDash: [5, 5],
                    borderWidth: 1.3,
                    pointRadius: 0,
                    yAxisID: "heater",
                },
            ]),
        };
    }, [comparedLogs, tempUnit]);

    return (
        <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "flex-start", sm: "center" }}
                    spacing={2}
                >
                    <Box>
                        <Typography variant="h6" fontWeight={700}>
                            Local Profile & Roast Library
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            100% local-first storage. Organize by folder, tags, bean
                            origin, and compare roast repeatability side-by-side.
                        </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center" useFlexGap>
                        <TextField
                            select
                            size="small"
                            label="Date Style"
                            value={dateFormat}
                            onChange={(e) =>
                                onChangeDateFormat(e.target.value as DateFormatStyle)
                            }
                            SelectProps={{ native: true }}
                            sx={{ minWidth: 135 }}
                        >
                            <option value="iso">JP/ISO (YYYY-MM-DD)</option>
                            <option value="us">US (MM/DD/YYYY)</option>
                            <option value="uk">UK (DD/MM/YYYY)</option>
                        </TextField>
                        <Button
                            size="small"
                            variant="contained"
                            startIcon={<AddIcon />}
                            disabled={!currentProfile}
                            onClick={() => {
                                setSaveName(currentProfile?.profile_name || "");
                                setShowSaveForm((v) => !v);
                            }}
                        >
                            Save Active Profile
                        </Button>
                        <Button
                            size="small"
                            variant="outlined"
                            onClick={() => {
                                onLoadStarterLibrary();
                                setImportMsg(
                                    "Loaded all 74 official & community starter profiles into your Library.",
                                );
                            }}
                        >
                            Load 74 Starters
                        </Button>
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<DownloadIcon />}
                            onClick={handleExportJson}
                        >
                            Backup JSON
                        </Button>
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<UploadIcon />}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            Import JSON
                        </Button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/json"
                            hidden
                            onChange={handleImportFile}
                        />
                    </Stack>
                </Stack>

                {importMsg && (
                    <Alert
                        severity="info"
                        sx={{ mt: 2 }}
                        onClose={() => setImportMsg(null)}
                    >
                        {importMsg}
                    </Alert>
                )}

                {showSaveForm && currentProfile && (
                    <Box
                        sx={{
                            mt: 2,
                            p: 2,
                            borderRadius: 1.5,
                            bgcolor: "action.hover",
                        }}
                    >
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                            Save Active Editor Profile to Library
                        </Typography>
                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={1.5}
                            sx={{ mb: 1.5 }}
                        >
                            <TextField
                                size="small"
                                label="Profile Name"
                                value={saveName}
                                onChange={(e) => setSaveName(e.target.value)}
                                fullWidth
                            />
                            <TextField
                                size="small"
                                label="Folder"
                                value={saveFolder}
                                onChange={(e) => setSaveFolder(e.target.value)}
                                sx={{ minWidth: 150 }}
                            />
                            <TextField
                                size="small"
                                label="Tags (comma-separated)"
                                value={saveTags}
                                onChange={(e) => setSaveTags(e.target.value)}
                                fullWidth
                            />
                        </Stack>
                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={1.5}
                            sx={{ mb: 1.5 }}
                        >
                            <TextField
                                size="small"
                                label="Bean Origin / Lot"
                                value={saveOrigin}
                                onChange={(e) => setSaveOrigin(e.target.value)}
                                fullWidth
                            />
                            <TextField
                                size="small"
                                label="Process"
                                value={saveProcess}
                                onChange={(e) => setSaveProcess(e.target.value)}
                                sx={{ minWidth: 140 }}
                            />
                            <TextField
                                size="small"
                                label="Batch (g)"
                                type="number"
                                value={saveBatchGrams}
                                onChange={(e) =>
                                    setSaveBatchGrams(Number(e.target.value) || 50)
                                }
                                sx={{ width: 110 }}
                            />
                        </Stack>
                        <TextField
                            size="small"
                            label="Cupping / Roast Notes"
                            value={saveNotes}
                            onChange={(e) => setSaveNotes(e.target.value)}
                            fullWidth
                            multiline
                            minRows={2}
                            sx={{ mb: 1.5 }}
                        />
                        <Stack direction="row" spacing={1}>
                            <Button
                                size="small"
                                variant="contained"
                                onClick={() => {
                                    onSaveCurrentProfile({
                                        name:
                                            saveName.trim() ||
                                            currentProfile.profile_name ||
                                            "Untitled Profile",
                                        folder: saveFolder.trim() || "Uncategorized",
                                        tags: saveTags
                                            .split(",")
                                            .map((t) => t.trim())
                                            .filter(Boolean),
                                        beanOrigin: saveOrigin.trim(),
                                        beanProcess: saveProcess.trim(),
                                        batchGrams: saveBatchGrams,
                                        notes: saveNotes.trim(),
                                    });
                                    setShowSaveForm(false);
                                }}
                            >
                                Save to Library
                            </Button>
                            <Button
                                size="small"
                                onClick={() => setShowSaveForm(false)}
                            >
                                Cancel
                            </Button>
                        </Stack>
                    </Box>
                )}
            </Paper>

            <Tabs
                value={subTab}
                onChange={(_, v: "profiles" | "logs") => setSubTab(v)}
            >
                <Tab
                    value="profiles"
                    label={`Saved Profiles (${profiles.length})`}
                />
                <Tab value="logs" label={`Roast Logs & Repeatability (${roastLogs.length})`} />
            </Tabs>

            {subTab === "profiles" && (
                <Stack spacing={2}>
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1.5}
                        alignItems={{ xs: "stretch", sm: "center" }}
                    >
                        <TextField
                            size="small"
                            placeholder="Search profiles, origin, notes, tags..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            sx={{ minWidth: 260 }}
                        />
                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                            {folders.map((folder) => (
                                <Chip
                                    key={folder}
                                    icon={<FolderIcon fontSize="small" />}
                                    label={folder}
                                    size="small"
                                    color={
                                        selectedFolder === folder
                                            ? "primary"
                                            : "default"
                                    }
                                    onClick={() => setSelectedFolder(folder)}
                                />
                            ))}
                        </Stack>
                    </Stack>

                    {allTags.length > 0 && (
                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                            {allTags.map((tag) => (
                                <Chip
                                    key={tag}
                                    label={`#${tag}`}
                                    size="small"
                                    variant={
                                        selectedTag === tag ? "filled" : "outlined"
                                    }
                                    color={
                                        selectedTag === tag ? "secondary" : "default"
                                    }
                                    onClick={() =>
                                        setSelectedTag(
                                            selectedTag === tag ? null : tag,
                                        )
                                    }
                                />
                            ))}
                        </Stack>
                    )}

                    {filteredProfiles.length === 0 ? (
                        <Paper variant="outlined" sx={{ p: 4, textAlign: "center" }}>
                            <Typography color="text.secondary">
                                No saved profiles yet. Build one in{" "}
                                <strong>RoR / Burner Lab</strong> or save your active
                                profile from the <strong>Editor</strong>.
                            </Typography>
                        </Paper>
                    ) : (
                        <Stack spacing={1.5}>
                            {filteredProfiles.map((item) => {
                                const pts = item.profile.curve_points || [];
                                const endSec =
                                    pts.length > 0
                                        ? pts[pts.length - 1].x / 10
                                        : 0;
                                const endTempC =
                                    pts.length > 0
                                        ? pts[pts.length - 1].y / 10
                                        : 0;
                                return (
                                    <Paper
                                        key={item.id}
                                        variant="outlined"
                                        sx={{ p: 2 }}
                                    >
                                        <Stack
                                            direction={{ xs: "column", md: "row" }}
                                            justifyContent="space-between"
                                            alignItems={{
                                                xs: "flex-start",
                                                md: "center",
                                            }}
                                            spacing={1.5}
                                        >
                                            <Box>
                                                <Stack
                                                    direction="row"
                                                    spacing={1}
                                                    alignItems="center"
                                                    flexWrap="wrap"
                                                >
                                                    <Typography
                                                        variant="subtitle1"
                                                        fontWeight={700}
                                                    >
                                                        {item.name}
                                                    </Typography>
                                                    <Chip
                                                        size="small"
                                                        label={item.folder}
                                                        variant="outlined"
                                                    />
                                                    {item.revisions &&
                                                        item.revisions.length > 1 && (
                                                            <Chip
                                                                size="small"
                                                                color="primary"
                                                                variant="outlined"
                                                                label={`rev ${item.revisions.length}`}
                                                            />
                                                        )}
                                                    {item.builderSpec && (
                                                        <Chip
                                                            size="small"
                                                            color="info"
                                                            label={
                                                                item.builderSpec
                                                                    .kind === "ror"
                                                                    ? "RoR Segments"
                                                                    : item.builderSpec
                                                                            .kind ===
                                                                        "gdm"
                                                                      ? "GDM528 Curve"
                                                                      : "Stepped Burner"
                                                            }
                                                        />
                                                    )}
                                                </Stack>
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{ mt: 0.5 }}
                                                >
                                                    {item.beanOrigin || "Any origin"}
                                                    {item.beanProcess
                                                        ? ` • ${item.beanProcess}`
                                                        : ""}
                                                    {` • ${item.batchGrams}g • ${formatSec(endSec)} @ ${toDisplayTemp(endTempC).toFixed(1)}°${tempUnit} (${pts.length} pts) • Updated ${formatExactDateTime(item.updatedAt, dateFormat)}`}
                                                </Typography>
                                                {item.notes && (
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        display="block"
                                                        sx={{ mt: 0.5 }}
                                                    >
                                                        {item.notes}
                                                    </Typography>
                                                )}
                                                {item.tags.length > 0 && (
                                                    <Stack
                                                        direction="row"
                                                        spacing={0.5}
                                                        sx={{ mt: 0.75 }}
                                                        flexWrap="wrap"
                                                    >
                                                        {item.tags.map((t) => (
                                                            <Chip
                                                                key={t}
                                                                size="small"
                                                                label={`#${t}`}
                                                                sx={{ height: 20 }}
                                                            />
                                                        ))}
                                                    </Stack>
                                                )}
                                            </Box>

                                            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    startIcon={<EditIcon />}
                                                    onClick={() =>
                                                        onLoadProfileInEditor(item)
                                                    }
                                                >
                                                    Open
                                                </Button>
                                                <Chip
                                                    size="small"
                                                    label={
                                                        warmupProfileId === item.id
                                                            ? "Warmup ✓"
                                                            : "Set Warmup"
                                                    }
                                                    color={
                                                        warmupProfileId === item.id
                                                            ? "warning"
                                                            : "default"
                                                    }
                                                    variant={
                                                        warmupProfileId === item.id
                                                            ? "filled"
                                                            : "outlined"
                                                    }
                                                    onClick={() =>
                                                        onSetWarmupProfileId(
                                                            warmupProfileId === item.id
                                                                ? ""
                                                                : item.id,
                                                        )
                                                    }
                                                />
                                                <Chip
                                                    size="small"
                                                    label={
                                                        cooldownProfileId === item.id
                                                            ? "Cooldown ✓"
                                                            : "Set Cooldown"
                                                    }
                                                    color={
                                                        cooldownProfileId === item.id
                                                            ? "info"
                                                            : "default"
                                                    }
                                                    variant={
                                                        cooldownProfileId === item.id
                                                            ? "filled"
                                                            : "outlined"
                                                    }
                                                    onClick={() =>
                                                        onSetCooldownProfileId(
                                                            cooldownProfileId === item.id
                                                                ? ""
                                                                : item.id,
                                                        )
                                                    }
                                                />
                                                {item.builderSpec && (
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={<ScienceIcon />}
                                                        onClick={() =>
                                                            onLoadBuilderSpec(
                                                                item.builderSpec!,
                                                            )
                                                        }
                                                    >
                                                        Edit Spec
                                                    </Button>
                                                )}
                                                <Tooltip title="Duplicate">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() =>
                                                            onDuplicateProfile(item.id)
                                                        }
                                                    >
                                                        <ContentCopyIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() =>
                                                            onDeleteProfile(item.id)
                                                        }
                                                    >
                                                        <DeleteOutlineIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        </Stack>
                                    </Paper>
                                );
                            })}
                        </Stack>
                    )}
                </Stack>
            )}

            {subTab === "logs" && (
                <Stack spacing={2}>
                    {comparedLogs.length > 0 && (
                        <Paper variant="outlined" sx={{ p: 2 }}>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                sx={{ mb: 1 }}
                            >
                                <Typography variant="subtitle1" fontWeight={700}>
                                    Repeatability Overlay ({comparedLogs.length}/2
                                    selected)
                                </Typography>
                                <Button
                                    size="small"
                                    onClick={() => setCompareLogIds([])}
                                >
                                    Clear Overlay
                                </Button>
                            </Stack>
                            <Box sx={{ height: 280 }}>
                                <Line
                                    data={compareChartData}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        scales: {
                                            x: {
                                                type: "linear",
                                                title: {
                                                    display: true,
                                                    text: "Time (s)",
                                                },
                                            },
                                            y: {
                                                title: {
                                                    display: true,
                                                    text: `Temp (°${tempUnit})`,
                                                },
                                            },
                                            heater: {
                                                position: "right",
                                                min: 0,
                                                max: 100,
                                                grid: { drawOnChartArea: false },
                                                title: {
                                                    display: true,
                                                    text: "Heater (%)",
                                                },
                                            },
                                        },
                                    }}
                                />
                            </Box>
                        </Paper>
                    )}

                    {roastLogs.length === 0 ? (
                        <Paper variant="outlined" sx={{ p: 4, textAlign: "center" }}>
                            <Typography color="text.secondary">
                                No roast logs saved yet. Record telemetry on the{" "}
                                <strong>Roaster</strong> tab and click{" "}
                                <strong>Save Roast Log</strong> to track smoothness &
                                repeatability across roasts.
                            </Typography>
                        </Paper>
                    ) : (
                        roastLogs.map((log) => (
                            <Paper key={log.id} variant="outlined" sx={{ p: 2 }}>
                                <Stack
                                    direction={{ xs: "column", md: "row" }}
                                    justifyContent="space-between"
                                    alignItems={{ xs: "flex-start", md: "center" }}
                                    spacing={1.5}
                                >
                                    <Box>
                                        <Typography
                                            variant="subtitle1"
                                            fontWeight={700}
                                        >
                                            {log.profileName}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            {formatExactDateTime(
                                                log.roastedAt,
                                                dateFormat,
                                            )}{" "}
                                            • {log.samples.length} samples • Duration{" "}
                                            {formatSec(log.metrics.durationSeconds)}
                                        </Typography>
                                        <Stack
                                            direction="row"
                                            spacing={1}
                                            sx={{ mt: 0.75 }}
                                            flexWrap="wrap"
                                            useFlexGap
                                        >
                                            <Chip
                                                size="small"
                                                label={`RMS Err: ${log.metrics.rmsTrackingErrorC.toFixed(2)}°C`}
                                            />
                                            <Chip
                                                size="small"
                                                label={`Monotonic: ${log.metrics.monotonicityPct.toFixed(0)}%`}
                                                color={
                                                    log.metrics.monotonicityPct >= 90
                                                        ? "success"
                                                        : "warning"
                                                }
                                            />
                                            <Chip
                                                size="small"
                                                label={`Heater σ: ${log.metrics.heaterStdDev.toFixed(1)}%`}
                                            />
                                            {typeof log.metrics.totalEnergyKj ===
                                                "number" && (
                                                <Chip
                                                    size="small"
                                                    variant="outlined"
                                                    label={`${log.metrics.totalEnergyKj.toFixed(1)} kJ`}
                                                />
                                            )}
                                            {log.weightLossPct != null && (
                                                <Chip
                                                    size="small"
                                                    color="primary"
                                                    label={`Loss: ${log.weightLossPct.toFixed(1)}%`}
                                                />
                                            )}
                                            {log.cuppingRating != null && (
                                                <Chip
                                                    size="small"
                                                    color="secondary"
                                                    label={`★ ${log.cuppingRating}/5`}
                                                />
                                            )}
                                            {log.metrics.fanRpmRmsError !== null && (
                                                <Chip
                                                    size="small"
                                                    label={`Fan RPM Err: ${Math.round(log.metrics.fanRpmRmsError)}`}
                                                />
                                            )}
                                        </Stack>
                                        <Stack
                                            direction={{ xs: "column", sm: "row" }}
                                            spacing={1}
                                            sx={{ mt: 1.25 }}
                                        >
                                            <TextField
                                                size="small"
                                                type="number"
                                                label="Green (g)"
                                                value={log.batchGrams || 50}
                                                onChange={(e) => {
                                                    const g =
                                                        Number(e.target.value) || 50;
                                                    const r = log.roastedGrams;
                                                    const wl =
                                                        r && g > 0
                                                            ? ((g - r) / g) * 100
                                                            : null;
                                                    onUpdateLog(log.id, {
                                                        batchGrams: g,
                                                        weightLossPct: wl,
                                                    });
                                                }}
                                                sx={{ width: 95 }}
                                            />
                                            <TextField
                                                size="small"
                                                type="number"
                                                label="Roasted (g)"
                                                value={log.roastedGrams ?? ""}
                                                onChange={(e) => {
                                                    const raw = e.target.value;
                                                    const r = raw
                                                        ? Number(raw)
                                                        : null;
                                                    const g = log.batchGrams || 50;
                                                    const wl =
                                                        r && g > 0
                                                            ? ((g - r) / g) * 100
                                                            : null;
                                                    onUpdateLog(log.id, {
                                                        roastedGrams: r,
                                                        weightLossPct: wl,
                                                    });
                                                }}
                                                sx={{ width: 105 }}
                                            />
                                            <TextField
                                                size="small"
                                                type="number"
                                                label="Rating (1-5)"
                                                inputProps={{ min: 1, max: 5, step: 0.5 }}
                                                value={log.cuppingRating ?? ""}
                                                onChange={(e) =>
                                                    onUpdateLog(log.id, {
                                                        cuppingRating: e.target.value
                                                            ? Number(e.target.value)
                                                            : null,
                                                    })
                                                }
                                                sx={{ width: 105 }}
                                            />
                                            <TextField
                                                size="small"
                                                label="Cupping & Color Notes"
                                                value={log.notes || ""}
                                                onChange={(e) =>
                                                    onUpdateLog(log.id, {
                                                        notes: e.target.value,
                                                    })
                                                }
                                                sx={{ minWidth: 220, flexGrow: 1 }}
                                            />
                                        </Stack>
                                    </Box>
                                    <Stack direction="row" spacing={0.75}>
                                        <Button
                                            size="small"
                                            variant={
                                                compareLogIds.includes(log.id)
                                                    ? "contained"
                                                    : "outlined"
                                            }
                                            startIcon={<CompareArrowsIcon />}
                                            onClick={() => toggleCompare(log.id)}
                                        >
                                            Compare
                                        </Button>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<DownloadIcon />}
                                            onClick={() => handleDownloadCsv(log)}
                                        >
                                            CSV
                                        </Button>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<DownloadIcon />}
                                            onClick={() => handleDownloadAlog(log)}
                                        >
                                            Artisan .alog
                                        </Button>
                                        <IconButton
                                            size="small"
                                            color="error"
                                            onClick={() => onDeleteLog(log.id)}
                                        >
                                            <DeleteOutlineIcon fontSize="small" />
                                        </IconButton>
                                    </Stack>
                                </Stack>
                            </Paper>
                        ))
                    )}
                </Stack>
            )}
            <Divider sx={{ display: "none" }} />
        </Stack>
    );
}
