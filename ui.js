'use strict';
const root = document.querySelector('#app');
const key = 'iphoneGangLeagues';
const nativeSave = window.webkit?.messageHandlers?.save;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brand = '<div class="brand"><img class="brandIcon" src="league-crown.png" alt="">iphone gang</div>';
let leagues, index = 0, group = 0, tab = 'Fixtures', matchday = 0;
function save(next) {
  const json = JSON.stringify(next);
  try {
    if (nativeSave) nativeSave.postMessage(json);
    else localStorage.setItem(key,json);
    leagues = next;
    return true;
  } catch { alert('Could not save changes. Check the available storage and try again.'); return false; }
}
const navIcons = {Leagues:'',Fixtures:'',Table:'',Results:''};
function navigation(active) {
  return '<nav class="bottom" aria-label="Main navigation">'+Object.keys(navIcons).map(name=>'<button data-destination="'+name+'" aria-pressed="'+(name===active)+'"><span aria-hidden="true" class="nav-icon icon-'+name+'"></span>'+name+'</button>').join('')+'</nav>';
}
function bindNavigation() {
  root.querySelectorAll('[data-destination]').forEach(button=>button.onclick=()=>{
    if(button.dataset.destination==='Leagues'){home();return;}
    if(!leagues.length){setup();return;}
    tab=button.dataset.destination;matchday=0;detail();window.scrollTo(0,0);
  });
}
function badge(name) {
  return '<span class="avatar" aria-hidden="true">'+esc(Array.from(name)[0].toUpperCase())+'</span>';
}
function home() {
  root.className='home';
  root.innerHTML='<div class="homeHeading">'+brand+'<div class="row"><h1>My leagues</h1><button id="plus" class="plus" aria-label="Create league">+</button></div></div><section class="sheet homeSheet">'+
    (leagues.length?leagues.map((l,i)=>'<div class="leagueEntry"><button class="leagueCard '+(i===0?'featured':'')+'" data-league="'+i+'"><span class="leagueName">'+esc(l.name)+'</span><small>'+l.groups.reduce((n,g)=>n+g.teams.length,0)+' teams · '+(l.groups.length>1?l.groups.length+' groups':'Single table')+'</small><span class="openLeague">Open league →</span></button><button type="button" class="deleteLeague" data-delete-league="'+i+'" aria-label="Delete '+esc(l.name)+'">Delete</button></div>').join(''):'<div class="empty"><h2>Your next league starts here</h2><p>Add your players or teams, generate fixtures, and start scoring.</p></div>')+
    '<button id="new" class="primary wide">Create league</button></section>'+navigation('Leagues');
  root.querySelector('#new').onclick=setup;root.querySelector('#plus').onclick=setup;
  root.querySelectorAll('[data-league]').forEach(b=>b.onclick=()=>{index=Number(b.dataset.league);group=0;matchday=0;tab='Fixtures';detail();window.scrollTo(0,0);});
  root.querySelectorAll('[data-delete-league]').forEach(b=>b.onclick=()=>{
    const leagueIndex=Number(b.dataset.deleteLeague), league=leagues[leagueIndex];
    if(!league||!window.confirm('Delete “'+league.name+'”? This will permanently remove the league, its fixtures, and all saved results.'))return;
    const next=leagues.filter((_,i)=>i!==leagueIndex);
    if(save(next))home();
  });
  bindNavigation();
}
function setup() {
  root.className='setup';
  root.innerHTML = '<button class="back" id="back">‹ My leagues</button><header>'+brand+'<h1>Create league</h1></header>'+
    '<form class="panel" id="create"><label for="name">League name</label><input id="name" required placeholder="Nkumba University League">'+
    '<label for="groups">Competition format</label><select id="groups"><option value="1">Single table</option><option value="2">Group stage</option></select>'+
    '<div id="countBox" hidden><label for="count">Number of groups</label><input id="count" type="number" min="2" step="1" value="2"></div>'+
    '<label for="entry">Players or teams</label><div class="addrow"><input id="entry" placeholder="Enter a name" enterkeyhint="done" autocomplete="off"><button type="button" class="primary" id="add">Add</button></div><div id="roster"></div><small id="teamHelp"></small>'+
    '<label for="legs">Fixtures</label><select id="legs"><option value="1">Play each opponent once</option><option value="2">Home and away</option></select>'+
    '<div class="cols"><div><label for="win">Win points</label><input id="win" type="number" min="0" max="999" value="3" required></div><div><label for="draw">Draw points</label><input id="draw" type="number" min="0" max="999" value="1" required></div></div>'+
    '<label class="choice"><input id="colour" type="checkbox" checked>Highlight the group leader</label><p role="alert" class="err" id="err"></p><button class="primary">Create league</button></form>';
  const f = root.querySelector('form'), el = id => document.getElementById(id);
  el('back').onclick=home;
  const teams = [];
  function roster() {
    el('roster').innerHTML = teams.map((t,i)=>'<span class="chip">'+esc(t)+'<button type="button" data-remove="'+i+'" aria-label="Remove '+esc(t)+'">×</button></span>').join('');
    el('roster').querySelectorAll('button').forEach(b=>b.onclick=()=>{teams.splice(Number(b.dataset.remove),1);roster();});
  }
  function addName() {
    const name = el('entry').value.trim();
    if (!name || teams.some(t=>t.toLowerCase()===name.toLowerCase())) {
      el('err').textContent = name ? 'That name is already in the league.' : 'Enter a name first.';
      el('entry').focus(); return false;
    }
    teams.push(name); roster(); el('entry').value=''; el('entry').focus(); el('err').textContent=''; return true;
  }
  el('add').onclick=addName;
  el('entry').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addName();}};
  el('groups').onchange=()=>{const grouped=el('groups').value==='2';el('countBox').hidden=!grouped;el('count').disabled=!grouped;el('teamHelp').textContent=grouped?'Names are assigned to groups in turn.':'';};
  f.onsubmit=e=>{
    e.preventDefault();
    if(el('entry').value.trim()&&!addName()) return;
    const name=el('name').value.trim();
    const n=el('groups').value==='1'?1:Number(el('count').value);
    let error='';
    if (!name) error='Enter a league name.';
    else if (!Number.isInteger(n)||n<1||teams.length<2*n) error='Add at least two teams for each group.';
    else if (new Set(teams.map(t=>t.toLowerCase())).size!==teams.length) error='Give each team a different name.';
    if(error){el('err').textContent=error;return;}
    const groups=Array.from({length:n},()=>({teams:[],rounds:[]}));
    teams.forEach((t,i)=>groups[i%n].teams.push(t));
    groups.forEach(g=>g.rounds=schedule(g.teams,el('legs').value==='2'));
    const l={name,win:Number(el('win').value),draw:Number(el('draw').value),colour:el('colour').checked,groups};
    if(save([...leagues,l])){index=leagues.length-1;group=0;tab='Fixtures';detail();}
  };
}
function detail() {
  const l=leagues[index],g=l.groups[group],matches=g.rounds.flat();
  root.className='detail';
  root.innerHTML='<header><button id="back" class="back" aria-label="Back to leagues">‹</button>'+brand+'<p class="leagueSubtitle">'+esc(l.name)+'</p><h1>'+({Table:'Standings',Scorers:'Top scorers',Results:'Previous results',Fixtures:'Fixtures'}[tab])+'</h1></header><section class="sheet">'+
    '<div class="sectionTabs"><button data-section="Fixtures" class="'+(tab==='Fixtures'?'selected':'')+'">Matches</button><button data-section="Table" class="'+(tab==='Table'?'selected':'')+'">Standings</button><button data-section="Scorers" class="'+(tab==='Scorers'?'selected':'')+'">Scorers</button></div>'+
    (l.groups.length>1&&tab!=='Scorers'?'<label for="group">Group</label><select id="group">'+l.groups.map((_,i)=>'<option value="'+i+'" '+(group===i?'selected':'')+'>Group '+(i+1)+'</option>').join('')+'</select>':'')+'<section id="view"></section></section>'+navigation(tab);
  document.querySelector('#back').onclick=home;
  root.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{tab=b.dataset.section;detail();});
  bindNavigation();
  const select=document.querySelector('#group');if(select)select.onchange=()=>{group=Number(select.value);matchday=0;detail();};
  const v=document.querySelector('#view');
  if(tab==='Table'){
    const rows=standings(g.teams,g.rounds,l.win,l.draw);
    v.innerHTML='<h2>Standings</h2><div class="panel compact scroll"><table><thead><tr>'+['#','Team','P','W','D','L','GF','GA','GD','Pts'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===0&&l.colour&&matches.some(m=>m.score)?'highlight':'')+'">'+[i+1,badge(r.team)+esc(r.team),r.p,r.w,r.d,r.l,r.gf,r.ga,r.gf-r.ga,'<b>'+r.pts+'</b>'].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="sub">Ranked by points, goal difference, then goals scored. Teams still level appear alphabetically.</p>';
  }else if(tab==='Fixtures'){
    renderFixtures(v,g);
  }else if(tab==='Results'){
    v.innerHTML='<h2>Previous results</h2>'+ (matches.some(m=>m.score)?g.rounds.map((day,r)=>{
      const played=day.filter(m=>m.score);
      return played.length?'<h3>Matchday '+(r+1)+'</h3>'+played.map(m=>'<div class="past"><span>'+esc(m.home)+'</span><strong>'+m.score.join(' – ')+'</strong><span>'+esc(m.away)+'</span></div>').join(''):'';
    }).join(''):'<p>Completed matches appear here as soon as both scores are entered.</p>');
  }else{
    const rows=leaders(l.groups);
    v.innerHTML='<h2>Top scorers</h2>'+(rows.length?'<div class="panel">'+rows.map(p=>'<div class="row scorer"><span><b>'+esc(p.name)+'</b><br><small>'+esc(p.team)+'</small></span><b>'+p.goals+' '+(p.goals===1?'goal':'goals')+'</b></div>').join('')+'</div>':'<p>Add scorer names when entering a match result to see them here.</p>');
  }
}
function renderFixtures(view,g){
  matchday=Math.min(matchday,g.rounds.length-1);
  view.innerHTML='<div class="dayTabs" aria-label="Matchdays">'+g.rounds.map((_,r)=>'<button data-day="'+r+'" aria-pressed="'+(matchday===r)+'">Matchday '+(r+1)+'</button>').join('')+'</div><div class="row"><h2>Fixtures</h2><small id="progress"></small></div>'+
    '<details class="live"><summary>Live standings</summary><div id="mini"></div></details>'+
    g.rounds.map((round,r)=>round.map((m,i)=>{
      const draft=m.draft??m.score??['',''];
      return '<article class="match" '+(r!==matchday?'hidden':'')+' data-r="'+r+'" data-i="'+i+'"><div class="sides">'+
        [m.home,m.away].map((name,s)=>'<label>'+badge(name)+'<span class="teamName">'+esc(name)+'</span><input class="goal" data-side="'+s+'" type="text" inputmode="numeric" maxlength="3" placeholder="–" aria-label="Score for '+esc(name)+'" value="'+esc(draft[s]??'')+'"></label>').join('<span class="vs">vs</span>')+
        '</div><div class="matchFoot"><small class="state"></small><details><summary>Scorers</summary>'+
        [m.home,m.away].map((name,s)=>'<label>'+esc(name)+'<textarea class="names" data-side="'+s+'" placeholder="One name per goal">'+esc((m.scorerDraft?.[s]??m.scorers[s].join(String.fromCharCode(10))))+'</textarea></label>').join('')+'</details></div></article>';
    }).join('')).join('');
  view.querySelectorAll('[data-day]').forEach(button=>button.onclick=()=>{
    matchday=Number(button.dataset.day);
    view.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.day)===matchday)));
    view.querySelectorAll('.match').forEach(card=>card.hidden=Number(card.dataset.r)!==matchday);
  });
  function refresh(){
    const current=leagues[index], selected=current.groups[group], games=selected.rounds.flat();
    view.querySelector('#progress').textContent=games.filter(m=>m.score).length+' / '+games.length+' played';
    const rows=standings(selected.teams,selected.rounds,current.win,current.draw);
    view.querySelector('#mini').innerHTML='<table><thead><tr><th>#</th><th>Name</th><th>Played</th><th>GD</th><th>Pts</th></tr></thead><tbody>'+rows.map((t,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(t.team)+'</td><td>'+t.p+'</td><td>'+(t.gf-t.ga)+'</td><td><b>'+t.pts+'</b></td></tr>').join('')+'</tbody></table>';
  }
  function status(card,m){
    const partial=m.draft?.some(v=>v!=='');
    card.querySelector('.state').textContent=m.score?'Saved on this iPhone':partial?'Draft saved · enter both scores':'Unplayed';
  }
  view.querySelectorAll('.match').forEach(card=>{
    const r=Number(card.dataset.r), i=Number(card.dataset.i);
    status(card,g.rounds[r][i]);
    card.oninput=e=>{
      const input=e.target;
      if(!input.matches('.names,.goal'))return;
      if(input.matches('.goal')&&!/^\d{0,3}$/.test(input.value)){
        const old=leagues[index].groups[group].rounds[r][i];
        input.value=(old.draft??old.score??['',''])[Number(input.dataset.side)];return;
      }
      const next=JSON.parse(JSON.stringify(leagues)), m=next[index].groups[group].rounds[r][i];
      const scores=Array.from(card.querySelectorAll('.goal'),f=>f.value);
      const names=Array.from(card.querySelectorAll('.names'),f=>f.value);
      updateResult(m,scores,names);
      if(save(next)){status(card,m);refresh();}
    };
  });
  refresh();
}
try {
  leagues=JSON.parse((nativeSave?window.initialLeagues:localStorage.getItem(key))||'[]');
  if(!Array.isArray(leagues))throw Error();
  home();
} catch {root.textContent='Saved leagues could not be opened. Please reopen the app.';}

