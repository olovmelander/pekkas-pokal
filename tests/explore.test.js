import { describe, expect, it } from 'vitest';
import { matches, searchIndex, searchResults } from '../src/scripts/explore.js';

const links = [{ title: 'Översikt', type: 'Sida', url: '#/' }];
const data = {
  participants: [{ id: 'p7', name: 'Åke Hägg' }],
  competitions: [
    { year: 2020, isCovid: true },
    { year: 2021, name: 'Måleri', participantCount: 2, winner: 'Åke Hägg', location: 'Höga Kusten' }
  ]
};
const games = [
  { title: 'Pekkas Måleri', year: 2021, competition: 'Målning', tagline: 'Med pensel' }
];
const songs = [
  { id: '1', year: 2021, title: 'Sommar igen', author: 'Åke Hägg' }
];
const index = searchIndex({
  data, games, songs, links, linksForPlayer: id => '#/deltagare/' + id,
  awards: [{ name: 'Rivalen', id: 'rival' }]
});

describe('Archive search', () => {
  it('finds words across fields in any order and accepts unaccented Swedish', () => {
    expect(matches('  MALMO-2023   ', 2023, 'Malmö')).toBe(true);
    expect(matches('målning 2022', 'Målning', 2021)).toBe(false);
    expect(matches('', 'Gokart')).toBe(true);
    expect(searchResults(index, 'Kusten maleri')[0].url).toBe('#/ar/2021');
  });
  it('shows navigation for an empty query and has stable routes for each kind of hit', () => {
    expect(searchResults(index, '   ')).toEqual(links);
    expect(searchResults(index, '2021').map(r => r.url)).toEqual(['#/ar/2021', '#/spel/2021', '#/sangbok/1']);
    expect(searchResults(index, '2020')[0].type).toBe('Historik');
    expect(searchResults(index, 'rivalen')[0].url).toBe('#/utmarkelser/rival');
    expect(searchResults(index, 'Kusten spel')[0].url).toBe('#/spel/2021');
    expect(searchResults(index, 'pensel')[0].title).toBe('Pekkas Måleri');
  });
  it('ranks the participant before other content that mentions them', () => {
    const results = searchResults(index, 'Ake Hagg');
    expect(results.map(r => r.type)).toEqual(['Deltagare', 'Resultat', 'Sång']);
    expect(results[0].title).toBe('Åke Hägg');
    expect(results[0].url).toBe('#/deltagare/p7');
  });
});
