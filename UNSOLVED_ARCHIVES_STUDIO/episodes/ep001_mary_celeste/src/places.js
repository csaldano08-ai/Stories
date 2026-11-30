// places.js — the case's geography (WGS84). Status: 'doc' = from the record, 'approx' = modern map position of a place.
// Sources: research/FACT_REGISTER.md §8.
export const PLACES = {
  newyork: { lon: -74.05, lat: 40.60, name: 'NEW YORK', status: 'approx', note: 'ancoraggio di Staten Island, 5–7 nov 1872' },
  santamaria: { lon: -25.10, lat: 36.97, name: 'SANTA MARIA · AZZORRE', status: 'approx' },
  slate: { lon: -25.02, lat: 37.02, name: 'ULTIMA ANNOTAZIONE · 25 NOV', status: 'estimate' },   // modern estimate from the log-slate bearing
  encounter: { lon: -17.25, lat: 38 + 20 / 60, name: '38°20′N 17°15′W · 4 DIC 1872', status: 'doc' },
  gibraltar: { lon: -5.35, lat: 36.14, name: 'GIBILTERRA', status: 'approx' },
  genova: { lon: 8.93, lat: 44.41, name: 'GENOVA', status: 'approx' },
  lisbon: { lon: -9.14, lat: 38.72, name: 'PORTOGALLO', status: 'approx' },
};
