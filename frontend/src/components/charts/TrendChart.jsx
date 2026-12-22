import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { formatShortTime } from "../../lib/formatters";

export default function TrendChart({ data, dataKey, color = "#38bdf8", unit = "" }) {
  if (!data.length) return <div className="empty-chart">No historical data available.</div>;
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#22314a" strokeDasharray="3 3" />
          <XAxis dataKey="timestamp_ms" tickFormatter={formatShortTime} stroke="#8292aa" fontSize={12} />
          <YAxis stroke="#8292aa" fontSize={12} />
          <Tooltip
            contentStyle={{ background: "#111b2e", border: "1px solid #263550", borderRadius: 10 }}
            labelFormatter={(value) => new Date(value).toLocaleString()}
            formatter={(value) => [`${Number(value).toFixed(2)} ${unit}`, dataKey]}
          />
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
