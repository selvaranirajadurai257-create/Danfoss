import { Activity, AlertTriangle, Gauge, Thermometer, Zap } from "lucide-react";
import { formatValue } from "../../lib/formatters";

const icons = { activity: Activity, gauge: Gauge, temperature: Thermometer, voltage: Zap, alert: AlertTriangle };

export default function MetricCard({ label, value, unit, tone = "cyan", icon = "activity", detail }) {
  const Icon = icons[icon] || Activity;
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-card__top">
        <span>{label}</span>
        <Icon size={18} aria-hidden="true" />
      </div>
      <div className="metric-card__value">{formatValue(value, unit ? ` ${unit}` : "", 2)}</div>
      {detail && <div className="metric-card__detail">{detail}</div>}
    </article>
  );
}
