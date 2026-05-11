import { colors } from '../theme/colors';

export function getGlucoseStatus(value) {
  if (value < 70) return 'low';
  if (value <= 180) return 'normal';
  if (value <= 300) return 'high';
  return 'critical';
}

export function getGlucoseStatusLabel(value) {
  return { low: 'Low', normal: 'Normal', high: 'High', critical: 'Critical' }[getGlucoseStatus(value)];
}

export function getGlucoseStatusColor(value) {
  return {
    low: colors.glucoseLow,
    normal: colors.glucoseNormal,
    high: colors.glucoseHigh,
    critical: colors.glucoseCritical,
  }[getGlucoseStatus(value)];
}

export function formatTimestamp(date) {
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString([], { month: 'short', day: 'numeric' });
}
