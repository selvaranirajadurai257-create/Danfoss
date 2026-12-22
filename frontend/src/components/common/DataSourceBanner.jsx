import { Cpu, FlaskConical } from "lucide-react";

export default function DataSourceBanner({ mode }) {
  const simulated = mode === "simulated";
  return (
    <div className={simulated ? "data-source-banner simulated" : "data-source-banner hardware"} role="status">
      {simulated ? <FlaskConical size={17} aria-hidden="true" /> : <Cpu size={17} aria-hidden="true" />}
      <div>
        <strong>{simulated ? "SIMULATED DATA - NOT CONNECTED TO PHYSICAL DRIVE" : "HARDWARE DATA - RASPBERRY PI 5"}</strong>
        <span>{simulated ? "Local development readings only. No Firebase hardware records are written." : "Reads existing Firebase records only; no simulated fallback is used."}</span>
      </div>
    </div>
  );
}

