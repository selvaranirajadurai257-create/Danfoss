import { Wifi, WifiOff, Radio, Clock3 } from "lucide-react";

const labels = {
  online: "Online",
  stale: "Stale data",
  offline: "Offline",
  connecting: "Connecting",
  simulated: "Simulated"
};

export default function StatusBadge({ state = "offline" }) {
  const Icon = state === "online" ? Wifi : state === "stale" ? Clock3 : state === "connecting" || state === "simulated" ? Radio : WifiOff;
  return (
    <span className={`status-badge status-${state}`}>
      <Icon size={15} aria-hidden="true" />
      {labels[state] || "Unknown"}
    </span>
  );
}
