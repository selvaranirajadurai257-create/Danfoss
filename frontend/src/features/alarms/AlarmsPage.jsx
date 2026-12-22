import Panel from "../../components/common/Panel";
import { faultState } from "../../lib/alarmDecoder";
import { formatTimestamp } from "../../lib/formatters";

export default function AlarmsPage({ faults, dataMode }) {
  return <><div className="page-heading"><div><span className="eyebrow">Protection events</span><h1>Alarms & faults</h1><p>{dataMode === "simulated" ? "Simulated test conditions are labelled and are not Danfoss alarm descriptions." : "Numeric alarm and warning words are displayed without unverified descriptions."}</p></div></div><Panel title="Fault transition history" subtitle={`${faults.length} bounded records`}><div className="table-wrap"><table><thead><tr><th>Time</th><th>State</th><th>Description</th><th>Alarm word</th><th>Warning word</th></tr></thead><tbody>{faults.length ? faults.map((fault) => <tr key={fault.id}><td>{formatTimestamp(fault.timestamp_ms)}</td><td><span className={`state-pill state-${faultState(fault).toLowerCase()}`}>{faultState(fault)}</span></td><td>{fault.description || "Unavailable"}{fault.simulated && <small className="simulated-label">SIMULATED</small>}</td><td>{fault.alarm_word ?? "Unavailable"}</td><td>{fault.warning_word ?? "Unavailable"}</td></tr>) : <tr><td colSpan="5" className="empty-cell">No fault transitions available.</td></tr>}</tbody></table></div></Panel></>;
}
