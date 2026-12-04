import { useEffect, useReducer, useRef, useState } from "react";
import protobuf from "protobufjs";
import Badge from "@mui/material/Badge";
import Container from "@mui/material/Container";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { BlePanel } from "./components/sections/BlePanel";
import { LibraryPanel } from "./ikawamod/LibraryPanel";
import {
    INSPECTABLE_SETTINGS,
    PidInspectorCard,
    type ReadSettingEntry,
} from "./ikawamod/PidInspectorCard";
import { PrecisionBuilderPanel } from "./ikawamod/PrecisionBuilderPanel";
import { SmoothnessDiagnosticsCard } from "./ikawamod/SmoothnessDiagnosticsCard";
import { computeSmoothnessMetrics } from "./ikawamod/algorithms";
import {
    loadCooldownProfileId,
    loadDateFormat,
    loadLibraryProfiles,
    loadRoastLogs,
    loadWarmupProfileId,
    saveCooldownProfileId,
    saveDateFormat,
    saveLibraryProfiles,
    saveRoastLogs,
    saveWarmupProfileId,
} from "./ikawamod/storage";
import { STARTER_LIBRARY_PROFILES } from "./ikawamod/starterLibrary";
import type {
    BuilderSpec,
    DateFormatStyle,
    DropPreset,
    LibraryProfile,
    SavedRoastLog,
    TelemetryLogSample,
} from "./ikawamod/types";
// using Ikawa defaults only (monotone interpolation)
import {
    MAX_AIRFLOW_POINTS,
    MAX_AIRFLOW_RAW,
    MAX_COOLDOWN_SECONDS,
    MAX_RAW_Y,
    MAX_ROAST_SECONDS,
    MAX_TEMP_CELSIUS,
    META_AIRFLOW_MAX_RAW,
    META_AIRFLOW_MIN_RAW,
    MIN_COOLDOWN_SECONDS,
    WARN_TEMP_CELSIUS,
    MAX_TEMP_POINTS,
} from "./rules";
import {
    normalizeBase64String,
    base64ToUint8Array,
    uint8ArrayToBase64,
} from "./utils/base64";
import {
    calculateMetaPoints,
    clampMetaPoints,
    alignLastAirflowPoint,
    normalizePoints,
    derivePointsFromWire,
} from "./utils/points";
import { generateDeviceToken } from "./utils/deviceToken";
import { toProtoProfile } from "./utils/encode";
import { isProLikeProfile } from "./utils/detect";
import {
    downsampleCurvePoints,
    downsampleAirflow,
} from "./utils/downsample";
import {
    extractBase64Candidates as extractBase64CandidatesService,
    transformGuess as transformGuessService,
    tryParseInputToObject as tryParseInputToObjectService,
    wireDecodeMessage as wireDecodeMessageService,
} from "./services/protobufService";
import { useProfileParser } from "./hooks/useProfileParser";
import { useProfileDirty } from "./hooks/useProfileDirty";
import { useChartDrag } from "./hooks/useChartDrag";
import { ParseDialog } from "./components/modals/ParseDialog";
import { NewProfileDialog } from "./components/modals/NewProfileDialog";
import { ProConvertDialog } from "./components/modals/ProConvertDialog";
import { OpenInAppDialog } from "./components/modals/OpenInAppDialog";
import { AppHeader } from "./components/layout/AppHeader";
import { OpenInAppFab } from "./components/layout/OpenInAppFab";
import { WelcomePanel } from "./components/sections/WelcomePanel";
import { ProfileEditor } from "./components/sections/ProfileEditor";
import { BLE_DIRECT_SEND_ENABLED } from "./ble/constants";
import {
    IkawaClient,
    normalizeTelemetrySample,
    type AppProfileLike,
    type DeviceRoastProfileLike,
    type RoastTelemetrySample,
    mapDeviceProfileToAppProfile,
    mapProfileToDeviceProfile,
} from "@freekawa/ikawa-home-protocol";
import { IkawaBleTransport } from "@freekawa/ikawa-home-web-bluetooth";
import type { IkawaProfile, Point } from "./types/profile";
import {
    NEW_PROFILE_TEMPLATES,
    type NewProfileTemplateId,
} from "./data/newProfileTemplates";
import {
    appReducer,
    initialAppState,
    type AppState,
} from "./app/reducer";
import {
    selectMenuOpen,
    selectProfileDirty,
    selectTempUnitLabel,
} from "./app/selectors";
// removed unused FormControl/Select imports
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip as ChartTooltip,
    Legend,
} from "chart.js";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    ChartTooltip,
    Legend,
);

const airflowCrosshairPlugin = {
    id: "airflowCrosshair",
    afterDatasetsDraw(chart: any, _args: any, opts: any) {
        const info = opts?.info;
        if (!info || !chart?.scales?.x || !chart?.scales?.air) return;
        const { rawX, rawY, percent } = info;
        if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;
        const xScale = chart.scales.x;
        const yScale = chart.scales.air;
        const xVal = rawX / 10;
        const yVal = rawY / 10;
        const xPx = xScale.getPixelForValue(xVal);
        const yPx = yScale.getPixelForValue(yVal);
        const ctx = chart.ctx;
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = "rgba(60,60,60,0.8)";
        ctx.lineWidth = 1;
        // vertical line
        ctx.beginPath();
        ctx.moveTo(xPx, yScale.top);
        ctx.lineTo(xPx, yScale.bottom);
        ctx.stroke();
        // horizontal line
        ctx.beginPath();
        ctx.moveTo(xScale.left, yPx);
        ctx.lineTo(xScale.right, yPx);
        ctx.stroke();

        const label = `${percent}%`;
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.font = "12px sans-serif";
        const pad = 4;
        const textW = ctx.measureText(label).width;
        const boxW = textW + pad * 2;
        const boxH = 16;
        const boxX = Math.min(
            Math.max(xPx + 6, xScale.left + 2),
            xScale.right - boxW - 2,
        );
        const boxY = Math.min(
            Math.max(yPx - boxH - 6, yScale.top + 2),
            yScale.bottom - boxH - 2,
        );
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.fillStyle = "white";
        ctx.fillText(label, boxX + pad, boxY + 12);
        ctx.restore();
    },
};

const tempWarnBandPlugin = {
    id: "tempWarnBand",
    beforeDraw(chart: any, _args: any, opts: any) {
        const warnC = opts?.warnC;
        if (!Number.isFinite(warnC)) return;
        const yScale = chart?.scales?.y;
        if (!yScale || !chart?.ctx) return;
        const top = yScale.getPixelForValue(yScale.max);
        const warn = yScale.getPixelForValue(warnC);
        if (!Number.isFinite(top) || !Number.isFinite(warn)) return;
        const { left, right } = chart.chartArea;
        const ctx = chart.ctx;
        ctx.save();
        ctx.fillStyle = "rgba(255,165,0,0.3)";
        ctx.fillRect(left, top, right - left, warn - top);
        ctx.strokeStyle = "rgba(255,140,0,0.8)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, warn);
        ctx.lineTo(right, warn);
        ctx.stroke();
        ctx.restore();
    },
};

ChartJS.register(airflowCrosshairPlugin, tempWarnBandPlugin);

const PROTO_PATH = `${import.meta.env.BASE_URL}proto/ikawa_profile.proto`;

// Extract roast markers from a guessed/decoded profile object
// Roast markers are typically not directly present in the wire format
// but can be inferred from meta_points or other fields
function extractRoastMarkersFromGuessed(_obj: Record<string, unknown>) {
    // For now, return empty array as roast markers are optional
    // and typically not encoded in the profile data
    // They may be added by the app based on temperature curve analysis
    return [];
}

// Calculate meta_points (roast end marker) based on curve_points
// Analysis of 100 Ikawa profiles shows:
// - Meta point time = last curve point time × 1.22 (average ratio)
// - Meta point Y value = 200 (average from 100 profiles analysis)
// - Range: ratio 1.15-1.33, offset 65-122 seconds after last curve point

// Normalize metadata from either field 8 (nested Metadata) or fields 9/12 (flat strings)
function normalizeMetadata(obj: Record<string, any>) {
    // Field 8 can be either a nested Metadata message or a plain string.
    if (typeof obj.metadata === "string") {
        return {
            origin: obj.metadata,
        };
    }
    // Handle nested Metadata message (field 8) - 84% of profiles
    if (obj.metadata && typeof obj.metadata === "object") {
        // Check if it's a properly decoded Metadata object
        if (
            obj.metadata.share_token ||
            obj.metadata.shareToken ||
            obj.metadata.short_id ||
            obj.metadata.shortId
        ) {
            return {
                share_token:
                    obj.metadata.share_token || obj.metadata.shareToken,
                short_id: obj.metadata.short_id || obj.metadata.shortId,
                origin: obj.metadata.origin || obj.metadata.farm,
                spare: obj.metadata.spare,
                zero: obj.metadata.zero || 0,
            };
        }
        // Check metadata_nested format from wire decode
        if (
            obj.metadata_nested &&
            Array.isArray(obj.metadata_nested) &&
            obj.metadata_nested.length > 0
        ) {
            const md = obj.metadata_nested[0];
            return {
                share_token: md["1"]?.[0] || md["1"],
                short_id: md["2"]?.[0] || md["2"],
                origin: md["3"]?.[0] || md["3"],
                spare: md["4"]?.[0] || md["4"],
                zero: md["5"]?.[0] || md["5"] || 0,
            };
        }
    }
    // Fallback to fields 9/12 (16% of profiles)
    return {
        share_token: obj.extra_string_9 || obj.extraString9 || obj.field_9,
        zero: parseInt(
            obj.extra_string_12 || obj.extraString12 || obj.field_12 || "0",
            10,
        ),
    };
}

function toAppProfile(profile: IkawaProfile): AppProfileLike {
    return {
        version: profile.version,
        profileName: profile.profile_name,
        deviceToken: profile.device_token,
        curvePoints: profile.curve_points,
        airflowPoints: profile.annotations,
        cooldownPoints: profile.meta_points,
        metadata: {
            shareToken: profile.metadata.share_token,
            shortId: profile.metadata.short_id,
            origin: profile.metadata.origin,
            farm: profile.metadata.farm,
            spare: profile.metadata.spare,
            zero: profile.metadata.zero,
        },
    };
}

function fromAppProfile(profile: AppProfileLike): IkawaProfile {
    return {
        version: profile.version,
        profile_name: profile.profileName,
        device_token: profile.deviceToken,
        curve_points: profile.curvePoints,
        annotations: profile.airflowPoints,
        meta_points: profile.cooldownPoints,
        metadata: {
            share_token: profile.metadata.shareToken,
            short_id: profile.metadata.shortId,
            origin: profile.metadata.origin,
            farm: profile.metadata.farm,
            spare: profile.metadata.spare,
            zero: profile.metadata.zero,
        },
    };
}


interface AppControllerProps {
    themeMode: "light" | "dark";
    onToggleTheme: () => void;
}

export default function App({
    themeMode,
    onToggleTheme,
}: AppControllerProps) {
    // snap settings
    const SNAP_TIME_STEP_SECONDS = 1; // 1 second
    const [state, dispatch] = useReducer(appReducer, initialAppState);
    const {
        snapEnabled,
        newProfileModalOpen,
        messageType,
        profile,
        base64In,
        base64Valid,
        decodeError,
        wireFallbackAvailable,
        wireFallbackGuess,
        draggingIdx,
        dragInfo,
        draggingAirIdx,
        airDragInfo,
        parseOpen,
        tempUnit,
        menuAnchorEl,
        shareBase,
        profileDirty,
        lastParsedWasPro,
        isDownsampledForHome,
        proConvertModalOpen,
        openInAppModalOpen,
        openInAppUrl,
        openInAppSource,
    } = state;

    const setField =
        <K extends keyof AppState>(key: K) =>
        (value: AppState[K] | ((prev: AppState[K]) => AppState[K])) =>
            dispatch({
                type: "setField",
                key,
                value,
            } as any);
    const setSnapEnabled = setField("snapEnabled");
    const setNewProfileModalOpen = setField("newProfileModalOpen");
    const setMessageType = setField("messageType");
    const setProfile = setField("profile");
    const setBase64In = setField("base64In");
    const setBase64Valid = setField("base64Valid");
    const setDecodeError = setField("decodeError");
    const setWireFallbackAvailable = setField("wireFallbackAvailable");
    const setWireFallbackGuess = setField("wireFallbackGuess");
    const setDraggingIdx = setField("draggingIdx");
    const setDragInfo = setField("dragInfo");
    const setDraggingAirIdx = setField("draggingAirIdx");
    const setAirDragInfo = setField("airDragInfo");
    const setParseOpen = setField("parseOpen");
    const setTempUnit = setField("tempUnit");
    const setMenuAnchorEl = setField("menuAnchorEl");
    const setShareBase = setField("shareBase");
    const setProfileDirty = setField("profileDirty");
    const setLastParsedWasPro = setField("lastParsedWasPro");
    const setIsDownsampledForHome = setField("isDownsampledForHome");
    const setProConvertModalOpen = setField("proConvertModalOpen");
    const setOpenInAppModalOpen = setField("openInAppModalOpen");
    const setOpenInAppUrl = setField("openInAppUrl");
    const setOpenInAppSource = setField("openInAppSource");

    const chartRef = useRef<any>(null);
    const lastParsedRef = useRef<string | null>(null);
    const lastParsedProfileRef = useRef<string | null>(null);
    const parseInputRef = useRef<HTMLInputElement | null>(null);
    const deviceTokenRegeneratedRef = useRef(false);
    const ikawaClientRef = useRef<IkawaClient | null>(null);
    const bleDisconnectCleanupRef = useRef<(() => void) | null>(null);
    const bleTelemetryIntervalRef = useRef<number | null>(null);
    const bleTelemetryBusyRef = useRef(false);
    const bleCommandQueueRef = useRef<Promise<void>>(Promise.resolve());
    const bleCommandActiveRef = useRef(false);
    const bleQueuedCommandCountRef = useRef(0);
    const [bleSupported] = useState(() => {
        return IkawaBleTransport.isSupported();
    });
    const [bleConnected, setBleConnected] = useState(false);
    const [bleBusy, setBleBusy] = useState(false);
    const [bleDeviceName, setBleDeviceName] = useState("");
    const [bleMtu, setBleMtu] = useState<number | null>(null);
    const [bleError, setBleError] = useState<string | null>(null);
    const [bleLastResponse, setBleLastResponse] = useState("");
    const [bleProfileSchema, setBleProfileSchema] = useState(1);
    const [bleLoadedProfile, setBleLoadedProfile] =
        useState<IkawaProfile | null>(null);
    const [bleTelemetryRunning, setBleTelemetryRunning] = useState(false);
    const [bleTelemetryBusy, setBleTelemetryBusy] = useState(false);
    const [bleTelemetryError, setBleTelemetryError] = useState<string | null>(
        null,
    );
    const [bleTelemetrySample, setBleTelemetrySample] =
        useState<RoastTelemetrySample | null>(null);
    const [bleTelemetryHistory, setBleTelemetryHistory] = useState<
        RoastTelemetrySample[]
    >([]);
    const [activeTab, setActiveTab] = useState<
        "library" | "builder" | "editor" | "roaster"
    >("builder");
    const [libraryProfiles, setLibraryProfiles] = useState<LibraryProfile[]>(() => {
        const saved = loadLibraryProfiles();
        if (saved.length === 0) return STARTER_LIBRARY_PROFILES;
        const existingIds = new Set(saved.map((p) => p.id));
        const missingStarters = STARTER_LIBRARY_PROFILES.filter(
            (p) => !existingIds.has(p.id),
        );
        return missingStarters.length > 0
            ? [...missingStarters, ...saved]
            : saved;
    });
    const [roastLogs, setRoastLogs] = useState<SavedRoastLog[]>(() =>
        loadRoastLogs(),
    );
    const [builderInitialSpec, setBuilderInitialSpec] =
        useState<BuilderSpec | null>(null);
    const [activeLibraryProfileId, setActiveLibraryProfileId] = useState<
        string | null
    >(null);
    const [editorOverlayIds, setEditorOverlayIds] = useState<string[]>([]);
    const [dateFormat, setDateFormat] = useState<DateFormatStyle>(() =>
        loadDateFormat(),
    );
    const [warmupProfileId, setWarmupProfileId] = useState<string>(() =>
        loadWarmupProfileId(),
    );
    const [cooldownProfileId, setCooldownProfileId] = useState<string>(() =>
        loadCooldownProfileId(),
    );
    const [lastTelemetryAtMs, setLastTelemetryAtMs] = useState<number | null>(
        null,
    );
    const [profileVerifyStatus, setProfileVerifyStatus] = useState<{
        ok: boolean;
        message: string;
        checkedAt: string;
    } | null>(null);
    const [diagnosticSamples, setDiagnosticSamples] = useState<
        TelemetryLogSample[]
    >([]);
    const [firstCrackSeconds, setFirstCrackSeconds] = useState<number | null>(
        null,
    );

    useEffect(() => {
        saveDateFormat(dateFormat);
    }, [dateFormat]);

    useEffect(() => {
        saveWarmupProfileId(warmupProfileId);
    }, [warmupProfileId]);

    useEffect(() => {
        saveCooldownProfileId(cooldownProfileId);
    }, [cooldownProfileId]);

    useEffect(() => {
        saveLibraryProfiles(libraryProfiles);
    }, [libraryProfiles]);

    useEffect(() => {
        saveRoastLogs(roastLogs);
    }, [roastLogs]);

    useEffect(() => {
        localStorage.setItem("ikawamod.tempUnit", tempUnit);
    }, [tempUnit]);

    const stopTelemetryInterval = () => {
        if (bleTelemetryIntervalRef.current !== null) {
            window.clearInterval(bleTelemetryIntervalRef.current);
            bleTelemetryIntervalRef.current = null;
        }
        setBleTelemetryRunning(false);
    };

    const startTelemetryInterval = () => {
        if (bleTelemetryIntervalRef.current !== null) {
            return;
        }
        bleTelemetryIntervalRef.current = window.setInterval(() => {
            void handleBleTelemetryTick();
        }, 500);
        setBleTelemetryRunning(true);
    };

    const queueBleCommand = ({
        task,
        pauseTelemetry = false,
        setBusy = true,
        clearError = true,
    }: {
        task: () => Promise<void>;
        pauseTelemetry?: boolean;
        setBusy?: boolean;
        clearError?: boolean;
    }) => {
        const shouldResumeTelemetry =
            pauseTelemetry && bleTelemetryIntervalRef.current !== null;
        if (pauseTelemetry) {
            stopTelemetryInterval();
        }
        if (setBusy) {
            setBleBusy(true);
        }
        if (clearError) {
            setBleError(null);
        }

        bleQueuedCommandCountRef.current += 1;
        const run = async () => {
            bleQueuedCommandCountRef.current -= 1;
            bleCommandActiveRef.current = true;
            try {
                await task();
            } finally {
                bleCommandActiveRef.current = false;
            }
        };

        const queued = bleCommandQueueRef.current
            .catch(() => {
                // keep queue alive after a rejected command
            })
            .then(run);

        bleCommandQueueRef.current = queued;

        return queued
            .catch((error) => {
                setBleError(error instanceof Error ? error.message : String(error));
            })
            .finally(() => {
                if (setBusy) {
                    setBleBusy(false);
                }
                if (
                    shouldResumeTelemetry &&
                    bleTelemetryIntervalRef.current === null &&
                    bleConnected
                ) {
                    startTelemetryInterval();
                }
            });
    };

    // using Ikawa defaults only (monotone interpolation)
    const tension = 0.45;
    const cubicMode = "monotone"; // Ikawa default
    const pointRadius = 4;
    const airOpacity = 0.15;
    const tempUnitLabel = selectTempUnitLabel(tempUnit);
    const menuOpen = selectMenuOpen(menuAnchorEl);
    const tempToDisplay = (c: number) =>
        tempUnit === "C" ? c : c * (9 / 5) + 32;
    const tempToDisplayInt = (c: number) => Math.round(tempToDisplay(c));
    const displayToTempC = (v: number) =>
        tempUnit === "C" ? v : (v - 32) * (5 / 9);

    useEffect(() => {
        if (parseOpen && parseInputRef.current) {
            parseInputRef.current.focus();
        }
    }, [parseOpen]);

    useProfileDirty({
        profile,
        messageType,
        profileDirty,
        lastParsedProfileSnapshot: lastParsedProfileRef.current,
        deviceTokenRegeneratedRef,
        setProfileDirty,
        setProfile,
    });

    const isProfileDirtyNow = () => {
        return selectProfileDirty(profile, lastParsedProfileRef.current);
    };

    useEffect(() => {
        protobuf.load(PROTO_PATH).then((r) => {
            setMessageType(r.lookupType("ikawa.IkawaProfile"));
        });
    }, []);

    useEffect(() => {
        const client = new IkawaClient(new IkawaBleTransport());
        ikawaClientRef.current = client;
        bleDisconnectCleanupRef.current = client.onDisconnect(() => {
            setBleConnected(false);
            setBleMtu(null);
            setBleLoadedProfile(null);
            if (bleTelemetryIntervalRef.current !== null) {
                window.clearInterval(bleTelemetryIntervalRef.current);
                bleTelemetryIntervalRef.current = null;
            }
            setBleTelemetryRunning(false);
        });

        return () => {
            if (bleTelemetryIntervalRef.current !== null) {
                window.clearInterval(bleTelemetryIntervalRef.current);
                bleTelemetryIntervalRef.current = null;
            }
            bleDisconnectCleanupRef.current?.();
            client.destroy();
            ikawaClientRef.current = null;
        };
    }, []);

    useProfileParser({
        base64In,
        messageType,
        setBase64Valid,
        setDecodeError,
        setWireFallbackAvailable,
        setWireFallbackGuess,
    });

    // Show new profile modal
    const newProfile = () => {
        setNewProfileModalOpen(true);
    };

    // Create profile from selected baseline template
    const createProfileFromTemplate = (templateId: NewProfileTemplateId) => {
        const template = NEW_PROFILE_TEMPLATES.find(
            (item) => item.id === templateId,
        );
        if (!template) {
            console.error("Unknown template id:", templateId);
            return;
        }

        if (!messageType) {
            setDecodeError("Schema not loaded yet. Please try again.");
            return;
        }

        try {
            const res = tryParseInputToObject(template.roastProfileLink);
            const obj = res.obj as Record<string, any>;

            const curvePoints = normalizePoints(
                obj.curve_points || obj.curvePoints || [],
            );
            const annotations = normalizePoints(
                obj.annotations || obj.annotation || [],
            );
            const parsedMetaPoints = normalizePoints(
                obj.meta_points || obj.metaPoints || [],
            );
            const parsedMetadata = normalizeMetadata(obj);
            const lastCurveX = curvePoints[curvePoints.length - 1]?.x ?? 0;
            const metaPointsSource =
                parsedMetaPoints.length > 0
                    ? parsedMetaPoints
                    : calculateMetaPoints(curvePoints);

            // Import-safe fork mode: preserve template structure/context and
            // mint a fresh device token, but do not invent share IDs.
            // Synthetic share_token/short_id appears to make IKAWA Home ignore
            // import (likely unresolved cloud identity).
            const parsedFarm =
                "farm" in parsedMetadata ? parsedMetadata.farm : undefined;
            const forkedMetadata = {
                origin:
                    parsedMetadata.origin || parsedFarm || template.process,
                farm:
                    parsedFarm || parsedMetadata.origin || template.process,
                spare:
                    "spare" in parsedMetadata
                        ? parsedMetadata.spare || ""
                        : "",
                zero:
                    typeof parsedMetadata.zero === "number"
                        ? parsedMetadata.zero
                        : 0,
            };

            const p = {
                version: obj.version || 1,
                profile_name: template.name,
                device_token: generateDeviceToken(),
                curve_points: curvePoints,
                annotations: alignLastAirflowPoint(annotations, curvePoints) || [],
                meta_points: clampMetaPoints(
                    metaPointsSource,
                    MAX_ROAST_SECONDS * 10,
                    lastCurveX,
                    MIN_COOLDOWN_SECONDS * 10,
                    true,
                    META_AIRFLOW_MIN_RAW,
                    META_AIRFLOW_MAX_RAW,
                    MAX_COOLDOWN_SECONDS * 10,
                ),
                metadata: forkedMetadata,
                _cooldownMinEnforced: true,
            };

            setProfile(p);
            setShareBase("https://share.ikawa.support/profile_home/?");
            setDecodeError(null);
            lastParsedProfileRef.current = null;
            deviceTokenRegeneratedRef.current = false;
            setProfileDirty(true);
            setLastParsedWasPro(false);
            setIsDownsampledForHome(true);
            setBase64In("");
            setNewProfileModalOpen(false);
        } catch (err) {
            console.error("Failed to create profile from template:", err);
            setDecodeError("Failed to load selected template.");
        }
    };

    const extractBase64Candidates = (s: string) =>
        extractBase64CandidatesService(s);

    const tryParseInputToObject = (s: string) => {
        if (!messageType) throw new Error("Schema not loaded");
        return tryParseInputToObjectService(
            s,
            messageType,
            extractRoastMarkersFromGuessed,
        );
    };

    const wireDecodeMessage = (bytes: Uint8Array, depth = 0) =>
        wireDecodeMessageService(bytes, depth);

    const transformGuess = (decoded: Record<string, any>) =>
        transformGuessService(decoded);

    const parseBase64 = (input?: string) => {
        if (!messageType) return;
        try {
            const rawInput = (input ?? base64In).trim();
            // capture share base from input URL if present
            try {
                const u = new URL(rawInput);
                if (u.origin.includes("share.ikawa.support")) {
                    const base = `${u.origin}${u.pathname}?`;
                    setShareBase(base);
                    const isPro = u.pathname.includes("/profile/");
                    setLastParsedWasPro(isPro);
                    setIsDownsampledForHome(!isPro);
                    if (isPro) setProConvertModalOpen(true);
                }
            } catch (_) {
                // not a URL
            }
            const res = tryParseInputToObject(rawInput);
            const obj = res.obj as Record<string, any>;

            // Use helper functions for consistent normalization
            const curvePoints = normalizePoints(
                obj.curve_points || obj.curvePoints || [],
            );
            const annotations = normalizePoints(
                obj.annotations || obj.annotation || [],
            );
            const metaPoints = normalizePoints(
                obj.meta_points || obj.metaPoints || [],
            );
            const metadata = normalizeMetadata(obj);

            // attach roast markers if present on guessed object
            let roastMarkers = [];
            if (obj.roast_markers && Array.isArray(obj.roast_markers)) {
                roastMarkers = obj.roast_markers.map((m: any) => ({
                    time_raw: Number(m.time_raw),
                    label: m.label || "",
                    stage: m.stage || "UNKNOWN",
                }));
            } else {
                // try to extract from other fields heuristically
                roastMarkers = extractRoastMarkersFromGuessed(obj);
            }

            const normalized = {
                version: obj.version || 1,
                profile_name:
                    obj.profile_name || obj.profileName || obj.profile || "",
                device_token:
                    obj.device_token ||
                    obj.deviceToken ||
                    obj.device ||
                    undefined,
                curve_points: curvePoints,
                annotations:
                    alignLastAirflowPoint(annotations, curvePoints) || [],
                meta_points: clampMetaPoints(
                    metaPoints,
                    MAX_ROAST_SECONDS * 10,
                    curvePoints[curvePoints.length - 1]?.x ?? 0,
                    MIN_COOLDOWN_SECONDS * 10,
                    true,
                    META_AIRFLOW_MIN_RAW,
                    META_AIRFLOW_MAX_RAW,
                    MAX_COOLDOWN_SECONDS * 10,
                ),
                metadata: metadata,
                roast_markers: roastMarkers,
                _cooldownMinEnforced: true,
            };

            // If schema decode produced no points, try wire-format heuristic extraction
            if (
                normalized.curve_points.length === 0 &&
                normalized.annotations.length === 0 &&
                normalized.meta_points.length === 0
            ) {
                try {
                    const normalizedB64 = res.normalizedB64 || base64In.trim();
                    const u8 = base64ToUint8Array(normalizedB64);
                    const decoded = wireDecodeMessage(u8);
                    const derived = derivePointsFromWire(decoded);
                    if (derived) {
                        normalized.curve_points = derived.curve_points || [];
                        normalized.annotations = derived.annotations || [];
                        normalized.meta_points = derived.meta_points || [];
                    }
                } catch (_) {
                    // ignore and keep empty points
                }
            }

            setProfile(normalized);
            // update the input box with the normalized (clean) base64 for clarity
            setBase64In(res.normalizedB64 || "");
            setDecodeError(null);
            lastParsedRef.current = res.normalizedB64 || rawInput;
            lastParsedProfileRef.current = JSON.stringify(normalized);
            deviceTokenRegeneratedRef.current = false;
            setProfileDirty(false);
            // If input wasn't a Pro URL, infer Pro-ness from payload shape
            if (!rawInput.includes("share.ikawa.support/profile/?")) {
                const proLike = isProLikeProfile(normalized);
                setLastParsedWasPro(proLike);
                setIsDownsampledForHome(!proLike);
                if (proLike) setProConvertModalOpen(true);
            }
        } catch (e) {
            const msg = String(e);
            const hint =
                "Possible causes: you pasted a full share URL instead of the token, or the string contains URL-safe base64 / padding issues. Try pasting just the token after the '?' if problems persist.";
            setDecodeError(msg + " — " + hint);
            // fallback: try the legacy protobuf (if available), then wire-format parse
            try {
                const candidates = extractBase64Candidates(base64In.trim());
                for (const token of candidates) {
                    try {
                        const normalized = normalizeBase64String(token);
                        const u8 = base64ToUint8Array(normalized);

                        // schema-free wire decode as last resort
                        const decoded = wireDecodeMessage(u8);
                        const guessed = transformGuess(decoded);
                        const normalizedObj = { ...guessed };
                        normalizedObj.profile_name =
                            guessed.profile_name || guessed.profile || "";
                        setProfile(normalizedObj);
                        setBase64In(normalized);
                        setDecodeError(null);
                        return;
                    } catch (inner) {
                        // continue to next candidate
                    }
                }
            } catch (tErr) {
                // ignore
            }
        }
    };

    const encodeProfileRaw = (
        p: Record<string, any> | null,
        opts: Record<string, any> = {},
    ) => {
        if (!p || !messageType) return null;
        try {
            const maybe = messageType.fromObject(
                toProtoProfile(p, opts) || {},
            );
            const buf = messageType.encode(maybe).finish();
            return uint8ArrayToBase64(buf);
        } catch (_) {
            return null;
        }
    };

    const getEncodedToken = () => {
        const dirtyNow = isProfileDirtyNow();
        const b64 = encodeProfileRaw(profile, { stripMetadata: false });
        if (!b64)
            return {
                token: lastParsedRef.current || null,
                source: "original (encode failed)",
            };
        if (
            lastParsedRef.current &&
            !dirtyNow &&
            b64 === lastParsedRef.current
        ) {
            return { token: lastParsedRef.current, source: "original" };
        }
        return { token: b64, source: "re-encoded" };
    };

    const points =
        profile && profile.curve_points
            ? profile.curve_points.map((p: any, i: number) => ({
                  index: i,
                  x: p.x,
                  y: p.y,
              }))
            : [];

    const airflowPoints =
        profile && profile.annotations
            ? profile.annotations.map((p: any, i: number) => ({
                  index: i,
                  x: p.x,
                  y: p.y,
              }))
            : [];

    const metaAirflowPoint =
        profile && Array.isArray(profile.meta_points)
            ? profile.meta_points[0]
            : null;

    const airflowRawToPercent = (raw: number) => {
        const v = Number(raw);
        if (!Number.isFinite(v)) return 0;
        return Math.max(
            0,
            Math.min(100, Math.round((v / MAX_AIRFLOW_RAW) * 100)),
        );
    };

    const airflowPercentToRaw = (pct: number) => {
        const v = Number(pct);
        if (!Number.isFinite(v)) return 0;
        const clamped = Math.max(0, Math.min(100, v));
        return Math.round((clamped / 100) * MAX_AIRFLOW_RAW);
    };

    const displayAirflowPoints = (() => {
        const pts: Array<{
            index: number;
            x: number;
            y: number;
            source: "annotation" | "meta";
        }> = airflowPoints.map((p: any) => ({
            ...p,
            source: "annotation" as const,
        }));
        if (metaAirflowPoint && Number.isFinite(Number(metaAirflowPoint.x))) {
            pts.push({
                index: pts.length,
                x: metaAirflowPoint.x,
                y: metaAirflowPoint.y,
                    source: "meta" as const,
            });
        }
        return pts;
    })();

    const lastAnnotationIndex = Math.max(
        0,
        (profile?.annotations?.length || 0) - 1,
    );

    // normalize numeric values to avoid NaN and rendering issues
    const numericPoints = points.map((p: any) => ({
        x: Number(p.x || 0),
        y: Number(p.y || 0),
    }));

    const numericAir = displayAirflowPoints.map((p: any) => ({
        x: Number(p.x || 0),
        y: Number(p.y || 0),
    }));

    // Build Chart.js data using numeric x (seconds) so we can overlay airflow
    // Add marker datasets: each roast marker is represented as a vertical dotted line
    const markerDatasets = (profile?.roast_markers || []).map(
        (m: any, i: number) => {
        const secs = (Number(m.time_raw) || 0) / 10;
        const color =
            m.stage === "FIRST_CRACK"
                ? "white"
                : m.stage === "YELLOWING"
                  ? "gold"
                  : m.stage === "DEVELOPMENT"
                    ? "cyan"
                    : m.stage === "COOL_DOWN"
                      ? "blue"
                      : "rgba(255,255,255,0.6)";
        return {
            label: `marker-${i}`,
            data: [
                { x: secs, y: 0 },
                { x: secs, y: MAX_TEMP_CELSIUS },
            ],
            parsing: true,
            showLine: true,
            fill: false,
            borderColor: color,
            borderWidth: 2,
            borderDash: [6, 6],
            pointRadius: 0,
            yAxisID: "y",
        };
        },
    );

    const editorOverlayDatasets = editorOverlayIds
        .map((id) => libraryProfiles.find((lp) => lp.id === id))
        .filter((lp): lp is LibraryProfile => Boolean(lp))
        .map((lp) => ({
            label: `Overlay: ${lp.name}`,
            data: (lp.profile.curve_points || []).map((p) => ({
                x: p.x / 10,
                y: tempToDisplayInt(p.y / 10),
            })),
            parsing: true,
            showLine: true,
            fill: false,
            borderColor: "rgba(123, 31, 162, 0.75)",
            borderDash: [6, 4],
            borderWidth: 2,
            pointRadius: 2,
            tension: tension,
        }));

    const chartData = {
        datasets: [
            {
                label: `Temp (${tempUnitLabel})`,
                data: numericPoints.map((p: any) => ({
                    x: p.x / 10,
                    y: tempToDisplayInt(p.y / 10),
                })),
                // parsing enabled so Chart.js uses the provided x/y values (seconds/°C)
                parsing: true,
                showLine: true,
                fill: false,
                borderColor: "rgb(255,99,132)",
                backgroundColor: "rgba(255,99,132,0.2)",
                tension: tension,
                cubicInterpolationMode: cubicMode,
                pointRadius: pointRadius,
            },
            {
                label: "Airflow",
                data: numericAir.map((p: any) => ({ x: p.x / 10, y: p.y / 10 })),
                // parsing enabled so Chart.js uses the provided x/y values (seconds/°C)
                parsing: true,
                showLine: true,
                fill: true,
                borderColor: "rgba(0,150,136,0.9)",
                backgroundColor: `rgba(0,150,136,${airOpacity})`,
                pointRadius: 3,
                yAxisID: "air",
            },
            ...editorOverlayDatasets,
            ...markerDatasets,
        ],
    };

    // compute airflow y-axis max
    const maxAirY = Math.max(
        100,
        (numericAir.reduce((m, p) => Math.max(m, p.y / 10), 0) || 0) * 1.2,
    );

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        transitions: {
            active: { animation: { duration: 0 } },
            resize: { animation: { duration: 0 } },
            show: { animation: { duration: 0 } },
            hide: { animation: { duration: 0 } },
        },
        plugins: {
            legend: { display: false },
            airflowCrosshair: { info: airDragInfo },
            tempWarnBand: { warnC: tempToDisplayInt(WARN_TEMP_CELSIUS) },
            tooltip: {
                animation: false,
                callbacks: {
                    title: (items: any[]) => {
                        const xVal = Number(items?.[0]?.parsed?.x || 0);
                        const mins = Math.floor(xVal / 60);
                        const secs = Math.round(xVal % 60)
                            .toString()
                            .padStart(2, "0");
                        return `${mins}:${secs}`;
                    },
                    label: (ctx: any) => {
                        const label = ctx.dataset?.label || "";
                        if (label === "Airflow") {
                            const raw = Number(ctx.parsed?.y || 0) * 10;
                            const pct = Math.round(
                                (raw / MAX_AIRFLOW_RAW) * 100,
                            );
                            return `Airflow: ${pct}%`;
                        }
                        if (label.startsWith("Temp")) {
                            const t = Math.round(Number(ctx.parsed?.y || 0));
                            return `Temp: ${t}${tempUnitLabel}`;
                        }
                        return `${label}: ${ctx.parsed?.y ?? ""}`;
                    },
                },
            },
        },
        interaction: {
            mode: "nearest",
            intersect: false,
        },
        scales: {
            x: {
                type: "linear",
                title: { display: true, text: "Time" },
                ticks: {
                    callback: function (val: any, _idx: any, _values: any) {
                        const s = Number(val);
                        if (isNaN(s)) return val;
                        const m = Math.floor(s / 60);
                        const sec = Math.round(s % 60)
                            .toString()
                            .padStart(2, "0");
                        return `${m}:${sec}`;
                    },
                },
            },
            y: {
                title: {
                    display: true,
                    text: `Temperature (${tempUnitLabel})`,
                },
                min: tempToDisplayInt(0),
                max: tempToDisplayInt(MAX_TEMP_CELSIUS),
                ticks: { stepSize: 25 },
            },
            air: { display: false, position: "right", min: 0, max: maxAirY },
        },
    };

    // Update a single curve point using a functional state update to avoid stale closures
    // Also recalculates meta_points when the last curve point changes
    // Auto-aligns last airflow point when last curve point's x changes
    const updateCurvePoint = (
        idx: number,
        field: "x" | "y",
        val: number,
    ) => {
        if (idx === 0) return;
        const maxRawX = MAX_ROAST_SECONDS * 10;
        setProfile((prev: any) => {
            const p = { ...prev };
            const curvePointsLength = (p.curve_points || []).length;
            const isLastPoint = idx === curvePointsLength - 1;
            const prevX = p.curve_points?.[idx - 1]?.x ?? 0;
            const nextX =
                p.curve_points?.[idx + 1]?.x ?? Number.POSITIVE_INFINITY;
            const enforceMinCooldown = Boolean(p._cooldownMinEnforced);
            const minDeltaRaw = snapEnabled ? SNAP_TIME_STEP_SECONDS * 10 : 1;

            p.curve_points = (p.curve_points || []).map(
                (pt: any, i: number) =>
                i === idx
                    ? {
                          ...pt,
                          [field]:
                              field === "x"
                                  ? Math.max(
                                        prevX + minDeltaRaw,
                                        Math.min(
                                            Number(val),
                                            maxRawX,
                                            nextX - minDeltaRaw,
                                        ),
                                    )
                                  : Math.max(
                                        0,
                                        Math.min(Number(val), MAX_RAW_Y),
                                    ),
                      }
                    : pt,
            );
            // Recalculate meta_points based on updated curve_points
            p.meta_points = clampMetaPoints(
                calculateMetaPoints(p.curve_points),
                maxRawX,
                p.curve_points[curvePointsLength - 1]?.x ?? 0,
                MIN_COOLDOWN_SECONDS * 10,
                enforceMinCooldown,
                META_AIRFLOW_MIN_RAW,
                META_AIRFLOW_MAX_RAW,
                MAX_COOLDOWN_SECONDS * 10,
            );

            // Auto-align last airflow point when last curve point's x changes
            if (isLastPoint && field === "x") {
                p.annotations = alignLastAirflowPoint(
                    p.annotations,
                    p.curve_points,
                );
            }
            return p;
        });
    };

    // Update both x and y at once to avoid race conditions when dragging
    // Also recalculates meta_points when the last curve point changes
    // Auto-aligns last airflow point when last curve point is dragged
    const updateCurvePointXY = (idx: number, rawX: number, rawY: number) => {
        if (idx === 0) return;
        const maxRawX = MAX_ROAST_SECONDS * 10;
        const clampedY = Math.max(0, Math.min(Number(rawY), MAX_RAW_Y));
        setProfile((prev: any) => {
            const p = { ...prev };
            const curvePointsLength = (p.curve_points || []).length;
            const isLastPoint = idx === curvePointsLength - 1;
            const enforceMinCooldown = Boolean(p._cooldownMinEnforced);
            const prevX = p.curve_points?.[idx - 1]?.x ?? 0;
            const nextX =
                p.curve_points?.[idx + 1]?.x ?? Number.POSITIVE_INFINITY;
            const minDeltaRaw = snapEnabled ? SNAP_TIME_STEP_SECONDS * 10 : 1;
            const clampedX = Math.max(
                prevX + minDeltaRaw,
                Math.min(Number(rawX), maxRawX, nextX - minDeltaRaw),
            );

            p.curve_points = (p.curve_points || []).map(
                (pt: any, i: number) =>
                i === idx ? { ...pt, x: clampedX, y: clampedY } : pt,
            );
            // Recalculate meta_points based on updated curve_points
            p.meta_points = clampMetaPoints(
                calculateMetaPoints(p.curve_points),
                maxRawX,
                p.curve_points[curvePointsLength - 1]?.x ?? 0,
                MIN_COOLDOWN_SECONDS * 10,
                enforceMinCooldown,
                META_AIRFLOW_MIN_RAW,
                META_AIRFLOW_MAX_RAW,
                MAX_COOLDOWN_SECONDS * 10,
            );

            // Auto-align last airflow point when last curve point is dragged
            if (isLastPoint) {
                p.annotations = alignLastAirflowPoint(
                    p.annotations,
                    p.curve_points,
                );
            }
            return p;
        });
    };

    // helpers to set time (seconds) and temp (degrees) from user-friendly inputs
    const setPointTimeSeconds = (idx: number, secVal: string) => {
        if (idx === 0) return;
        let secs = Number(secVal);
        if (Number.isNaN(secs)) return;
        secs = Math.round(secs);
        const raw = Math.round(secs * 10);

        updateCurvePoint(idx, "x", raw);
    };

    const setPointTempDegrees = (idx: number, degVal: string) => {
        if (idx === 0) return;
        let displayVal = Number(degVal);
        if (Number.isNaN(displayVal)) return;
        if (snapEnabled) displayVal = Math.round(displayVal);
        const celsius = displayToTempC(displayVal);
        const raw = Math.round(celsius * 10);
        updateCurvePoint(idx, "y", raw);
    };

    const setAirflowTimeSeconds = (
        idx: number,
        secVal: string,
        source: "annotation" | "meta" = "annotation",
    ) => {
        if (idx === 0 && source !== "meta") return;
        let secs = Number(secVal);
        if (Number.isNaN(secs)) return;
        secs = Math.round(secs);
        const raw = Math.round(secs * 10);
        updateAirflowPoint(idx, "x", raw, source);
    };

    const updateAirflowPoint = (
        idx: number,
        field: "x" | "y",
        val: number,
        source: "annotation" | "meta" = "annotation",
    ) => {
        const p = { ...profile };
        const maxRawX = MAX_ROAST_SECONDS * 10;
        const lastCurveX = p?.curve_points?.[p.curve_points.length - 1]?.x ?? 0;
        if (source === "meta") {
            const enforceMinCooldown = Boolean(p._cooldownMinEnforced);
            const minMetaX = enforceMinCooldown
                ? lastCurveX + MIN_COOLDOWN_SECONDS * 10
                : 0;
            const maxMetaX = Math.min(
                maxRawX,
                lastCurveX + MAX_COOLDOWN_SECONDS * 10,
            );
            const raw =
                field === "y"
                    ? enforceMinCooldown
                        ? Math.max(
                              META_AIRFLOW_MIN_RAW,
                              Math.min(Number(val), META_AIRFLOW_MAX_RAW),
                          )
                        : Math.max(0, Math.min(Number(val), MAX_AIRFLOW_RAW))
                    : Math.max(minMetaX, Math.min(Number(val), maxMetaX));
            const mp = Array.isArray(p.meta_points) ? p.meta_points : [];
            if (mp.length === 0) {
                p.meta_points = [{ x: raw, y: 0 }];
            } else {
                p.meta_points = mp.map((pt: any, i: number) =>
                    i === 0 ? { ...pt, [field]: raw } : pt,
                );
            }
        } else {
            p.annotations = (p.annotations || []).map((pt: any, i: number) =>
                i === idx
                    ? {
                          ...pt,
                          [field]:
                              field === "x"
                                  ? i === lastAnnotationIndex
                                      ? lastCurveX
                                      : Math.min(Number(val), maxRawX)
                                  : Math.max(
                                        0,
                                        Math.min(Number(val), MAX_AIRFLOW_RAW),
                                    ),
                      }
                    : pt,
            );
        }
        setProfile(p);
    };

    const updateAirflowPointXY = (
        idx: number,
        rawX: number,
        rawY: number,
        source: "annotation" | "meta" = "annotation",
    ) => {
        const maxRawX = MAX_ROAST_SECONDS * 10;
        setProfile((prev: any) => {
            const p = { ...prev };
            const lastCurveX =
                p?.curve_points?.[p.curve_points.length - 1]?.x ?? 0;
            if (source === "meta") {
                const enforceMinCooldown = Boolean(p._cooldownMinEnforced);
                const minMetaX = enforceMinCooldown
                    ? lastCurveX + MIN_COOLDOWN_SECONDS * 10
                    : 0;
                const xVal = Math.max(minMetaX, Math.min(rawX, maxRawX));
                const yVal = enforceMinCooldown
                    ? Math.max(
                          META_AIRFLOW_MIN_RAW,
                          Math.min(rawY, META_AIRFLOW_MAX_RAW),
                      )
                    : Math.max(0, Math.min(rawY, MAX_AIRFLOW_RAW));
                const mp = Array.isArray(p.meta_points) ? p.meta_points : [];
                if (mp.length === 0) {
                    p.meta_points = [{ x: xVal, y: yVal }];
                } else {
                    p.meta_points = mp.map((pt: any, i: number) =>
                        i === 0 ? { ...pt, x: xVal, y: yVal } : pt,
                    );
                }
                return p;
            }

            p.annotations = (p.annotations || []).map((pt: any, i: number) =>
                i === idx
                    ? {
                          ...pt,
                          x:
                              i === lastAnnotationIndex
                                  ? lastCurveX
                                  : Math.min(rawX, maxRawX),
                          y: Math.max(0, Math.min(rawY, MAX_AIRFLOW_RAW)),
                      }
                    : pt,
            );
            return p;
        });
    };

    const {
        handlePointerDown,
        handlePointerMove,
        handleAirPointerMove,
        handlePointerUp,
    } = useChartDrag({
        chartRef,
        profile,
        displayAirflowPoints,
        lastAnnotationIndex,
        draggingIdx,
        draggingAirIdx,
        snapEnabled,
        snapTimeStepSeconds: SNAP_TIME_STEP_SECONDS,
        maxRoastSeconds: MAX_ROAST_SECONDS,
        maxRawY: MAX_RAW_Y,
        maxAirflowRaw: MAX_AIRFLOW_RAW,
        setDraggingIdx,
        setDragInfo,
        setDraggingAirIdx,
        setAirDragInfo,
        updateCurvePointXY,
        updateAirflowPointXY,
        displayToTempC,
        airflowRawToPercent,
    });

    const addPoint = () => {
        const p = { ...(profile || {}) };
        const cur = p.curve_points || [];
        const enforceMinCooldown = Boolean(p._cooldownMinEnforced);
        if (cur.length >= MAX_TEMP_POINTS) {
            alert(`Max ${MAX_TEMP_POINTS} temperature points allowed`);
            return;
        }

        // Calculate smart position for new point:
        // - Time: 30 seconds after the last point (or at 60s if no points)
        // - Temp: Same as last point (or 200°C if no points)
        let newX, newY;
        if (cur.length > 0) {
            const lastPoint = cur[cur.length - 1];
            const lastX = Number(lastPoint.x || 0);
            const lastY = Number(lastPoint.y || 2000);
            // Add 30 seconds (300 raw units) after last point
            newX = Math.min(lastX + 300, MAX_ROAST_SECONDS * 10);
            // Keep same temperature as last point
            newY = lastY;
        } else {
            // Default: 60 seconds, 200°C
            newX = 600;
            newY = 2000;
        }

        p.curve_points = [...cur, { x: newX, y: newY }];
        // Recalculate meta_points based on updated curve_points
        p.meta_points = clampMetaPoints(
            calculateMetaPoints(p.curve_points),
            MAX_ROAST_SECONDS * 10,
            p.curve_points[p.curve_points.length - 1]?.x ?? 0,
            MIN_COOLDOWN_SECONDS * 10,
            enforceMinCooldown,
            META_AIRFLOW_MIN_RAW,
            META_AIRFLOW_MAX_RAW,
            MAX_COOLDOWN_SECONDS * 10,
        );
        // Auto-align last airflow point to new last curve point time
        p.annotations = alignLastAirflowPoint(p.annotations, p.curve_points);
        setProfile(p);
    };

    const addAirflowPoint = () => {
        const p = { ...(profile || {}) };
        const cur = p.annotations || [];
        if (cur.length === 1) {
            const start = cur[0];
            const lastCurveX =
                p.curve_points?.[p.curve_points.length - 1]?.x ?? 0;
            const endX =
                lastCurveX > Number(start?.x || 0)
                    ? lastCurveX
                    : Math.min(
                          Number(start?.x || 0) + 300,
                          MAX_ROAST_SECONDS * 10,
                      );
            const midX = Math.round(
                (Number(start?.x || 0) + Number(endX || 0)) / 2,
            );
            const yVal = Number(start?.y ?? 0);
            p.annotations = [
                { x: Number(start?.x || 0), y: yVal },
                { x: midX, y: yVal },
                { x: endX, y: yVal },
            ];
        } else if (cur.length >= 2) {
            const last = cur[cur.length - 1];
            const prev = cur[cur.length - 2];
            const midX = Math.round(
                (Number(prev?.x || 0) + Number(last?.x || 0)) / 2 || 0,
            );
            const midY = Number(prev?.y ?? last?.y ?? 0);
            p.annotations = [
                ...cur.slice(0, cur.length - 1),
                { x: midX, y: midY },
                last,
            ];
        } else {
            p.annotations = [...cur, { x: 0, y: 0 }];
        }
        setProfile(p);
    };

    const removePoint = (idx: number) => {
        if (idx === 0) {
            alert("Cannot remove the starting point (fixed at 50°C)");
            return;
        }
        const p = { ...profile };
        const enforceMinCooldown = Boolean(p._cooldownMinEnforced);
        p.curve_points = (p.curve_points || []).filter(
            (_: any, i: number) => i !== idx,
        );
        // Recalculate meta_points based on updated curve_points
        p.meta_points = clampMetaPoints(
            calculateMetaPoints(p.curve_points),
            MAX_ROAST_SECONDS * 10,
            p.curve_points[p.curve_points.length - 1]?.x ?? 0,
            MIN_COOLDOWN_SECONDS * 10,
            enforceMinCooldown,
            META_AIRFLOW_MIN_RAW,
            META_AIRFLOW_MAX_RAW,
            MAX_COOLDOWN_SECONDS * 10,
        );
        // Auto-align last airflow point to new last curve point time
        p.annotations = alignLastAirflowPoint(p.annotations, p.curve_points);
        setProfile(p);
    };
    const removeAirflowPoint = (idx: number) => {
        const p = { ...profile };
        p.annotations = (p.annotations || []).filter(
            (_: any, i: number) => i !== idx,
        );
        setProfile(p);
    };

    const downloadEncoded = () => {
        if (!messageType) {
            alert("Schema not loaded yet — try again in a moment.");
            return;
        }
        const res = getEncodedToken();
        if (!res?.token) return;
        const base = shareBase || "https://share.ikawa.support/profile_home/?";
        const url = `${base}${res.token}`;
        setOpenInAppUrl(url);
        setOpenInAppSource(res.source);
        setOpenInAppModalOpen(true);
    };

    const convertProToHome = () => {
        if (!profile) return;
        const p = { ...profile };
        // force start at 0s, 50°C and add early point at 10s with Pro start temp
        const curve = normalizePoints(p.curve_points || []);
        if (curve.length === 0) return;
        const proStart = curve[0] || { x: 0, y: 500 };
        const firstAfterStart = curve[1];
        let earlyY = Number(proStart.y || 500);
        if (
            firstAfterStart &&
            Number(firstAfterStart.y) < Number(proStart.y)
        ) {
            earlyY = Number(firstAfterStart.y);
        }
        let earlyPoint = { x: 100, y: earlyY };
        let restCurve = curve.slice(1);
        if (firstAfterStart && Number(firstAfterStart.x) <= 300) {
            earlyPoint = { x: Number(firstAfterStart.x), y: earlyY };
            restCurve = curve.slice(2);
        }
        const forcedCurve = [{ x: 0, y: 500 }, earlyPoint, ...restCurve];
        const downCurve = downsampleCurvePoints(forcedCurve, MAX_TEMP_POINTS);

        const ann = normalizePoints(p.annotations || []);
        const downAir = downsampleAirflow(ann, MAX_AIRFLOW_POINTS);
        const alignedAir = alignLastAirflowPoint(downAir, downCurve);

        const meta = clampMetaPoints(
            normalizePoints(p.meta_points || []),
            MAX_ROAST_SECONDS * 10,
            downCurve[downCurve.length - 1]?.x ?? 0,
            MIN_COOLDOWN_SECONDS * 10,
            true,
            META_AIRFLOW_MIN_RAW,
            META_AIRFLOW_MAX_RAW,
            MAX_COOLDOWN_SECONDS * 10,
        );

        const next = {
            ...p,
            profile_name: p.profile_name?.includes(" - Converted")
                ? p.profile_name
                : `${p.profile_name || "Untitled"} - Converted`,
            curve_points: downCurve,
            annotations: alignedAir,
            meta_points: meta,
            _cooldownMinEnforced: true,
        };
        setProfile(next);
        setShareBase("https://share.ikawa.support/profile_home/?");
        setLastParsedWasPro(false);
        setIsDownsampledForHome(true);
        setProConvertModalOpen(false);
    };

    const validateProfile = ({
        enforceHomeAirflowPointLimit,
    }: {
        enforceHomeAirflowPointLimit: boolean;
    }): string[] => {
        const errs: string[] = [];
        const cp = profile?.curve_points || [];
        const ap = profile?.annotations || [];
        if (cp.length > MAX_TEMP_POINTS)
            errs.push(`Too many temperature points (max ${MAX_TEMP_POINTS})`);
        if (enforceHomeAirflowPointLimit && ap.length > MAX_AIRFLOW_POINTS)
            errs.push(`Too many airflow points (max ${MAX_AIRFLOW_POINTS})`);
        const maxRawX = MAX_ROAST_SECONDS * 10;
        cp.forEach((pt: any, i: number) => {
            if (Number(pt.x) < 0 || Number(pt.x) > maxRawX)
                errs.push(
                    `Temp point ${i} time out of range (0 - ${MAX_ROAST_SECONDS}s)`,
                );
            if (Number(pt.y) < 0 || Number(pt.y) > MAX_RAW_Y)
                errs.push(
                    `Temp point ${i} temperature out of range (0 - ${MAX_TEMP_CELSIUS}°C)`,
                );
        });
        ap.forEach((pt: any, i: number) => {
            if (Number(pt.x) < 0 || Number(pt.x) > maxRawX)
                errs.push(
                    `Airflow point ${i} time out of range (0 - ${MAX_ROAST_SECONDS}s)`,
                );
            if (Number(pt.y) < 0 || Number(pt.y) > MAX_AIRFLOW_RAW)
                errs.push(
                    `Airflow point ${i} value out of range (0 - ${MAX_AIRFLOW_RAW})`,
                );
        });
        const mp = profile?.meta_points || [];
        const enforceMinCooldown = Boolean(profile?._cooldownMinEnforced);
        if (mp[0]?.x !== undefined) {
            if (Number(mp[0].x) < 0 || Number(mp[0].x) > maxRawX)
                errs.push(
                    `Cooldown airflow time out of range (0 - ${MAX_ROAST_SECONDS}s)`,
                );
            if (enforceMinCooldown) {
                const minMetaX =
                    (cp[cp.length - 1]?.x ?? 0) + MIN_COOLDOWN_SECONDS * 10;
                if (Number(mp[0].x) < minMetaX)
                    errs.push(
                        `Cooldown airflow must be at least ${MIN_COOLDOWN_SECONDS}s after final temp point`,
                    );
                if (
                    Number(mp[0].y) < META_AIRFLOW_MIN_RAW ||
                    Number(mp[0].y) > META_AIRFLOW_MAX_RAW
                )
                    errs.push(
                        `Cooldown airflow must be between ${META_AIRFLOW_MIN_RAW} and ${META_AIRFLOW_MAX_RAW}`,
                    );
            }
            const maxMetaX =
                (cp[cp.length - 1]?.x ?? 0) + MAX_COOLDOWN_SECONDS * 10;
            if (Number(mp[0].x) > maxMetaX)
                errs.push(
                    `Cooldown airflow must be within ${MAX_COOLDOWN_SECONDS}s of final temp point`,
                );
        }
        return errs;
    };

    const directValidationErrors = profile
        ? validateProfile({ enforceHomeAirflowPointLimit: false })
        : [];
    const homeValidationErrors = profile
        ? validateProfile({ enforceHomeAirflowPointLimit: true })
        : [];
    const homeOnlyValidationErrors = homeValidationErrors.filter(
        (error) => !directValidationErrors.includes(error),
    );
    const validationErrors = directValidationErrors;
    const isValid = validationErrors.length === 0;
    const canDirectBleSend = Boolean(profile) && isValid;
    const canOpenInHome =
        Boolean(profile) &&
        homeValidationErrors.length === 0 &&
        (!lastParsedWasPro || isDownsampledForHome);
    const openInAppDisabled = !profile || (!canDirectBleSend && !canOpenInHome);
    const homeExportReason =
        lastParsedWasPro && !isDownsampledForHome
            ? "This profile can be sent directly to the roaster, but IKAWA Home export still requires Pro → Home conversion because the share-link format expects Home limits and a 50C start."
            : homeOnlyValidationErrors.length > 0
              ? `This profile can still be sent directly to the roaster, but IKAWA Home export is blocked: ${homeOnlyValidationErrors[0]}`
            : !isValid
              ? "Fix the profile validation errors before exporting or sending."
              : "";
    const overlayProfile = bleLoadedProfile;
    const overlayProfileSourceLabel = bleLoadedProfile
        ? `Roaster${bleLoadedProfile.profile_name ? `: ${bleLoadedProfile.profile_name}` : ""}`
        : "None";
    const bleLoadedProfileOrigin =
        bleLoadedProfile?.metadata?.origin ||
        bleLoadedProfile?.metadata?.farm ||
        "";
    const canUseLoadedProfileInEditor = Boolean(bleLoadedProfile);
    const handleUseWireFallback = () => {
        const g = wireFallbackGuess?.guessed || {};
        const p = {
            ...(g || {}),
        };
        p.profile_name = g.profile_name || g.profile || "";
        setProfile(p);
        setBase64In(wireFallbackGuess?.normalized || base64In);
        setDecodeError(null);
        setWireFallbackAvailable(false);
        setWireFallbackGuess(null);
    };
    const handleClearParseDialog = () => {
        setBase64In("");
        setDecodeError(null);
        setWireFallbackAvailable(false);
        setWireFallbackGuess(null);
        setProfile(null);
        lastParsedRef.current = null;
        lastParsedProfileRef.current = null;
        deviceTokenRegeneratedRef.current = false;
        setProfileDirty(false);
        setLastParsedWasPro(false);
        setIsDownsampledForHome(true);
        setProConvertModalOpen(false);
    };
    const handleParseAndClose = () => {
        parseBase64();
        setParseOpen(false);
    };
    const handleCopyOpenInAppUrl = () => {
        if (openInAppUrl) {
            navigator.clipboard.writeText(openInAppUrl);
        }
    };
    const handleOpenInAppUrl = () => {
        if (openInAppUrl) {
            window.open(openInAppUrl, "_blank");
        }
    };
    const handleBleConnect = async () => {
        const client = ikawaClientRef.current;
        if (!client) return;
        await queueBleCommand({
            task: async () => {
            const device = await client.requestDevice();
            const transportState = await client.connect(device);
            setBleConnected(true);
            setBleDeviceName(transportState.deviceName || "IKAWA");
            setBleMtu(transportState.mtu);
            try {
                const response = await client.getProfile();
                const deviceProfile = response.respProfileGet as
                    | { profile?: Record<string, unknown> }
                    | undefined;
                if (deviceProfile?.profile) {
                    const mapped = fromAppProfile(
                        mapDeviceProfileToAppProfile(
                            deviceProfile.profile as DeviceRoastProfileLike,
                        ),
                    );
                    setBleLoadedProfile(mapped);
                    setBleLastResponse(
                        JSON.stringify(
                            {
                                connected: true,
                                loadedProfile: mapped.profile_name,
                            },
                            null,
                            2,
                        ),
                    );
                } else {
                    setBleLastResponse("Connected to roaster.");
                }
            } catch {
                setBleLastResponse("Connected to roaster.");
            }
            },
        });
    };
    const handleBleDisconnect = async () => {
        const client = ikawaClientRef.current;
        if (!client) return;
        stopTelemetryInterval();
        await queueBleCommand({
            task: async () => {
            await client.disconnect();
            setBleConnected(false);
            setBleMtu(null);
            setBleLastResponse("Disconnected.");
            },
        });
    };
    const handleBleGetMachineInfo = async () => {
        const client = ikawaClientRef.current;
        if (!client) return;
        await queueBleCommand({
            task: async () => {
            const bootloader = await client.getBootloaderVersion();
            const machineType = await client.getMachineType();
            const machineId = await client.getMachineId();
            const support = await client.getSupportInfo();
            const supportInfo = support.respMachPropGetSupportInfo as
                | { profileSchema?: number | string }
                | undefined;
            const reportedSchema = Number(supportInfo?.profileSchema);
            if (Number.isFinite(reportedSchema) && reportedSchema > 0) {
                setBleProfileSchema(reportedSchema);
            }
            setBleLastResponse(
                JSON.stringify(
                    {
                        bootloader,
                        machineType,
                        machineId,
                        support,
                    },
                    null,
                    2,
                ),
            );
            },
        });
    };
    const handleBleGetCurrentProfile = async () => {
        const client = ikawaClientRef.current;
        if (!client) return;
        await queueBleCommand({
            task: async () => {
            const response = await client.getProfile();
            const deviceProfile = response.respProfileGet as
                | { profile?: Record<string, unknown> }
                | undefined;
            if (!deviceProfile?.profile) {
                throw new Error("Roaster returned no profile payload");
            }
            const mapped = fromAppProfile(
                mapDeviceProfileToAppProfile(
                    deviceProfile.profile as DeviceRoastProfileLike,
                ),
            );
            setBleLoadedProfile(mapped);
            setBleLastResponse(
                JSON.stringify(
                    {
                        currentProfile: mapped,
                        response,
                    },
                    null,
                    2,
                ),
            );
            },
        });
    };
    const handleUseLoadedProfileInEditor = () => {
        if (!bleLoadedProfile) return;
        setProfile({
            ...bleLoadedProfile,
            curve_points: [...(bleLoadedProfile.curve_points || [])],
            annotations: [...(bleLoadedProfile.annotations || [])],
            meta_points: [...(bleLoadedProfile.meta_points || [])],
            metadata: { ...(bleLoadedProfile.metadata || {}) },
        } as IkawaProfile);
        setProfileDirty(false);
        setLastParsedWasPro(isProLikeProfile(bleLoadedProfile as IkawaProfile));
        setDecodeError(null);
        setWireFallbackAvailable(false);
        setWireFallbackGuess(null);
        setActiveTab("editor");
    };
    const sendProfileOverBle = async (targetProfile: IkawaProfile) => {
        const client = ikawaClientRef.current;
        if (!client) return;
        await queueBleCommand({
            pauseTelemetry: true,
            task: async () => {
                const support = await client.getSupportInfo();
                const supportInfo = support.respMachPropGetSupportInfo as
                    | { profileSchema?: number | string }
                    | undefined;
                const reportedSchema = Number(supportInfo?.profileSchema);
                const activeSchema =
                    Number.isFinite(reportedSchema) && reportedSchema > 0
                        ? reportedSchema
                        : bleProfileSchema;
                if (activeSchema !== bleProfileSchema) {
                    setBleProfileSchema(activeSchema);
                }
                const mapped = mapProfileToDeviceProfile(
                    toAppProfile(targetProfile),
                    { schema: activeSchema },
                );
                const response = await client.setProfile(mapped);
                // P0 Safety: immediately read back profile from roaster to verify upload integrity
                let verifyOk = true;
                let verifyMsg = `Verified "${targetProfile.profile_name}" (${mapped.tempPoints?.length ?? 0} temp pts, ${mapped.fanPoints?.length ?? 0} fan pts).`;
                try {
                    const rb = await client.getProfile();
                    const rbProf = (rb.respProfileGet as { profile?: DeviceRoastProfileLike } | undefined)?.profile;
                    const sentT = mapped.tempPoints?.length ?? 0;
                    const gotT = rbProf?.tempPoints?.length ?? 0;
                    const sentF = mapped.fanPoints?.length ?? 0;
                    const gotF = rbProf?.fanPoints?.length ?? 0;
                    if (!rbProf || gotT !== sentT || gotF !== sentF) {
                        verifyOk = false;
                        verifyMsg = `Read-back mismatch! Sent ${sentT}T/${sentF}F pts, roaster reported ${gotT}T/${gotF}F pts.`;
                    }
                } catch (err) {
                    verifyOk = false;
                    verifyMsg = `Upload sent, but read-back verification failed: ${err instanceof Error ? err.message : String(err)}`;
                }
                setProfileVerifyStatus({
                    ok: verifyOk,
                    message: verifyMsg,
                    checkedAt: new Date().toISOString(),
                });
                setBleLoadedProfile({
                    ...targetProfile,
                    curve_points: [...(targetProfile.curve_points || [])],
                    annotations: [...(targetProfile.annotations || [])],
                    meta_points: [...(targetProfile.meta_points || [])],
                    metadata: { ...((targetProfile.metadata || {}) as Record<string, unknown>) },
                } as IkawaProfile);
                setBleLastResponse(
                    JSON.stringify(
                        {
                            sentProfile: mapped,
                            response,
                        },
                        null,
                        2,
                    ),
                );
            },
        });
    };
    const handleBleSendProfile = async () => {
        if (!profile) return;
        await sendProfileOverBle(profile as IkawaProfile);
    };
    const handleBleGetStatus = async () => {
        const client = ikawaClientRef.current;
        if (!client) return;
        await queueBleCommand({
            task: async () => {
            const status = await client.getStatus();
            const errorStatus = await client.getErrorStatus();
            setBleLastResponse(
                JSON.stringify(
                    {
                        status,
                        errorStatus,
                    },
                    null,
                    2,
                ),
            );
            },
        });
    };
    const handleBleTelemetryTick = async () => {
        const client = ikawaClientRef.current;
        if (!client || !client.isConnected()) return;
        if (bleTelemetryBusyRef.current) return;
        if (bleCommandActiveRef.current || bleQueuedCommandCountRef.current > 0)
            return;

        bleTelemetryBusyRef.current = true;
        setBleTelemetryBusy(true);
        setBleTelemetryError(null);
        await queueBleCommand({
            setBusy: false,
            clearError: false,
            task: async () => {
                try {
                    const status = await client.getStatus({ timeoutMs: 1500 });
                    const sample = normalizeTelemetrySample(
                        status.respMachStatusGetAll as
                            | Record<string, number | string>
                            | undefined,
                    );
                    if (!sample) {
                        throw new Error("Roaster returned no status payload");
                    }
                    setBleTelemetrySample(sample);
                    setLastTelemetryAtMs(Date.now());
                    setBleTelemetryHistory((prev) => [...prev.slice(-119), sample]);

                    const raw = (status.respMachStatusGetAll || {}) as Record<
                        string,
                        number | string | undefined
                    >;
                    const toNumOrNull = (v: unknown): number | null => {
                        const n = Number(v);
                        return v !== undefined && v !== null && Number.isFinite(n)
                            ? n
                            : null;
                    };
                    const rawTempAbove = toNumOrNull(
                        raw.tempAbove ?? raw.temp_above,
                    );
                    const rawRorAbove = toNumOrNull(
                        raw.rorAbove ?? raw.ror_above,
                    );
                    const diagSample: TelemetryLogSample = {
                        roastTimeSeconds: sample.roastTimeSeconds,
                        tempC: sample.beanTempC,
                        tempAboveC:
                            rawTempAbove !== null ? rawTempAbove / 10 : null,
                        rorAbove:
                            rawRorAbove !== null ? rawRorAbove / 10 : null,
                        setpointC: sample.setpointC,
                        heaterPct: toNumOrNull(raw.heater),
                        fanRaw: sample.fanRaw,
                        fanRpmMeasured: toNumOrNull(
                            raw.fanRpmMeasured ?? raw.fan_rpm_measured,
                        ),
                        fanRpmSetpoint: toNumOrNull(
                            raw.fanRpmSetpoint ?? raw.fan_rpm_setpoint,
                        ),
                        p: toNumOrNull(raw.p),
                        i: toNumOrNull(raw.i),
                        d: toNumOrNull(raw.d),
                        j: toNumOrNull(raw.j),
                        boardTempC:
                            toNumOrNull(raw.boardTemp ?? raw.board_temp) !== null
                                ? (toNumOrNull(raw.boardTemp ?? raw.board_temp) as number) /
                                  10
                                : null,
                        state: Number(raw.state ?? 0),
                    };
                    setDiagnosticSamples((prev) => [
                        ...prev.slice(-3599),
                        diagSample,
                    ]);
                } catch (error) {
                    setBleTelemetryError(
                        error instanceof Error ? error.message : String(error),
                    );
                } finally {
                    bleTelemetryBusyRef.current = false;
                    setBleTelemetryBusy(false);
                }
            },
        });
    };
    const handleBleStartTelemetry = async () => {
        if (bleTelemetryIntervalRef.current !== null) {
            return;
        }
        await handleBleTelemetryTick();
        startTelemetryInterval();
    };
    const handleBleStopTelemetry = () => {
        stopTelemetryInterval();
    };

    return (
        <>
            <AppHeader
                menuAnchorEl={menuAnchorEl}
                menuOpen={menuOpen}
                onOpenMenu={setMenuAnchorEl}
                onCloseMenu={() => setMenuAnchorEl(null)}
                onNewRecipe={newProfile}
                onParseLink={() => setParseOpen(true)}
                parseEnabled={Boolean(messageType)}
                themeMode={themeMode}
                onToggleTheme={onToggleTheme}
            />
        <Container maxWidth="lg" sx={{ mt: 3, pb: 12 }}>
            <Tabs
                value={activeTab}
                onChange={(
                    _,
                    value: "library" | "builder" | "editor" | "roaster",
                ) => setActiveTab(value)}
                sx={{ mb: 2 }}
            >
                <Tab label="RoR / Burner Lab" value="builder" />
                <Tab label={`Library (${libraryProfiles.length})`} value="library" />
                <Tab label="Point Editor" value="editor" />
                <Tab
                    value="roaster"
                    label={
                        <Badge
                            color="success"
                            variant="dot"
                            invisible={!bleConnected && !bleTelemetryRunning}
                        >
                            <span>Roaster</span>
                        </Badge>
                    }
                />
            </Tabs>

            {activeTab === "builder" && (
                <PrecisionBuilderPanel
                    tempUnit={tempUnit}
                    setTempUnit={setTempUnit}
                    bleConnected={bleConnected}
                    bleBusy={bleBusy}
                    initialSpec={builderInitialSpec}
                    onLoadIntoEditor={(built) => {
                        setProfile(built);
                        setProfileDirty(true);
                        setActiveTab("editor");
                    }}
                    onSaveToLibrary={(built, spec) => {
                        const now = new Date().toISOString();
                        const entry: LibraryProfile = {
                            id: `prof_${Date.now()}`,
                            name: built.profile_name,
                            folder:
                                spec.kind === "ror"
                                    ? "RoR Profiles"
                                    : "Stepped Burner",
                            tags: [
                                spec.kind === "ror" ? "ror" : "burner",
                                spec.dropTrigger.mode !== "none"
                                    ? `drop-${spec.dropTrigger.mode}`
                                    : "full-runway",
                            ],
                            beanOrigin: "",
                            beanProcess: "",
                            batchGrams: 50,
                            notes: "",
                            createdAt: now,
                            updatedAt: now,
                            profile: built,
                            builderSpec: spec,
                        };
                        setLibraryProfiles((prev) => [entry, ...prev]);
                    }}
                    onSendToRoaster={(built) => {
                        setProfile(built);
                        void sendProfileOverBle(built);
                        setActiveTab("roaster");
                    }}
                />
            )}

            {activeTab === "library" && (
                <LibraryPanel
                    profiles={libraryProfiles}
                    roastLogs={roastLogs}
                    currentProfile={profile as IkawaProfile | null}
                    tempUnit={tempUnit}
                    dateFormat={dateFormat}
                    onChangeDateFormat={setDateFormat}
                    warmupProfileId={warmupProfileId}
                    cooldownProfileId={cooldownProfileId}
                    onSetWarmupProfileId={setWarmupProfileId}
                    onSetCooldownProfileId={setCooldownProfileId}
                    onSaveCurrentProfile={(meta) => {
                        if (!profile) return;
                        const now = new Date().toISOString();
                        const entry: LibraryProfile = {
                            id: `prof_${Date.now()}`,
                            name: meta.name,
                            folder: meta.folder,
                            tags: meta.tags,
                            beanOrigin: meta.beanOrigin,
                            beanProcess: meta.beanProcess,
                            batchGrams: meta.batchGrams,
                            notes: meta.notes,
                            createdAt: now,
                            updatedAt: now,
                            profile: {
                                ...(profile as IkawaProfile),
                                profile_name: meta.name,
                            },
                        };
                        setLibraryProfiles((prev) => [entry, ...prev]);
                    }}
                    onLoadProfileInEditor={(item) => {
                        setActiveLibraryProfileId(item.id);
                        setProfile({
                            ...item.profile,
                            curve_points: [...(item.profile.curve_points || [])],
                            annotations: [...(item.profile.annotations || [])],
                            meta_points: [...(item.profile.meta_points || [])],
                            metadata: { ...(item.profile.metadata || {}) },
                        });
                        setProfileDirty(false);
                        setActiveTab("editor");
                    }}
                    onLoadBuilderSpec={(spec) => {
                        setBuilderInitialSpec(spec);
                        setActiveTab("builder");
                    }}
                    onDuplicateProfile={(id) => {
                        const target = libraryProfiles.find((p) => p.id === id);
                        if (!target) return;
                        const now = new Date().toISOString();
                        setLibraryProfiles((prev) => [
                            {
                                ...target,
                                id: `prof_${Date.now()}`,
                                name: `${target.name} (Copy)`,
                                createdAt: now,
                                updatedAt: now,
                            },
                            ...prev,
                        ]);
                    }}
                    onDeleteProfile={(id) =>
                        setLibraryProfiles((prev) =>
                            prev.filter((p) => p.id !== id),
                        )
                    }
                    onUpdateLog={(id, patch) =>
                        setRoastLogs((prev) =>
                            prev.map((l) =>
                                l.id === id ? { ...l, ...patch } : l,
                            ),
                        )
                    }
                    onDeleteLog={(id) =>
                        setRoastLogs((prev) => prev.filter((l) => l.id !== id))
                    }
                    onLoadStarterLibrary={() => {
                        setLibraryProfiles((prev) => {
                            const existingIds = new Set(prev.map((p) => p.id));
                            return [
                                ...prev,
                                ...STARTER_LIBRARY_PROFILES.filter(
                                    (p) => !existingIds.has(p.id),
                                ),
                            ];
                        });
                    }}
                    onImportLibrary={({ profiles: impP, logs: impL }) => {
                        setLibraryProfiles((prev) => {
                            const existingIds = new Set(prev.map((p) => p.id));
                            return [
                                ...impP.filter((p) => !existingIds.has(p.id)),
                                ...prev,
                            ];
                        });
                        setRoastLogs((prev) => {
                            const existingIds = new Set(prev.map((l) => l.id));
                            return [
                                ...impL.filter((l) => !existingIds.has(l.id)),
                                ...prev,
                            ];
                        });
                    }}
                />
            )}

            {activeTab === "roaster" && (
                <>
                    <BlePanel
                        enabled={BLE_DIRECT_SEND_ENABLED}
                        supported={bleSupported}
                        connected={bleConnected}
                        busy={bleBusy}
                        deviceName={bleDeviceName}
                        mtu={bleMtu}
                        error={bleError}
                        lastResponse={bleLastResponse}
                        onConnect={handleBleConnect}
                        onDisconnect={handleBleDisconnect}
                        onGetStatus={handleBleGetStatus}
                        onGetMachineInfo={handleBleGetMachineInfo}
                        onGetCurrentProfile={handleBleGetCurrentProfile}
                        telemetryRunning={bleTelemetryRunning}
                        telemetryBusy={bleTelemetryBusy}
                        telemetryError={bleTelemetryError}
                        telemetrySample={bleTelemetrySample}
                        telemetryHistory={bleTelemetryHistory}
                        telemetryHistoryCount={bleTelemetryHistory.length}
                        profileCurvePoints={
                            (overlayProfile?.curve_points || []) as Point[]
                        }
                        profileFanPoints={
                            (overlayProfile?.annotations || []) as Point[]
                        }
                        profileName={overlayProfile?.profile_name || ""}
                        profileSourceLabel={overlayProfileSourceLabel}
                        loadedProfileName={bleLoadedProfile?.profile_name || ""}
                        loadedProfileOrigin={bleLoadedProfileOrigin}
                        loadedProfileTempPointCount={
                            bleLoadedProfile?.curve_points?.length || 0
                        }
                        loadedProfileFanPointCount={
                            bleLoadedProfile?.annotations?.length || 0
                        }
                        onStartTelemetry={handleBleStartTelemetry}
                        onStopTelemetry={handleBleStopTelemetry}
                        onUseLoadedProfile={handleUseLoadedProfileInEditor}
                        useLoadedProfileDisabled={!canUseLoadedProfileInEditor}
                    />
                    <SmoothnessDiagnosticsCard
                        samples={diagnosticSamples}
                        tempUnit={tempUnit}
                        bleConnected={bleConnected}
                        bleBusy={bleBusy}
                        telemetryRunning={bleTelemetryRunning}
                        lastTelemetryAtMs={lastTelemetryAtMs}
                        profileVerifyStatus={profileVerifyStatus}
                        warmupProfileName={
                            libraryProfiles.find((p) => p.id === warmupProfileId)
                                ?.name ?? null
                        }
                        cooldownProfileName={
                            libraryProfiles.find((p) => p.id === cooldownProfileId)
                                ?.name ?? null
                        }
                        onSendWarmupProfile={() => {
                            const wp = libraryProfiles.find(
                                (p) => p.id === warmupProfileId,
                            );
                            if (wp) {
                                setProfile(wp.profile);
                                void sendProfileOverBle(wp.profile);
                            }
                        }}
                        onSendCooldownProfile={() => {
                            const cp = libraryProfiles.find(
                                (p) => p.id === cooldownProfileId,
                            );
                            if (cp) {
                                setProfile(cp.profile);
                                void sendProfileOverBle(cp.profile);
                            }
                        }}
                        hasActiveProfile={Boolean(bleLoadedProfile || profile)}
                        activeProfileEndSeconds={(() => {
                            const pts = (overlayProfile?.curve_points ||
                                []) as Point[];
                            return pts.length > 0
                                ? pts[pts.length - 1].x / 10
                                : null;
                        })()}
                        savedLogs={roastLogs}
                        firstCrackSeconds={firstCrackSeconds}
                        onMarkFirstCrack={() => {
                            const last =
                                diagnosticSamples[diagnosticSamples.length - 1];
                            if (last) setFirstCrackSeconds(last.roastTimeSeconds);
                        }}
                        onApplyTargetDropTime={(dropSeconds) => {
                            const base = (bleLoadedProfile ||
                                profile) as IkawaProfile | null;
                            if (!base || !base.curve_points?.length) return;
                            const dropX = Math.round(
                                Math.min(MAX_ROAST_SECONDS, Math.max(10, dropSeconds)) *
                                    10,
                            );
                            const pts = [...base.curve_points].sort(
                                (a, b) => a.x - b.x,
                            );
                            // Interpolate or extrapolate temp at dropX
                            let dropY = pts[pts.length - 1].y;
                            if (dropX <= pts[pts.length - 1].x) {
                                for (let i = 1; i < pts.length; i++) {
                                    if (pts[i].x >= dropX) {
                                        const a = pts[i - 1];
                                        const b = pts[i];
                                        const frac =
                                            b.x > a.x
                                                ? (dropX - a.x) / (b.x - a.x)
                                                : 1;
                                        dropY = Math.round(
                                            a.y + frac * (b.y - a.y),
                                        );
                                        break;
                                    }
                                }
                            } else if (pts.length >= 2) {
                                const a = pts[pts.length - 2];
                                const b = pts[pts.length - 1];
                                const slope =
                                    b.x > a.x ? (b.y - a.y) / (b.x - a.x) : 0;
                                dropY = Math.min(
                                    MAX_RAW_Y,
                                    Math.round(b.y + slope * (dropX - b.x)),
                                );
                            }
                            const nextCurve = [
                                ...pts.filter((p) => p.x < dropX),
                                { x: dropX, y: dropY },
                            ];
                            const fanPts = [...(base.annotations || [])].sort(
                                (a, b) => a.x - b.x,
                            );
                            const lastFanY =
                                fanPts.length > 0
                                    ? fanPts[fanPts.length - 1].y
                                    : 200;
                            const nextFan = [
                                ...fanPts.filter((p) => p.x < dropX),
                                { x: dropX, y: lastFanY },
                            ];
                            const cdDur =
                                base.meta_points?.[0] && pts.length > 0
                                    ? Math.max(
                                          MIN_COOLDOWN_SECONDS * 10,
                                          base.meta_points[0].x -
                                              pts[pts.length - 1].x,
                                      )
                                    : 900;
                            const updated: IkawaProfile = {
                                ...base,
                                curve_points: nextCurve,
                                annotations: nextFan,
                                meta_points: [
                                    {
                                        x: dropX + cdDur,
                                        y: base.meta_points?.[0]?.y ?? 205,
                                    },
                                ],
                            };
                            setProfile(updated);
                            void sendProfileOverBle(updated);
                        }}
                        onExtendRoast={(addSeconds) => {
                            const base = (bleLoadedProfile ||
                                profile) as IkawaProfile | null;
                            if (!base || !base.curve_points?.length) return;
                            const pts = [...base.curve_points].sort(
                                (a, b) => a.x - b.x,
                            );
                            const last = pts[pts.length - 1];
                            const newEndX = Math.min(
                                MAX_ROAST_SECONDS * 10,
                                last.x + addSeconds * 10,
                            );
                            let newEndY = last.y;
                            if (pts.length >= 2) {
                                const prev = pts[pts.length - 2];
                                const slope =
                                    last.x > prev.x
                                        ? (last.y - prev.y) / (last.x - prev.x)
                                        : 0;
                                newEndY = Math.min(
                                    MAX_RAW_Y,
                                    Math.max(
                                        300,
                                        Math.round(
                                            last.y + slope * (newEndX - last.x),
                                        ),
                                    ),
                                );
                            }
                            const nextCurve = [
                                ...pts.slice(0, -1),
                                { x: newEndX, y: newEndY },
                            ];
                            const fanPts = [...(base.annotations || [])].sort(
                                (a, b) => a.x - b.x,
                            );
                            const nextFan =
                                fanPts.length > 0
                                    ? [
                                          ...fanPts.slice(0, -1),
                                          {
                                              x: newEndX,
                                              y: fanPts[fanPts.length - 1].y,
                                          },
                                      ]
                                    : [{ x: 0, y: 200 }, { x: newEndX, y: 200 }];
                            const cdDur =
                                base.meta_points?.[0]
                                    ? Math.max(
                                          MIN_COOLDOWN_SECONDS * 10,
                                          base.meta_points[0].x - last.x,
                                      )
                                    : 900;
                            const updated: IkawaProfile = {
                                ...base,
                                curve_points: nextCurve,
                                annotations: nextFan,
                                meta_points: [
                                    {
                                        x: newEndX + cdDur,
                                        y: base.meta_points?.[0]?.y ?? 205,
                                    },
                                ],
                            };
                            setProfile(updated);
                            void sendProfileOverBle(updated);
                        }}
                        onDropNow={() => {
                            const lastSample =
                                diagnosticSamples[diagnosticSamples.length - 1];
                            const base = (bleLoadedProfile ||
                                profile) as IkawaProfile | null;
                            if (!base || !lastSample) return;
                            const dropX = Math.max(
                                20,
                                Math.round((lastSample.roastTimeSeconds + 2) * 10),
                            );
                            const pts = [...(base.curve_points || [])].sort(
                                (a, b) => a.x - b.x,
                            );
                            const nextCurve = [
                                ...pts.filter((p) => p.x < dropX),
                                {
                                    x: dropX,
                                    y: Math.round(lastSample.tempC * 10),
                                },
                            ];
                            const fanPts = [...(base.annotations || [])].sort(
                                (a, b) => a.x - b.x,
                            );
                            const nextFan = [
                                ...fanPts.filter((p) => p.x < dropX),
                                {
                                    x: dropX,
                                    y:
                                        fanPts.length > 0
                                            ? fanPts[fanPts.length - 1].y
                                            : 200,
                                },
                            ];
                            const updated: IkawaProfile = {
                                ...base,
                                curve_points: nextCurve,
                                annotations: nextFan,
                                meta_points: [
                                    {
                                        x: dropX + 900,
                                        y: base.meta_points?.[0]?.y ?? 205,
                                    },
                                ],
                            };
                            setProfile(updated);
                            void sendProfileOverBle(updated);
                        }}
                        onSaveRoastLog={() => {
                            if (diagnosticSamples.length < 2) return;
                            const log: SavedRoastLog = {
                                id: `log_${Date.now()}`,
                                profileName:
                                    overlayProfile?.profile_name ||
                                    bleLoadedProfile?.profile_name ||
                                    "Live Roast",
                                roastedAt: new Date().toISOString(),
                                beanOrigin: "",
                                batchGrams: 50,
                                notes: "",
                                firstCrackSeconds,
                                dropSeconds:
                                    diagnosticSamples[diagnosticSamples.length - 1]
                                        ?.roastTimeSeconds ?? null,
                                samples: diagnosticSamples,
                                metrics: computeSmoothnessMetrics(diagnosticSamples),
                                recipeCurvePoints: (overlayProfile?.curve_points ||
                                    []) as Point[],
                            };
                            setRoastLogs((prev) => [log, ...prev]);
                            setActiveTab("library");
                        }}
                        onClearSamples={() => {
                            setDiagnosticSamples([]);
                            setFirstCrackSeconds(null);
                        }}
                    />
                    <PidInspectorCard
                        bleConnected={bleConnected}
                        bleBusy={bleBusy}
                        deviceName={bleDeviceName}
                        onReadAllSettings={async () => {
                            const client = ikawaClientRef.current;
                            if (!client || !client.isConnected()) return [];
                            const results: ReadSettingEntry[] = [];
                            await queueBleCommand({
                                pauseTelemetry: true,
                                task: async () => {
                                    for (const item of INSPECTABLE_SETTINGS) {
                                        try {
                                            const resp = await client.getSetting(
                                                item.id,
                                                { timeoutMs: 2500 },
                                            );
                                            const sg = resp.respSettingGet as
                                                | Record<string, unknown>
                                                | undefined;
                                            const raw =
                                                sg?.valU32 ??
                                                sg?.val_u32 ??
                                                sg?.valU32Float ??
                                                sg?.val_u32_float ??
                                                sg?.value ??
                                                sg?.field ??
                                                null;
                                            results.push({
                                                id: item.id,
                                                name: item.name,
                                                desc: item.desc,
                                                rawValue:
                                                    raw !== null &&
                                                    Number.isFinite(Number(raw))
                                                        ? Number(raw)
                                                        : null,
                                            });
                                        } catch {
                                            results.push({
                                                id: item.id,
                                                name: item.name,
                                                desc: item.desc,
                                                rawValue: null,
                                            });
                                        }
                                    }
                                },
                            });
                            return results;
                        }}
                    />
                </>
            )}

            {activeTab === "editor" && !profile && <WelcomePanel />}

            {activeTab === "editor" && profile && (
                    <ProfileEditor
                        profile={profile}
                        lastParsedWasPro={lastParsedWasPro}
                        isDownsampledForHome={isDownsampledForHome}
                        setProfile={setProfile}
                        chartRef={chartRef}
                        chartData={chartData}
                        chartOptions={chartOptions}
                        dragInfo={dragInfo}
                        handlePointerDown={handlePointerDown}
                        handlePointerMove={handlePointerMove}
                        handleAirPointerMove={handleAirPointerMove}
                        handlePointerUp={handlePointerUp}
                        tempUnit={tempUnit}
                        setTempUnit={setTempUnit}
                        snapEnabled={snapEnabled}
                        setSnapEnabled={setSnapEnabled}
                        tempUnitLabel={tempUnitLabel}
                        points={points}
                        displayAirflowPoints={displayAirflowPoints}
                        maxRoastSeconds={MAX_ROAST_SECONDS}
                        maxTempDisplay={tempToDisplayInt(MAX_TEMP_CELSIUS)}
                        addPoint={addPoint}
                        addAirflowPoint={addAirflowPoint}
                        setPointTimeSeconds={setPointTimeSeconds}
                        setPointTempDegrees={setPointTempDegrees}
                        removePoint={removePoint}
                        tempToDisplay={tempToDisplay}
                        lastAnnotationIndex={lastAnnotationIndex}
                        setAirflowTimeSeconds={setAirflowTimeSeconds}
                        airflowRawToPercent={airflowRawToPercent}
                        airflowPercentToRaw={airflowPercentToRaw}
                        updateAirflowPoint={updateAirflowPoint}
                        removeAirflowPoint={removeAirflowPoint}
                        isValid={isValid}
                        validationErrors={validationErrors}
                        canDirectBleSend={canDirectBleSend}
                        canOpenInHome={canOpenInHome}
                        homeExportReason={homeExportReason}
                        activeLibraryItem={
                            libraryProfiles.find(
                                (p) => p.id === activeLibraryProfileId,
                            ) ?? null
                        }
                        libraryProfiles={libraryProfiles}
                        overlayProfileIds={editorOverlayIds}
                        onChangeOverlayProfileIds={setEditorOverlayIds}
                        onAddDropPreset={(preset: DropPreset) => {
                            if (!activeLibraryProfileId) return;
                            setLibraryProfiles((prev) =>
                                prev.map((item) =>
                                    item.id === activeLibraryProfileId
                                        ? {
                                              ...item,
                                              dropPresets: [
                                                  ...(item.dropPresets || []),
                                                  preset,
                                              ],
                                          }
                                        : item,
                                ),
                            );
                        }}
                        onDeleteDropPreset={(presetId: string) => {
                            if (!activeLibraryProfileId) return;
                            setLibraryProfiles((prev) =>
                                prev.map((item) =>
                                    item.id === activeLibraryProfileId
                                        ? {
                                              ...item,
                                              dropPresets: (
                                                  item.dropPresets || []
                                              ).filter((dp) => dp.id !== presetId),
                                          }
                                        : item,
                                ),
                            );
                        }}
                        onSaveAsNextRevision={(note) => {
                            if (!profile) return;
                            const now = new Date().toISOString();
                            const snap: IkawaProfile = {
                                ...(profile as IkawaProfile),
                                curve_points: [
                                    ...((profile as IkawaProfile).curve_points ||
                                        []),
                                ],
                                annotations: [
                                    ...((profile as IkawaProfile).annotations || []),
                                ],
                                meta_points: [
                                    ...((profile as IkawaProfile).meta_points || []),
                                ],
                                metadata: {
                                    ...(((profile as IkawaProfile).metadata ||
                                        {}) as Record<string, unknown>),
                                },
                            };
                            const existing = libraryProfiles.find(
                                (p) => p.id === activeLibraryProfileId,
                            );
                            if (existing) {
                                const prevRevs =
                                    existing.revisions && existing.revisions.length > 0
                                        ? existing.revisions
                                        : [
                                              {
                                                  rev: 1,
                                                  savedAt: existing.updatedAt,
                                                  note: "Initial",
                                                  profile: existing.profile,
                                              },
                                          ];
                                const nextRev = prevRevs.length + 1;
                                setLibraryProfiles((prev) =>
                                    prev.map((item) =>
                                        item.id === existing.id
                                            ? {
                                                  ...item,
                                                  name:
                                                      snap.profile_name || item.name,
                                                  updatedAt: now,
                                                  profile: snap,
                                                  revisions: [
                                                      ...prevRevs,
                                                      {
                                                          rev: nextRev,
                                                          savedAt: now,
                                                          note,
                                                          profile: snap,
                                                      },
                                                  ],
                                              }
                                            : item,
                                    ),
                                );
                            } else {
                                const newId = `prof_${Date.now()}`;
                                const entry: LibraryProfile = {
                                    id: newId,
                                    name: snap.profile_name || "Untitled Profile",
                                    folder: "Custom",
                                    tags: ["custom"],
                                    beanOrigin: snap.metadata?.origin || "",
                                    beanProcess: "",
                                    batchGrams: 50,
                                    notes: note,
                                    createdAt: now,
                                    updatedAt: now,
                                    profile: snap,
                                    revisions: [
                                        {
                                            rev: 1,
                                            savedAt: now,
                                            note: note || "Initial",
                                            profile: snap,
                                        },
                                    ],
                                };
                                setLibraryProfiles((prev) => [entry, ...prev]);
                                setActiveLibraryProfileId(newId);
                            }
                            setProfileDirty(false);
                        }}
                        onLoadRevision={(rev) => {
                            setProfile({
                                ...rev.profile,
                                curve_points: [...(rev.profile.curve_points || [])],
                                annotations: [...(rev.profile.annotations || [])],
                                meta_points: [...(rev.profile.meta_points || [])],
                                metadata: { ...(rev.profile.metadata || {}) },
                            });
                            setProfileDirty(false);
                        }}
                    />
            )}
            </Container>
            {activeTab === "editor" && (
                <OpenInAppFab
                    onClick={downloadEncoded}
                    disabled={openInAppDisabled}
                />
            )}

            <ParseDialog
                open={parseOpen}
                onClose={() => setParseOpen(false)}
                parseInputRef={parseInputRef}
                base64In={base64In}
                setBase64In={setBase64In}
                parseBase64={() => parseBase64()}
                decodeError={decodeError}
                wireFallbackAvailable={wireFallbackAvailable}
                wireFallbackGuess={wireFallbackGuess}
                base64Valid={base64Valid}
                messageTypeLoaded={Boolean(messageType)}
                onUseWireFallback={handleUseWireFallback}
                onClear={handleClearParseDialog}
                onParseAndClose={handleParseAndClose}
            />

            <NewProfileDialog
                open={newProfileModalOpen}
                onClose={() => setNewProfileModalOpen(false)}
                templates={NEW_PROFILE_TEMPLATES}
                onSelectTemplate={createProfileFromTemplate}
            />

            <ProConvertDialog
                open={proConvertModalOpen}
                onClose={() => setProConvertModalOpen(false)}
                onConvert={() => {
                    convertProToHome();
                    setProConvertModalOpen(false);
                }}
            />

            <OpenInAppDialog
                open={openInAppModalOpen}
                onClose={() => setOpenInAppModalOpen(false)}
                openInAppUrl={openInAppUrl}
                openInAppSource={openInAppSource}
                homeExportEnabled={canOpenInHome}
                homeExportReason={homeExportReason}
                bleEnabled={BLE_DIRECT_SEND_ENABLED}
                bleSupported={bleSupported}
                bleConnected={bleConnected}
                bleBusy={bleBusy}
                bleDeviceName={bleDeviceName}
                bleError={bleError}
                bleLastResponse={bleLastResponse}
                onBleConnect={handleBleConnect}
                onBleSendProfile={handleBleSendProfile}
                sendProfileDisabled={!bleConnected || !canDirectBleSend}
                onCopyUrl={handleCopyOpenInAppUrl}
                onOpenInApp={handleOpenInAppUrl}
            />
        </>
    );
}
