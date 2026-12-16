(() => {
  const $ = (id) => document.getElementById(id);
  const api = (path, options = {}) => fetch("/api/v1/" + path, {headers: {"Accept":"application/json", ...(options.body ? {"Content-Type":"application/json"} : {})}, ...options}).then(async response => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.detail || response.statusText || "API request failed");
    return data;
  });
  let activeView = "current";
  let locationName = window.WEATHER_DEFAULT_LOCATION || "";
  let currentLoaded = false;
  const text = (id, value) => { $(id).textContent = value ?? "—"; };
  const val = (value, suffix = "") => value === null || value === undefined || value === "" ? "—" : value + suffix;
  const dateTime = (value) => { if (!value) return "—"; const d = new Date(value); return Number.isNaN(d.getTime()) ? value : d.toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}); };
  const clock = (value) => { if (!value) return "—"; const d = new Date(value); return Number.isNaN(d.getTime()) ? value : d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}); };
  const direction = (degrees) => degrees == null ? "—" : ["N","NE","E","SE","S","SW","W","NW"][Math.round(Number(degrees)/45)%8];
  const iconFor = (description) => { const d=(description||"").toLowerCase(); if(d.includes("thunder"))return "⛈️"; if(d.includes("rain")||d.includes("drizzle"))return "🌧️"; if(d.includes("snow"))return "🌨️"; if(d.includes("fog")||d.includes("mist")||d.includes("haze"))return "🌫️"; if(d.includes("cloud"))return "☁️"; if(d.includes("clear"))return "☀️"; return "🌤️"; };
  const showError = (message) => { $("error").textContent = message; $("error").hidden = !message; };
  async function checkHealth() { try { await api("health"); $("api-status").className="status online"; $("api-status").innerHTML="<i></i> API connected"; } catch(e) { $("api-status").className="status offline"; $("api-status").innerHTML="<i></i> API unavailable"; } }
  async function loadCurrent() {
    $("current-loading").hidden=false; $("current-content").hidden=true; showError("");
    try {
      const d=await api("weather?"+new URLSearchParams({location:locationName}));
      text("current-location",d.observed_location || d.location || locationName);
      text("current-description",d.description || "Current conditions");
      text("temperature",val(d.temperature)); text("feels-like","Feels like "+val(d.feels_like,"°F"));
      text("humidity",val(d.humidity,"%")); text("wind",val(d.wind_speed," mph"));
      text("wind-direction","Direction "+val(d.wind_direction,"°")+" · "+direction(d.wind_direction));
      text("pressure",val(d.pressure," hPa")); text("dew-point",val(d.dew_point,"°F"));
      text("visibility",val(d.visibility," m")); text("clouds",val(d.clouds,"%"));
      text("sunrise",clock(d.sunrise)); text("sunset",clock(d.sunset));
      text("observed","Live conditions · fetched "+new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}));
      text("coordinates",d.latitude != null ? Number(d.latitude).toFixed(3)+", "+Number(d.longitude).toFixed(3) : "");
      text("weather-icon",iconFor(d.description));
      $("current-loading").hidden=true; $("current-content").hidden=false; currentLoaded=true;
    } catch(e) { $("current-loading").hidden=true; showError(e.message); }
  }
  async function loadForecast() {
    showError(""); $("forecast-list").innerHTML='<div class="loading">Loading forecast…</div>';
    try {
      const d=await api("forecast?"+new URLSearchParams({location:locationName}));
      const points=d.points || [];
      if(!points.length) { $("forecast-list").innerHTML='<p class="empty">No forecast periods are available.</p>'; return; }
      const groups=new Map();
      points.forEach(p=>{ const dt=new Date(p.time || p.valid_at); const day=Number.isNaN(dt.getTime())?"Forecast":dt.toLocaleDateString([], {weekday:"long",month:"short",day:"numeric"}); if(!groups.has(day))groups.set(day,[]); groups.get(day).push(p); });
      $("forecast-list").innerHTML=[...groups].map(([day,items])=>'<section class="forecast-day"><h3>'+escapeHtml(day)+'</h3><div class="forecast-scroll">'+items.map(p=>'<article class="forecast-card"><span class="forecast-time">'+escapeHtml(clock(p.time || p.valid_at))+'</span><span class="forecast-icon">'+iconFor(p.description)+'</span><strong class="forecast-temp">'+escapeHtml(val(p.temperature ?? p.temp,"°"))+'</strong><span class="forecast-desc">'+escapeHtml(p.description || "—")+'</span><span>Feels '+escapeHtml(val(p.feels_like,"°"))+'</span><span>Rain '+escapeHtml(val(p.precipitation_probability ?? p.pop,"%"))+'</span><span>Wind '+escapeHtml(val(p.wind_speed," mph"))+'</span><span>Humidity '+escapeHtml(val(p.humidity,"%"))+'</span></article>').join("")+'</div></section>').join("");
    } catch(e) { $("forecast-list").innerHTML='<p class="empty">Forecast unavailable.</p>'; showError(e.message); }
  }
  async function loadHistory() {
    showError(""); $("history-rows").innerHTML='<tr><td colspan="8" class="muted">Loading…</td></tr>';
    try {
      const d=await api("history?"+new URLSearchParams({location:locationName,limit:$("history-limit").value}));
      const rows=d.items || [];
      $("history-rows").innerHTML=rows.length ? rows.map(r=>'<tr><td>'+escapeHtml(dateTime(r.created_at))+'</td><td>'+escapeHtml(r.location || "—")+'</td><td>'+escapeHtml(r.description || "—")+'</td><td>'+escapeHtml(val(r.temperature,"°F"))+'</td><td>'+escapeHtml(val(r.feels_like,"°F"))+'</td><td>'+escapeHtml(val(r.humidity,"%"))+'</td><td>'+escapeHtml(val(r.wind_speed," mph"))+'</td><td>'+escapeHtml(val(r.pressure))+'</td></tr>').join("") : '<tr><td colspan="8" class="empty">No observations found for this location.</td></tr>';
    } catch(e) { $("history-rows").innerHTML='<tr><td colspan="8" class="empty">Could not load history.</td></tr>'; showError(e.message); }
  }
  async function loadJobs() {
    showError(""); $("jobs-list").innerHTML='<div class="loading">Loading jobs…</div>';
    try {
      const d=await api("jobs"); const jobs=d.items || [];
      $("jobs-list").innerHTML=jobs.length ? jobs.map(j=>'<article class="job-card"><div class="job-info"><div class="job-title">'+escapeHtml(j.name)+'</div><div class="job-meta">'+escapeHtml(j.location)+' · '+escapeHtml(j.job_type || "current")+' · every '+escapeHtml(j.interval_minutes)+' min</div><div class="job-meta">Last run: '+escapeHtml(dateTime(j.last_run_at))+' · '+escapeHtml(j.last_status || "not run")+(j.last_error ? " · "+escapeHtml(j.last_error) : "")+'</div></div><span class="job-state '+(j.enabled?"enabled":"disabled")+'">'+(j.enabled?"Enabled":"Disabled")+'</span><div class="job-actions"><button data-run="'+j.id+'" class="secondary">Run now</button><button data-delete="'+j.id+'" class="danger">Delete</button></div></article>').join("") : '<p class="empty">No collection jobs configured yet.</p>';
    } catch(e) { $("jobs-list").innerHTML='<p class="empty">Could not load collection jobs.</p>'; showError(e.message); }
  }
  function escapeHtml(v) { return String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  async function loadView(view) { activeView=view; document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.view===view)); document.querySelectorAll(".view").forEach(s=>s.hidden=s.id!=="view-"+view); if(view==="current")await loadCurrent(); if(view==="forecast")await loadForecast(); if(view==="history")await loadHistory(); if(view==="jobs")await loadJobs(); }
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>loadView(b.dataset.view)));
  $("load-location").addEventListener("click",()=>{locationName=$("location").value.trim(); if(locationName)loadView(activeView);});
  $("location").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("suggestions").hidden=true; $("load-location").click();}});
  let searchTimer;
  $("location").addEventListener("input",()=>{clearTimeout(searchTimer); const q=$("location").value.trim(); if(q.length<2){$("suggestions").hidden=true;return;} searchTimer=setTimeout(async()=>{try{const d=await api("locations?"+new URLSearchParams({q,limit:8})); const items=d.items||[]; $("suggestions").innerHTML=items.map(x=>'<button type="button" data-location="'+escapeHtml(x.display_name)+'">'+escapeHtml(x.display_name)+'</button>').join(""); $("suggestions").hidden=!items.length; $("suggestions").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{$("location").value=b.dataset.location;locationName=b.dataset.location;$("suggestions").hidden=true;loadView(activeView);}));}catch(_){$("suggestions").hidden=true;}},250);});
  document.addEventListener("click",e=>{if(!e.target.closest(".search-wrap"))$("suggestions").hidden=true;});
  $("refresh").addEventListener("click",()=>{checkHealth();loadView(activeView);});
  $("history-limit").addEventListener("change",loadHistory);
  $("new-job").addEventListener("click",()=>{$("job-form").hidden=!$("job-form").hidden;});
  $("cancel-job").addEventListener("click",()=>{$("job-form").hidden=true;});
  $("job-form").addEventListener("submit",async e=>{e.preventDefault(); const f=new FormData(e.currentTarget); const payload=Object.fromEntries(f.entries()); payload.latitude=Number(payload.latitude);payload.longitude=Number(payload.longitude);payload.interval_minutes=Number(payload.interval_minutes);payload.enabled=f.has("enabled"); try{await api("jobs",{method:"POST",body:JSON.stringify(payload)});$("job-form").reset();$("job-form").hidden=true;await loadJobs();}catch(err){showError(err.message);}});
  $("jobs-list").addEventListener("click",async e=>{const run=e.target.dataset.run, del=e.target.dataset.delete;try{if(run){await api("jobs/"+run+"/run",{method:"POST",body:"{}"});await loadJobs();}if(del&&confirm("Delete this collection job?")){await api("jobs/"+del,{method:"DELETE"});await loadJobs();}}catch(err){showError(err.message);}});
  $("job-location").addEventListener("change",async()=>{try{const d=await api("locations?"+new URLSearchParams({q:$("job-location").value,limit:1}));const p=(d.items||[])[0];if(p){$("job-lat").value=p.latitude;$("job-lon").value=p.longitude;}}catch(_){}});
  async function initialize() {
    try {
      const config = await api("config");
      if (!locationName) locationName = config.default_location || "";
    } catch (_) {}
    if (!locationName) {
      showError("No default location is configured. Set CURRENT_LOCATION in weather_api.");
      return;
    }
    $("location").value = locationName;
    $("job-location").value = locationName;
    checkHealth();
    loadCurrent();
  }
  initialize();
  setInterval(checkHealth,60000);
})();
