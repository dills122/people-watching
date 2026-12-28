// Where the sun and moon are, near enough to paint by. Hours are the place's own solar time (noon = highest sun).
const RAD = Math.PI / 180
// elevation: degrees above the horizon (negative at night). azimuth: degrees clockwise from north, so 90 east, 180 south.
export function sun(yearDay, hour, latitude) {
  const tilt = -23.44 * Math.cos(2 * Math.PI * (yearDay + 10) / 365.25) * RAD, lat = latitude * RAD, angle = (hour - 12) * 15 * RAD
  const up = Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(angle)
  const azimuth = Math.atan2(-Math.cos(tilt) * Math.sin(angle), Math.sin(tilt) * Math.cos(lat) - Math.cos(tilt) * Math.sin(lat) * Math.cos(angle)) / RAD
  return { elevation: Math.asin(up) / RAD, azimuth: (azimuth + 360) % 360 }
}
// 0 at new moon, 0.5 at full, then back towards 1. Uses the real date.
export const moon = time => ((time - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853 % 1 + 1) % 1
