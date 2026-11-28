/** Calendar feed URLs for a worker. `webcal` makes phones offer to subscribe instead of download. */
export function calendarUrls(host: string, token: string, proto = "https"): { https: string; webcal: string } {
  const path = `/w/cal/${token}.ics`;
  const secure = proto === "https" || proto === "webcal";
  return {
    https: `${secure ? "https" : "http"}://${host}${path}`,
    webcal: `webcal://${host}${path}`,
  };
}
