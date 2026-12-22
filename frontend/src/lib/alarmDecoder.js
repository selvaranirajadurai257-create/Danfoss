export function alarmWords(record) {
  const drive = record?.drive || {};
  return {
    alarm: drive.alarm_word,
    warning: drive.warning_word,
    status: drive.status_word
  };
}

export function faultState(record) {
  if (record?.state === "ALARM" || record?.alarm_word) return "ALARM";
  if (record?.state === "WARNING" || record?.warning_word) return "WARNING";
  return record?.state || "CLEARED";
}
