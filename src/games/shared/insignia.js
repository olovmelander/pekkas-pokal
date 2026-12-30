// Line drawings in a common 48-unit field, engraved on the opening screen.
const sports = {
  fantasy: 'M17 7 6 13 3 23l8 3 3-6v21h20V20l3 6 8-3-3-10-11-6Q24 17 17 7Z M20 22l4-3v13m-4 0h8',
  kart: 'M10 41V6q7-4 15 0t15 0v22q-7 4-15 0t-15 0M10 17q7-4 15 0t15 0M20 5v22m10-19v22',
  pentathlon: 'M8 36 32 9m-6 0h6v6M9 29l-4 4 9 9 4-4M23 27l16 15 4-4L28 22M17 22 5 10l5-5 12 12M35 10l5-5 3 3-5 5',
  uppsala: 'M6 38V19a13 13 0 1 1 26 0v4M12 38V19a7 7 0 0 1 14 0v6M41 34a8 8 0 1 1-16 0 8 8 0 1 1 16 0M31 27q-4 7 3 15',
  farm: 'M5 22 24 6l19 16M8 20v21h32V20M14 41V25h20v16M14 25l20 16M34 25 14 41M21 16h6v4h-6Z',
  lundqvist: 'M13 40V18L9 8l9 5 6-8 6 8 9-5-4 10v22ZM13 18h22m-22 5h22m-22 13h22M24 26l3 4-3 3-3-3Z',
  triathlon: 'M4 28q5-5 10 0t10 0 10 0 10 0M4 36q5-5 10 0t10 0 10 0 10 0M7 25l11-12 8 2-6 8M38 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  pingis: 'M6 39 16 28C9 18 18 6 29 6c8 0 14 6 14 14 0 11-13 20-23 13L10 43Z M15 25l9 9M6 10a4 4 0 1 1 8 0 4 4 0 1 1-8 0Z',
  painting: 'M34 10C21 2 6 12 6 25c0 11 8 17 18 17 9 0 0-11 7-11 7 0 12-4 12-10 0-5-3-9-9-11ZM14 26a2 2 0 1 1 .1 0m5-9a2 2 0 1 1 .1 0m9-1a2 2 0 1 1 .1 0m7 7a2 2 0 1 1 .1 0',
  shooting: 'M41 24a17 17 0 1 1-34 0 17 17 0 0 1 34 0ZM24 3v12m0 18v12M3 24h12m18 0h12M28 24a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  fencing: 'M7 6l30 32m-6-10q-5 5 0 10t10-1ZM41 6 11 38m6-10q5 5 0 10T7 37ZM6 43l5-5m31 5-5-5',
  fishing: 'M6 15c16 19 26 18 37 9-11-13-22-12-37 9l2-9ZM32 15q-6 10 1 17M36 22h1M17 16l7-7 6 5M17 33l6 5 6-5',
  pinball: 'M7 30V21a17 17 0 1 1 34 0v9m-29-8a12 12 0 0 1 12-12M10 33l10 6q3 3-1 4L7 39a4 4 0 1 1 3-6Zm28 0-10 6q-3 3 1 4l12-4a4 4 0 1 0-3-6ZM32 22a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  clay: 'M13 8h22l-5 8c0 5 9 8 9 15 0 5-4 8-7 10H16c-3-2-7-5-7-10 0-7 9-10 9-15ZM18 16h12M10 28q14 6 28 0M10 33q14 6 28 0',
  ambition: 'M12 14 6 16l7 25 8-2M16 8l21-3 4 31-21 3Z M27 13l7 8-5 9-7-8Z'
};

export function insignia(id) {
  const path = sports[id.split('-')[0]];
  return path ? `<svg class="arcade-crest" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>` : '';
}
