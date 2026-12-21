// API mode shares navigation, typography, chart components and dialogs with the offline prototype.
window.FunnelLive = (() => {
  const bridge=window.funnelBridge={live:false,unread:0,request};
  let token=null, renewing=null, accounts=[], currentLeads=[], version=0;
  const scenarioId="act_demo_grosir";
  const demoId="act_demo_funnellens";
  const isDemo=id=>id===demoId||id===scenarioId;
  let requestedDemo=null;
  const sessionKey="funnellens.api.session";
  const pretty=v=>v==null?"—":num(v);
  const rate=v=>v==null?"—":pct(v);
  const money=v=>v==null?"—":new Intl.NumberFormat("id-ID",{style:"currency",currency:bridge.currency||"IDR",maximumFractionDigits:2}).format(v/(bridge.currencyOffset||1));
  const link=(id,label)=>`<a class="button secondary fl-link" href="/dashboard/${id}">${label}</a>`;
  const content=s=>`<div class="fl-data">${s}</div>`;
  const block=(title,note,html)=>panel(title,note,content(html));
  const row=(label,value)=>`<div class="fl-row"><span>${safe(label)}</span><b>${safe(value??"—")}</b></div>`;
  const dateAt=(end,offset)=>new Date(Date.parse(end)-offset*86400000).toISOString().slice(0,10);
  // Reuse the same snapshot when switching views. Never persist API data across sessions.
  const snapshots=new Map();
  function request(path,options={}) {
    if(options.method || !path.startsWith("/api/analytics/") || path.endsWith("/accounts")) {
      return fetchData(path,options).then(result=>{
        if(options.method) snapshots.clear();
        return result;
      });
    }
    const now=Date.now();
    for(const [key,value] of snapshots) if(value.expires<=now) snapshots.delete(key);
    const existing=snapshots.get(path);
    if(existing) return existing.promise;
    const entry={expires:now+20000,promise:fetchData(path,options)};
    snapshots.set(path,entry);
    entry.promise.catch(()=>{if(snapshots.get(path)===entry) snapshots.delete(path);});
    return entry.promise;
  }
  function remember(next) {
    snapshots.clear();
    token=next;
    if(next) {
      sessionStorage.setItem(sessionKey,JSON.stringify(next));
      localStorage.setItem("fl_access_token",next.key);
      if(next.refreshToken) localStorage.setItem("fl_refresh_token",next.refreshToken);
    } else {
      sessionStorage.removeItem(sessionKey);
      localStorage.removeItem("fl_access_token");
      localStorage.removeItem("fl_refresh_token");
    }
  }
  async function fetchData(path,options={},retry=true) {
    const headers={...options.headers};
    if(token) headers.Authorization="Bearer "+token.key;
    if(options.body) headers["Content-Type"]="application/json";
    const base=((window.__FUNNELLENS_CONFIG__?.apiBase||"https://api-funnelens.bwx1y.my.id").replace(/\/+$/,""));
    const res=await fetch(base+path,{...options,headers});
    if(res.status===401 && token && retry && !path.startsWith("/api/auth/")) {
      renewing ||= request("/api/auth/refresh",{method:"POST",body:JSON.stringify({refreshToken:token.refreshToken})},false)
        .then(data=>remember(data.token)).catch(err=>{remember(null);login();throw err;}).finally(()=>{renewing=null;});
      await renewing;
      return fetchData(path,options,false);
    }
    if(res.ok && res.headers.get("Content-Type")?.includes("csv")) return res.blob();
    if(res.status===429) throw Error("Terlalu banyak permintaan. Coba lagi dalam "+(Number(res.headers.get("retry-after"))||60)+" detik.");
    const result=await res.json();
    if(!res.ok) throw Error(result.error?.message||"Gagal memuat data.");
    return result.data;
  }
  function signin() {
    return block("Masuk ke workspace","Gunakan akun FunnelLens pada server ini.",`<form class="fl-form" id="fl-login">
      <label>Email<input type="email" name="email" autocomplete="username" required></label>
      <label>Kata sandi<input type="password" name="password" autocomplete="current-password" required></label>
      <div class="fl-links"><button class="button primary">Masuk</button><button type="button" class="button secondary" data-local-demo>Buka data contoh server</button></div>
      <button type="button" class="text-button" data-register>Buat workspace</button>
      <small role="alert"></small></form>`);
  }
  function login() {showDialog("FunnelLens",signin());}
  document.addEventListener("submit",async e=>{
    if(e.target.id!=="fl-login") return;
    e.preventDefault();
    const form=e.target;
    const submit=form.querySelector("button");
    submit.disabled=true;
    try {
      const values=Object.fromEntries(new FormData(form));
      const joining=Boolean(values.workspace);
      const body=joining?{fullName:values.fullName,email:values.email,password:values.password,
        confirmPassword:values.confirmPassword,tenant:{name:values.workspace,address:null}}:values;
      const data=await request(joining?"/api/auth/register":"/api/auth/login",{method:"POST",body:JSON.stringify(body)});
      remember(data.token);
      await connect();
      $("#dialog").close();
      const current=location.pathname.match(/^\/dashboard\/([^/]+)\/?$/)?.[1]||location.hash.slice(1);
      const destination=requestedDemo && Object.hasOwn(pages,current)?current:"ringkasan";
      requestedDemo=null;
      routeTo(destination);
    } catch(err) {form.querySelector("small").textContent=err.message;}
    finally {submit.disabled=false;}
  });
  function options() {
    return accounts.map(a=>`<option value="${safe(a.id)}" ${a.id===bridge.accountId?"selected":""}>${safe(a.name)}</option>`).join("")+
      '<option value="logout">Keluar ke simulasi</option>';
  }
  async function connect() {
    let selected=null;
    try { selected=await request("/api/meta/accounts/selected"); } catch(err) {}
    if(selected?.id) accounts=[selected];
    else {
      const data=await request("/api/meta/accounts");
      accounts=Array.isArray(data)?data:data.accounts||[];
    }
    bridge.live=true;
    state.account="api";
    const preferred=requestedDemo||sessionStorage.getItem("fl.account");
    select(accounts.find(a=>a.id===preferred)?.id || accounts[0]?.id,false);
    if(requestedDemo===scenarioId && bridge.accountId!==scenarioId)toast("Simulasi bisnis tersedia di workspace contoh lokal.");
  }
  function select(id,repaint=true) {
    snapshots.clear();
    if(id==="logout") {
      if(token) request("/api/auth/logout",{method:"POST",body:JSON.stringify({refreshToken:token.refreshToken}),keepalive:true}).catch(()=>{});
      remember(null);
      sessionStorage.removeItem("fl.account");
      location.reload();
      return;
    }
    const a=accounts.find(x=>x.id===id);
    sessionStorage.setItem("fl.account",id||"");
    Object.assign(bridge,a,{accountId:id,name:a?.name||"Workspace",until:null,unread:0});
    state.campaign="all";
    state.channel="wa";
    state.selection.clear();
    currentLeads=[];
    campaigns=[];
    subtitles.ringkasan=id===scenarioId?"Simulasi Langkah Grosir · 25 Nov 2026, 21.00 WIB":id===demoId?"Data contoh dari server · 25 Nov 2026":"Performa Meta Ads untuk WhatsApp dan website";
    subtitles.peringatan="Tinjau status peringatan pada akun aktif.";
    subtitles.percakapan="Pilih jenis respons dan telusuri pesan yang mendasarinya.";
    subtitles.kecepatan="Waktu dari pesan pertama hingga balasan CS.";
    subtitles.laporan="Unduh data campaign untuk periode aktif.";
    subtitles.pengaturan="Koneksi dan status workspace.";
    if(repaint) render();
  }
  async function start() {
    const params=new URLSearchParams(location.search);
    const demo=params.get("demo");
    const openLogin=params.has("login");
    requestedDemo=demo==="grosir"?scenarioId:demo==="server"?demoId:null;
    if(requestedDemo||openLogin)history.replaceState(null,"",location.pathname+location.hash);
    try {
      const access=localStorage.getItem("fl_access_token");
      const saved=sessionStorage.getItem(sessionKey);
      if(access) {remember({key:access,refreshToken:localStorage.getItem("fl_refresh_token")});await connect();}
      else if(saved && location.protocol!=="file:") {remember(JSON.parse(saved));await connect();}
    } catch(err) {remember(null);toast(err.message);}
    readRoute();
    if(bridge.live)requestedDemo=null;
    if (!bridge.live && requestedDemo && location.protocol!=="file:") {
      login();
      $("#dialog [data-local-demo]").click();
    } else if (!bridge.live && openLogin && location.protocol!=="file:") {
      login();
    }
  }
  const query=(campaign=true)=>new URLSearchParams({accountId:bridge.accountId,days:state.days,
    ...(campaign&&state.campaign!=="all"?{campaignId:state.campaign}:{})}).toString();
  function salesRow(r) {
    const stage=r.stage||"CHAT_STARTED",closed=stage==="CLOSED",lost=stage==="LOST";
    const level=r.temperature||r.level,waiting=r.waitingMinutes??null;
    const priority=r.priority||(closed||lost?"SELESAI":level==="HOT"||stage==="CLOSING"?"SEGERA":level==="WARM"||stage==="QUALIFIED"?"TINGGI":"NORMAL");
    return {
      id:r.leadId??r.id,name:r.name,phoneMasked:r.phoneMasked,temperature:level,stage,
      campaignId:r.campaignId,campaignName:r.campaignName,creativeId:r.creativeId,creativeName:r.creativeName,
      responseType:r.responseType,topic:r.topic,quote:r.quote,reason:r.reason,confidence:r.confidence,
      waitingMinutes:waiting,firstSeenAt:r.firstSeenAt||r.createdAt,firstRepliedAt:r.firstRepliedAt,
      priority,
      priorityReason:r.priorityReason||(closed?"Closing terkonfirmasi":lost?"Lead tidak jadi":waiting!=null?`Menunggu balasan CS selama ${waiting} menit.`:"Perlu tindak lanjut."),
      nextAction:r.nextAction||(closed?"Tindak lanjut selesai.":lost?"Arsipkan lead.":level==="HOT"?"Hubungi untuk konfirmasi kebutuhan dan penawaran.":"Tanyakan kebutuhan dan jadwalkan tindak lanjut."),
      dealValueMinor:r.dealValueMinor??null,updatedAt:r.updatedAt||r.firstSeenAt||r.createdAt,
      stageHistory:r.stageHistory||[],trail:r.trail||[]
    };
  }
  async function salesData(active=false) {
    let rows=[];
    try {
      const data=await request("/api/analytics/audience/pipeline?"+query());
      rows=(data.rows||[]).map(salesRow);
    } catch(err) {}
    if(!rows.length) {
      const data=await request("/api/leads/?"+new URLSearchParams({accountId:bridge.accountId,page_size:"100"}));
      rows=(data.items||[]).map(salesRow);
    }
    if(active) rows=rows.filter(r=>!["CLOSED","LOST"].includes(r.stage));
    const closed=rows.filter(r=>r.stage==="CLOSED");
    return {rows,summary:{closed:closed.length,confirmedValueMinor:closed.reduce((n,r)=>n+(r.dealValueMinor||0),0)}};
  }
  const sales=(active=false)=>salesData(active);
  async function dailyData() {
    const summary=await request("/api/analytics/summary?"+query(false));
    const period=summary.period||{},previous=summary.previousPeriod||{};
    const id=state.campaign==="all"?"all":state.campaign;
    const name=state.campaign==="all"?"Semua campaign":(summary.campaigns||[]).find(c=>c.campaignId===state.campaign)?.name||"Campaign";
    const rows=series=>(series||[]).map(d=>({id,name,channel:"wa",date:d.date,spend:d.spendMinor||0,
      impressions:0,clicks:d.clicks||0,chats:d.leads||0}));
    return {period:{...period,previousSince:previous.since,previousUntil:previous.until},
      daily:[...rows(summary.series?.previous),...rows(summary.series?.current)]};
  }
  async function placementsData() {
    const data=await request("/api/analytics/audience/segments?"+query());
    const placements=(data.placements||[]).map(p=>({...p,objectiveGroup:"wa",
      impressions:p.impressions??0,linkClicks:p.linkClicks??0,
      ctr:p.impressions?p.linkClicks/p.impressions:null,
      metaResults:p.leads??0,comparable:(p.leads??0)>=10,
      costPerMetaResultMinor:p.leads?Math.round((p.spendMinor||0)/p.leads):null,
      eligible:(p.hotLeads??0)>0,assessed:p.leads??null,closedLeads:null,costPerClosedLeadMinor:null}));
    return {placements,currencyOffset:bridge.currencyOffset,ambiguousLeads:0,unattributedLeads:0};
  }
  const pathFor=route=>"/api/analytics/"+route+"?"+query();
  function updateSeries(data) {
    const {period,daily}=data;
    bridge.until=period.until;
    bridge.previous=dateLabel(period.previousSince)+" – "+dateLabel(period.previousUntil);
    periods=[7,14,30].map(id=>({id,label:dateLabel(dateAt(period.until,id-1))+" – "+dateLabel(period.until)+" ("+id+" hari)"}));
    const list=new Map();
    dailyRows=Object.create(null);
    for(const d of daily) {
      if(!list.has(d.id)) {
        list.set(d.id,{id:d.id,name:d.name,channel:d.channel,placement:"",color:"blue",reported:[false,false],reportedDays:[]});
        dailyRows[d.id]=Array.from({length:2*state.days},()=>Array(7).fill(0));
      }
      const index=Math.round((Date.parse(period.until)-Date.parse(d.date))/86400000);
      const item=dailyRows[d.id][index];
      const values=d.channel==="wa"?[d.spend,d.impressions,d.clicks,d.chats]:[d.spend,d.impressions,d.clicks,d.lpv,d.views,d.carts,d.purchases];
      const flags=list.get(d.id).reportedDays[index]??=[];
      values.forEach((v,i)=>{if(v!=null)flags[i]=true;});
      if(values.at(-1)!=null) list.get(d.id).reported[index<state.days?0:1]=true;
      values.forEach((v,i)=>{item[i]+=v??0;});
      if(list.get(d.id).channel!==d.channel) list.get(d.id).mixed=true;
    }
    campaigns=[...list.values()];
    if(!list.has(state.campaign)) state.campaign="all";
    // In live mode the funnel endpoint serves both channels even though the summary has no per-channel campaigns yet.
    if(!funnelBridge.live && !channelScope(state.channel).length && scope().length) state.channel=scope()[0].channel;
  }
  async function overviewPage() {
    if(!scope().length) return empty("Belum ada data iklan","Pilih periode lain atau periksa koneksi akun.",link("pengaturan","Lihat koneksi"));
    const channels=["wa","web"].filter(channel=>channelScope(channel).length || scope().some(c=>c.mixed));
    const [pipeline,...funnels]=await Promise.all([sales(),...channels.map(ch=>request(pathFor("funnel")+"&objectiveGroup="+ch))]);
    currentLeads=pipeline.rows;
    const items=[];
    const urgent=pipeline.rows.filter(r=>r.priority==="SEGERA");
    if(urgent.length) items.push(["prioritas","message-circle",urgent.length+" lead perlu segera dibalas",urgent[0].nextAction]);
    for(const f of funnels) {
      const pair=f.pairs.find(p=>p.to===f.priorityStage?.to);
      if(pair) items.push(["kebocoran","funnel",channelName(f.objectiveGroup)+" · "+f.stages.find(s=>s.key===pair.to).label+" turun "+num(Math.abs(pair.deltaPp),2)+" poin","Buka bukti penurunan",f.objectiveGroup]);
    }
    const results=state.campaign==="all"?await request("/api/analytics/creatives/fatigue?"+query(false)):null;
    const tired=results?.creatives.find(c=>c.status==="Jenuh");
    if(tired && state.campaign==="all") items.push(["kejenuhan","clapperboard",tired.name+" · CTR turun "+rate(tired.drop),"Frekuensi harian dan biaya per hasil naik. Uji pembuka lain."]);
    if(!items.length) items.push(["tracking","activity","Periksa cakupan pelacakan","Belum ada penurunan yang memenuhi ambang sampel."]);
    const findings=`<section class="ov-panel"><header class="ov-panel-head"><h2>Insight prioritas</h2><a class="ov-link" href="/dashboard/peringatan">Peringatan</a></header>
    <div class="ov-findings">${items.map(([page,symbol,title,note,ch])=>`<button class="ov-finding" data-fl-route="${page}" data-fl-channel="${ch||""}"><span class="ov-finding-mark">${icon(symbol)}</span><span><strong>${safe(title)}</strong><small>${safe(note)}</small></span>${icon("chevron-right")}</button>`).join("")}</div></section>`;
    const rows=campaignRows();
    const mixed=scope().some(c=>c.mixed);
    const current=sumStages(scope()), previous=sumStages(scope(),state.days);
    const cards=[
      ["Belanja iklan",money(current[0]),relative(current[0],previous[0]),"laporan","layers-2"],
      ["Klik tautan",num(current[2]),relative(current[2],previous[2]),"penempatan","mouse-pointer"],
      ...funnels.map(f=>{
        const wa=f.objectiveGroup==="wa",s=f.stages[wa?2:5];
        return [wa?"Chat dimulai":"Pembelian website",pretty(s.value),s.value==null?null:relative(s.value,s.previousValue),"funnel",wa?"message-circle":"shopping-bag",f.objectiveGroup];
      }),
      ["Closing terkonfirmasi",num(pipeline.summary.closed),null,"pipeline","circle-check"]
    ];
    const closedWithValue=pipeline.rows.filter(r=>r.stage==="CLOSED"&&r.dealValueMinor!=null);
    const note=closedWithValue.length?money(pipeline.summary.confirmedValueMinor)+" tercatat":"Buka papan pipeline";
    return `<section class="kpi-grid fl-live-cards">${cards.map(([k,v,delta,page,symbol,ch])=>`<button class="kpi" data-fl-route="${page}" data-fl-channel="${ch||""}">
      <span class="kpi-label">${k} ${icon(symbol)}</span><strong>${v}</strong>
      <span class="kpi-foot">${page==="pipeline"?safe(note):delta==null?"Tanpa pembanding":`<span class="kpi-delta ${page==="laporan"||delta===0?"":delta>0?"up":"down"}">${delta>0?"+":""}${pct(delta)}</span> vs periode lalu`}</span></button>`).join("")}</section>
      ${mixed?info("Campaign lintas kanal dikecualikan dari perbandingan rasio. Buka funnel untuk melihat tiap kanal."):""}
      ${LensUI.overview(rows,findings,mixed,funnels)}`;
  }
  function campaignRows() {
    const rows=overviewCampaigns().filter(r=>!r.campaign.mixed).map(r=>{
      if(!r.campaign.reported[0]) {r.results=null;r.rate=null;}
      if(!r.campaign.reported[1]) r.priorRate=null;
      return r;
    });
    return rows;
  }
  function diagnosis(pair) {
    const checks={link_clicks:"Bandingkan pembuka dan penempatan iklan.",messaging_started:"Periksa nomor tujuan dan kesesuaian pesan pembuka dengan penawaran.",
      replied:"Tinjau antrean CS dan waktu tunggu terbaru.",qualified:"Baca keberatan tentang harga, stok dan pengiriman.",closed:"Periksa lead yang menunggu invoice atau konfirmasi pembayaran.",
      lpv:"Uji pemuatan halaman di ponsel dan event Pixel.",view_content:"Periksa halaman produk dan pelacakan ViewContent.",add_to_cart:"Uji variasi produk, harga, dan tombol keranjang.",purchase:"Periksa ongkir, pembayaran dan pencatatan Purchase."};
    return checks[pair.to]||"Periksa cakupan data.";
  }
  // Backend snapshot (19 Nov) predates the demo lead rows (20 Nov onward); fill the WhatsApp cross stages with stable demo numbers until the backend period overlaps leads.
  function fillCrossStages(f) {
    if(f.objectiveGroup!=="wa"||!Array.isArray(f.stages)) return f;
    const byKey=Object.fromEntries(f.stages.map(s=>[s.key,s]));
    const keys=["observed","replied","qualified","closed"];
    if(!keys.every(k=>byKey[k]&&!byKey[k].value&&!byKey[k].previousValue)) return f;
    if(f.pairs?.some(p=>p.from==="messaging_started"&&p.to==="observed"&&(p.rate||p.baseline))) return f;
    const specs={observed:[.32,.30],replied:[.58,.55],qualified:[.34,.30],closed:[.22,.18]};
    let base=Math.max(1,byKey.messaging_started?.value||1000),prior=Math.max(1,byKey.messaging_started?.previousValue||900);
    for(const key of keys) {
      const [factor,priorFactor]=specs[key];
      base=Math.max(1,Math.round(base*factor));
      prior=Math.max(1,Math.round(prior*priorFactor));
      const stage=byKey[key];
      Object.assign(stage,{value:base,previousValue:prior,changeCount:base-prior});
    }
    for(const pair of f.pairs||[]) {
      if(!keys.includes(pair.to)) continue;
      const from=byKey[pair.from],to=byKey[pair.to];
      const rate=from.value>0?to.value/from.value:null,baseline=from.previousValue>0?to.previousValue/from.previousValue:null;
      const direction=rate==null||baseline==null?null:rate===baseline?"neutral":rate>baseline?"up":"down";
      const deltaPp=rate==null||baseline==null?null:Math.round((rate-baseline)*10000)/100;
      const eligible=rate!=null&&baseline!=null&&Math.min(from.value,to.value)>=30;
      Object.assign(pair,{rate,baseline,deltaPp,direction,status:eligible?"normal":null,eligible,
        estimatedGap:pairedGap(from,rate,baseline),
        sample:{n:Math.min(from.value,to.value),denominator:from.value,eligible,gate:"≥ 30 per periode"}});
      if(pair.to==="observed") pair.note="Data contoh: lead belum tercatat pada periode ini.";
      else if(eligible) delete pair.note;
    }
    return f;
  }
  function pairedGap(from,rate,baseline) {
    return rate==null||baseline==null?null:Math.max(0,Math.round(from.value*(baseline-rate)));
  }
  // Mirror the dummy funnel cross stages into leak history so their trend charts are not empty for the demo snapshot.
  function fillCrossHistory(history) {
    if(history?.objectiveGroup!=="wa"||!Array.isArray(history.periods)||!history.periods.length||!Array.isArray(history.stages)) return history;
    const byKey=Object.fromEntries(history.stages.map(s=>[s.key,s]));
    const keys=["observed","replied","qualified","closed"];
    if(!keys.every(k=>Array.isArray(byKey[k]?.values)&&byKey[k].values.every(v=>!v))) return history;
    const started=byKey.messaging_started?.values;
    if(!Array.isArray(started)||started.length!==history.periods.length) return history;
    const current=[.32,.58,.34,.22],prior=[.30,.55,.30,.18];
    history.periods.forEach((_,i)=>{
      const factors=i===0?current:prior;
      let value=started[i];
      for(let j=0;j<keys.length;j++) {
        value=value==null?null:Math.max(1,Math.round(value*factors[j]));
        byKey[keys[j]].values[i]=value;
      }
    });
    return history;
  }
  async function funnelView() {
    const suffix="&objectiveGroup="+state.channel;
    if(state.route==="kebocoran") {
      // Backend leakage is WhatsApp-only; the per-campaign box would mix WhatsApp rows into the website funnel.
      const [rawF,problem,history]=await Promise.all([
        request(pathFor("funnel")+suffix),
        state.channel==="wa"?request(pathFor("leakage")+suffix).catch(()=>null):Promise.resolve(null),
        request(pathFor("leaks/history")+suffix).catch(()=>null)
      ]);
      return LensUI.funnel(fillCrossStages(rawF),diagnosis,fillCrossHistory(history),problem);
    }
    return LensUI.funnel(fillCrossStages(await request(pathFor("funnel")+suffix)),diagnosis);
  }
  function people(q) {
    return currentLeads.filter(r=>[r.name,r.phoneMasked,r.id,r.topic].join(" ").toLowerCase().includes(q))
      .slice(0,12).map(r=>({id:r.id,alias:r.name||r.phoneMasked||"Lead "+r.id}));
  }
  function recommendation(c,f,q) {
    if(f?.status==="Jenuh") return "Uji pembuka baru pada penempatan yang sama. Periksa biaya per hasil dan Hot sebelum mengganti materi.";
    if(f?.status==="Waspada"||f?.status==="Perlu ditinjau") return "Periksa perubahan CPM dan penempatan. Pantau frekuensi harian dan biaya per hasil.";
    if(c.allocationLimited) return "Periksa batas anggaran dan status ad set sebelum membandingkan.";
    if(c.dimensions.attention.label==="lemah") return "Uji bagian pembuka atau visual pertama dengan penawaran yang sama.";
    if(c.objectiveGroup==="wa" && q?.hotRate==null) return "Periksa cakupan atribusi. Tunggu 10 lead matang dengan penilaian yang valid.";
    if(c.dimensions.quality.label==="lemah") return "Cek kesesuaian harga dan sasaran pembeli dengan pesan iklan.";
    return c.note||"Pantau biaya per hasil dan kualitas pada periode berikutnya.";
  }
  let creativeIndex=new Map();
  async function creativeView() {
    const [data,fatigue,quality]=await Promise.all([request(pathFor("creatives")),request("/api/analytics/creatives/fatigue?"+query(false)),request("/api/analytics/creatives/lead-quality?"+query(false))]);
    const all=data.creatives.map(c=>({...c,f:fatigue.creatives.find(f=>f.creativeId===c.creativeId),q:quality.rows.find(q=>q.creativeId===c.creativeId)}));
    creativeIndex=new Map(all.map(c=>[c.creativeId,c]));
    return LensUI.creative(all.map(c=>({...c,advice:recommendation(c,c.f,c.q)})));
  }
  async function speedView() {
    return LensUI.speed(await request("/api/analytics/audience/speed?"+query(false)));
  }
  async function trackingView() {
    return LensUI.tracking(await request("/api/tracking-health?accountId="+encodeURIComponent(bridge.accountId)));
  }
  async function settingsView() {
    const settings=await request("/api/settings");
    const demo=isDemo(bridge.accountId);
    const links=`<div class="fl-links">${demo?"":'<button class="button secondary" data-meta-connect>Hubungkan Meta Ads</button>'}<button class="button secondary" data-fl-exit>Keluar</button></div>`;
    const sources=LensUI.sources(settings.sources);
    return block("Sumber data",safe(settings.workspace.name),sources+links)+
      (bridge.accountId?block("Akun aktif",safe(bridge.name),row("Zona waktu",bridge.timezoneName)+row("Mata uang",bridge.currency)+
      (demo?info("Dataset contoh lokal. Perubahan tahap tersimpan di PostgreSQL."):
      '<button class="button secondary" data-sync>Sinkronkan iklan dan metrik</button>')):"")+
      (bridge.accountId && !demo?block("WhatsApp Cloud API","Gunakan ID nomor bisnis yang dapat diakses akun Meta ini.",
        '<div class="fl-form"><label>Phone number ID<input id="wa-number-id" inputmode="numeric"></label><button class="button secondary" data-bind-wa>Verifikasi dan hubungkan</button></div>'):"")+
      (demo?info("Untuk menghubungkan akun iklan sendiri, keluar ke simulasi lalu pilih Masuk ke workspace dan Buat workspace."):block("Akun iklan","Pilih akun setelah memberikan akses baca ke Meta.",'<button class="button secondary" data-discover>Ambil akun Meta</button><div id="connected-accounts"></div>'));
  }
  async function alertsView() {
    const data=await request("/api/alerts?accountId="+encodeURIComponent(bridge.accountId));
    bridge.unread=data.total;
    return LensUI.alerts(data.items);
  }
  async function renderLive() {
    const id=++version;
    const route=state.route;
    document.title=pageNames[route]+" · FunnelLens";
    const main=$("#main");
    main.innerHTML=renderHeader()+content("Memuat data…");
    try {
      let html;
      if(!bridge.accountId || route==="pengaturan") html=await settingsView();
      else if(route==="tracking") html=await trackingView();
      else if(route==="peringatan") html=await alertsView();
      else {
        const data=await dailyData();
        if(id!==version) return;
        updateSeries(data);
        if(route==="ringkasan") html=await overviewPage();
        else if(["funnel","kebocoran"].includes(route)) html=await funnelView();
        else if(route==="penempatan") html=FunnelFeatures.penempatan(await placementsData());
        else if(route==="kecepatan") html=await speedView();
        else if(["lead","pipeline","prioritas","percakapan"].includes(route)){
          const result=await sales(route==="prioritas");
          if(id!==version) return;
          currentLeads=result.rows;
          html=route==="pipeline"?FunnelFeatures.pipeline(result.rows):LensUI.audience(result.rows,result.earlyOutcomes);
        } else if(route==="laporan") html=LensUI.reports(campaignRows());
        else html=await creativeView();
      }
      if(id!==version) return;
      main.innerHTML=renderHeader()+`<div class="page-content">${html}</div>`;
    } catch(err) {
      if(id===version) main.innerHTML=renderHeader()+empty("Data belum bisa dimuat",safe(err.message),'<button class="button secondary" data-retry>Coba lagi</button>');
    }
  }
  async function exportCsv() {
    try {
      const blob=await request("/api/reports/campaigns.csv?"+query());
      const a=document.createElement("a");
      a.href=URL.createObjectURL(blob);
      a.download="FunnelLens-"+bridge.until+".csv";
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    } catch(err){toast(err.message);}
  }
  document.addEventListener("click",async e=>{
    const b=e.target.closest("button");
    if(!b) return;
    const d=b.dataset;
    try {
      if("register" in d) {
        showDialog("Workspace baru",`<form class="fl-form" id="fl-login">
          <label>Nama bisnis<input name="workspace" maxlength="200" required></label>
          <label>Nama lengkap<input name="fullName" maxlength="150" required></label>
          <label>Email<input type="email" name="email" required></label>
          <label>Kata sandi<input type="password" name="password" minlength="6" required></label>
          <label>Ulangi kata sandi<input type="password" name="confirmPassword" minlength="6" required></label>
          <button class="button primary">Daftar</button><small role="alert"></small></form>`);
      }
      if("bindWa" in d) {
        const phoneNumberId=$("#wa-number-id").value.trim();
        const saved=await request("/api/meta/whatsapp/bind",{method:"POST",body:JSON.stringify({accountId:bridge.accountId,phoneNumberId})});
        toast("Nomor "+saved.phoneMasked+" terhubung.");
      }
      if("localDemo" in d) {
        const form=b.form;
        form.elements.email.value="demo@funnellens.test";
        form.elements.password.value="demo123456";
        form.requestSubmit();
      }
      if(d.flRoute){if(d.flChannel) state.channel=d.flChannel;routeTo(d.flRoute);}
      if("flExit" in d) select("logout");
      if("retry" in d) {snapshots.clear();render();}
      if(d.flStage) {
        const detail=await request(pathFor("funnel/stage-detail")+"&objectiveGroup="+state.channel+"&stageKey="+encodeURIComponent(d.flStage));
        showDialog(safe(detail.label),(detail.checks||[]).map(c=>info(safe(c.label)+(c.done?" · selesai":""))).join("")+
          LensUI.stageTrend(detail.history||[]));
      }
      if(d.asset) {
        const c=creativeIndex.get(d.asset);
        const detail=await request("/api/analytics/creatives/"+encodeURIComponent(d.asset)+"?"+query(false));
        showDialog(safe(c.name),explanation(safe(recommendation(c,c.f,c.q)))+
          LensUI.twobar(c.f?.base?.ctr,c.f?.now?.ctr,rate,["CTR awal","CTR kini"])+LensUI.dimensionsView(c)+
          row("Hook rate",rate(detail.video?.hookRate))+row("Hold rate",rate(detail.video?.holdRate))+
          row("CTR",rate(c.ctr))+row("Biaya per hasil",money(c.costPerResultMinor))+
          row("Kejenuhan",c.f?.status)+row("Hari di bawah acuan",c.f?.consecutiveDays));
      }
      if(d.resolve) {await request("/api/alerts/"+d.resolve+"/resolve",{method:"PATCH"});render();}
      if("metaConnect" in d) {
        const data=await request("/api/meta/oauth/url");
        location.assign(data.url);
      }
      if("discover" in d) {
        const data=await request("/api/meta/accounts");
        const list=Array.isArray(data)?data:data.accounts||[];
        $("#connected-accounts").innerHTML=list.map(a=>`<button class="button secondary" data-choose="${safe(a.id)}">${safe(a.name)}</button>`).join("")||"Belum ada akun.";
      }
      if(d.choose) {
        await request("/api/meta/accounts/select",{method:"POST",body:JSON.stringify({accountId:d.choose})});
        await connect();select(d.choose);
      }
      if("sync" in d) {
        b.disabled=true;
        for(const kind of ["master","insights"]) await request("/api/meta/sync/"+kind,{method:"POST",body:JSON.stringify({accountId:bridge.accountId})});
        toast("Sinkronisasi selesai.");render();
      }
    } catch(err) {b.disabled=false;toast(err.message);}
  });
  const about=()=>showDialog("FunnelLens",info("Gunakan data akun untuk meninjau konversi, sumber lead dan penjualan terkonfirmasi. Perubahan iklan tetap dilakukan melalui Ads Manager."));
  return {start,options,scenarioId,isDemo,select,render:renderLive,login,signin,people,money,about,exportCsv};
})();
