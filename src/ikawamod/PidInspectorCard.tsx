import { useState } from "react";
import DownloadIcon from "@mui/icons-material/Download";
import MemoryIcon from "@mui/icons-material/Memory";
import SyncIcon from "@mui/icons-material/Sync";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

export interface ReadSettingEntry {
    id: number;
    name: string;
    desc: string;
    rawValue: number | null;
}

export const INSPECTABLE_SETTINGS: Array<{
    id: number;
    name: string;
    desc: string;
}> = [
    { id: 0, name: "ROASTER_ID", desc: "Machine serial / ID" },
    { id: 24, name: "MACH_ROAST_COUNT", desc: "Total lifetime roasts" },
    { id: 153, name: "ROASTER_VOLTAGE", desc: "Configured mains voltage (V)" },
    { id: 180, name: "ROASTER_CONFIG", desc: "ASCII hardware config code" },
    { id: 154, name: "ABOVE_SENSOR_TYPE", desc: "Upper sensor (0=none, 1=fast, 2=robusto)" },
    { id: 125, name: "PID_BELOW_P", desc: "Inlet PID P gain (fixed-point)" },
    { id: 126, name: "PID_BELOW_I", desc: "Inlet PID I gain (fixed-point)" },
    { id: 127, name: "PID_BELOW_D", desc: "Inlet PID D gain (fixed-point)" },
    { id: 106, name: "PID_BELOW_OUTPUT_LIMIT", desc: "Inlet max heater output cap (%)" },
    { id: 132, name: "PIDJ_BELOW_LIMIT_J", desc: "Feed-forward J-term cap (%)" },
    { id: 130, name: "PIDJ_HEATER_POWER", desc: "Rated heater wattage (W)" },
    { id: 148, name: "PRE_HEAT_HEATER_POWER_LIMIT", desc: "Preheat heater cap (%)" },
    { id: 152, name: "PRE_HEAT_FAN_PERCENT", desc: "Preheat fan speed (%)" },
    { id: 120, name: "FAN_RPM_M", desc: "Fan RPM slope" },
    { id: 171, name: "FAN_OPEN_LOOP_CONTROL", desc: "Fan mode (0=closed-loop RPM PID)" },
    { id: 164, name: "INLET_KICK_IN_LIMIT", desc: "Inlet override safety limit (°C)" },
    { id: 178, name: "BELOW_PROTECT_TEMP_THRESHOLD", desc: "Inlet thermal protection (°C)" },
    { id: 176, name: "ROAST_CREDITS", desc: "Roast credits (255 = unlimited)" },
];

interface PidInspectorCardProps {
    bleConnected: boolean;
    bleBusy: boolean;
    deviceName: string;
    onReadAllSettings: () => Promise<ReadSettingEntry[]>;
}

export function PidInspectorCard({
    bleConnected,
    bleBusy,
    deviceName,
    onReadAllSettings,
}: PidInspectorCardProps) {
    const [entries, setEntries] = useState<ReadSettingEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleRead = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await onReadAllSettings();
            setEntries(res);
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadBackup = () => {
        const payload = {
            format: "ikawamod-roaster-settings-backup",
            version: 1,
            capturedAt: new Date().toISOString(),
            deviceName,
            settings: entries,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(deviceName || "ikawa").replace(/[^a-z0-9_-]/gi, "_")}-settings-backup.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Accordion variant="outlined" sx={{ mt: 2 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <MemoryIcon fontSize="small" color="action" />
                    <Typography variant="subtitle1" fontWeight={700}>
                        Read-Only PID-J & Roaster Settings Backup
                    </Typography>
                    <Chip size="small" label="100% Read-Only" color="success" variant="outlined" />
                </Stack>
            </AccordionSummary>
            <AccordionDetails>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Safely read your roaster&apos;s onboard PID-J, fan, and thermal protection
                    settings directly over Web Bluetooth and download a local JSON backup.
                    (Read-only in browser; never modifies EEPROM or calibration.)
                </Typography>

                <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
                    <Button
                        size="small"
                        variant="contained"
                        startIcon={<SyncIcon />}
                        disabled={!bleConnected || bleBusy || loading}
                        onClick={() => void handleRead()}
                    >
                        {loading ? "Reading Settings..." : "Read Onboard Settings"}
                    </Button>
                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        disabled={entries.length === 0}
                        onClick={handleDownloadBackup}
                    >
                        Download Backup JSON
                    </Button>
                </Stack>

                {error && (
                    <Alert severity="error" sx={{ mb: 1.5 }}>
                        {error}
                    </Alert>
                )}

                {entries.length > 0 && (
                    <Box sx={{ overflowX: "auto" }}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>Setting</TableCell>
                                    <TableCell>Raw Value</TableCell>
                                    <TableCell>Description</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {entries.map((e) => (
                                    <TableRow key={e.id}>
                                        <TableCell>{e.id}</TableCell>
                                        <TableCell>
                                            <code>{e.name}</code>
                                        </TableCell>
                                        <TableCell>
                                            <strong>
                                                {e.rawValue !== null ? e.rawValue : "—"}
                                            </strong>
                                        </TableCell>
                                        <TableCell>{e.desc}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Box>
                )}
            </AccordionDetails>
        </Accordion>
    );
}
