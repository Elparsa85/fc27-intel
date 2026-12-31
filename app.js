// Europe/London is the canonical schedule timezone. Countdown targets are globally consistent.
const TZ = "Europe/London";
const fmt = new Intl.DateTimeFormat("en-GB",{timeZone:TZ,weekday:"short",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
function parts(date){const p={};fmt.formatToParts(date).forEach(x=>{if(x.type!=="literal")p[x.type]=x.value});return p}
function londonInstant(y,m,d,h,min=0){ // Convert London wall-clock time to a UTC instant, accounting for DST.
  let guess=Date.UTC(y,m-1,d,h,min);
  for(let i=0;i<3;i++){const p=parts(new Date(guess));const represented=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);guess+=Date.UTC(y,m-1,d,h,min)-represented;}
  return guess;
}
function nextFriday6(){const now=new Date(),p=parts(now);let day=new Date(Date.UTC(+p.year,+p.month-1,+p.day)).getUTCDay();let delta=(5-day+7)%7;let target=londonInstant(+p.year,+p.month,+p.day+delta,18);if(target<=now.getTime())target=londonInstant(+p.year,+p.month,+p.day+delta+7,18);return target}
function countdown(target){let n=Math.max(0,target-Date.now()),d=Math.floor(n/86400000);n%=86400000;let h=Math.floor(n/3600000);n%=3600000;let m=Math.floor(n/60000);let s=Math.floor(n/1000)%60;return `${String(d).padStart(2,"0")}d ${String(h).padStart(2,"0")}h ${String(m).padStart(2,"0")}m ${String(s).padStart(2,"0")}s`}
function update(){document.getElementById("fridayTimer").textContent=countdown(nextFriday6());document.querySelectorAll("[data-target='friday18']").forEach(el=>el.textContent=countdown(nextFriday6()));}
update();setInterval(update,1000);
function renderItems(id,items,emptyTitle){const el=document.getElementById(id);if(!items?.length)return;el.innerHTML=items.map(x=>`<article class="empty"><b>${escapeHtml(x.title||"Update")}</b><p>${escapeHtml(x.description||"")}</p>${x.date?`<span class="count" data-date="${x.date}"></span>`:""}${x.url?`<p><a style="color:var(--cyan)" href="${x.url}" target="_blank" rel="noopener">Open source ↗</a></p>`:""}</article>`).join("");}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
renderItems("weeklyItems",window.FC27_CONFIG?.weeklyItems);
async function loadFeed(file,id){try{const r=await fetch(file);if(r.ok)renderItems(id,await r.json())}catch(e){/* Static site remains usable when feed files aren't published yet. */}}
loadFeed("data/leaks.json","leakItems");loadFeed("data/official.json","officialItems");loadFeed("data/weekly.json","weeklyItems");
