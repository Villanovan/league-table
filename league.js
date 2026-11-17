'use strict';

function schedule(teams, twice) {
  const ring = teams.slice();
  if (ring.length % 2) ring.push(null);
  const rounds = [];
  for (let day = 0; day < ring.length - 1; day++) {
    const round = [];
    for (let i = 0; i < ring.length / 2; i++) {
      let a = ring[i], b = ring[ring.length - 1 - i];
      if (a === null || b === null) continue;
      if ((i === 0 ? day : i) % 2) [a, b] = [b, a];
      round.push({home:a, away:b, score:null, scorers:[[], []]});
    }
    rounds.push(round);
    ring.splice(1, 0, ring.pop());
  }
  if (!twice) return rounds;
  return rounds.concat(rounds.map(round => round.map(m => ({
    home:m.away, away:m.home, score:null, scorers:[[], []]
  }))));
}

function standings(teams, rounds, win, draw) {
  const rows = new Map(teams.map(team => [team, {team, p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
  for (const m of rounds.flat()) {
    if (m.score === null) continue;
    [m.home,m.away].forEach((team,i) => {
      const r = rows.get(team), a = m.score[i], b = m.score[1-i];
      r.p++; r.gf += a; r.ga += b;
      if (a > b) {r.w++; r.pts += win;}
      else if (a === b) {r.d++; r.pts += draw;}
      else r.l++;
    });
  }
  return [...rows.values()].sort((a,b) => b.pts-a.pts || (b.gf-b.ga)-(a.gf-a.ga) || b.gf-a.gf || a.team.localeCompare(b.team));
}

function leaders(groups) {
  const totals = new Map();
  for (const g of groups) for (const m of g.rounds.flat()) {
    if (!m.score) continue;
    m.scorers.forEach((names, i) => names.forEach(name => {
      const team = i ? m.away : m.home;
      const key = JSON.stringify([team,name.toLowerCase()]);
      const player = totals.get(key) || {name,team,goals:0};
      player.goals++; totals.set(key,player);
    }));
  }
  return [...totals.values()].sort((a,b) => b.goals-a.goals || a.name.localeCompare(b.name));
}
function updateResult(match, scores, names) {
  match.draft = scores;
  match.score = scores.every(value => value !== '') ? scores.map(Number) : null;
  match.scorerDraft = names;
  match.scorers = names.map((text, side) => text.split(/\r?\n/)
    .map(name => name.trim())
    .filter(Boolean)
    .slice(0, match.score?.[side] ?? 0));
}

if (typeof module !== 'undefined') module.exports = {schedule, standings, leaders, updateResult};
