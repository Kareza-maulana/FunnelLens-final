// Shared, dependency-free visual components. Only the view state changes on local filters.
window.LensUI = (() => {
  const live = () => window.funnelBridge?.live;
  const count = v => v == null ? "—" : num(v);
  const rate = v => v == null ? "—" : formatStageRate(v,true);
  const cash = v => v == null ? "—" : money(v);
  const points = v => v == null ? "—" : (v>0?"+":"")+num(v,2)+" poin";
  const shade = v => v>0?"green":v<0?"orange":"neutral";
  const width = v => Math.min(100,Math.max(0,Number.isFinite(v)?v*100:0));
  const colors = ["#326eae","#168187","#7364aa","#d29033","#c15b46","#6086a6","#5f9776"];
  const rail = (part,tone=colors[0]) => `<span class="vi-rail" aria-hidden="true"><i style="width:${width(part)}%;background:${tone}"></i></span>`;
  const ring = (part,value,label,tone=colors[0]) => `<div class="vi-ring" style="--arc:${width(part)}%;--paint:${tone}"><div><strong>${safe(value)}</strong><small>${safe(label)}</small></div></div>`;
  const head = (title,note="",extra="") => `<div class="vi-head"><div><h2>${safe(title)}</h2>${note?`<p>${safe(note)}</p>`:""}</div>${extra}</div>`;
  const box = (html,cls="") => `<section class="vi-box ${cls}">${html}</section>`;
  const grid = (html,cls="") => `<div class="vi-grid ${cls}">${html}</div>`;
  const pair = (a,b,cls="") => `<div class="vi-duo ${cls}">${a}${b}</div>`;
  const go = (route,title) => `<a class="vi-link" href="/dashboard/${route}">${safe(title)} ${icon("chevron-right")}</a>`;
  const tip = (title,copy,cta="",tone="blue",symbol="zap") => `<div class="vi-tip ${tone}"><span class="glyph ${tone}">${icon(symbol)}</span><div><strong>${safe(title)}</strong><p>${safe(copy)}</p></div>${cta}</div>`;
  const stats = items => `<div class="vi-stats">${items.map(([label,value,note])=>`<div><small>${safe(label)}</small><strong>${safe(value)}</strong>${note?`<small>${safe(note)}</small>`:""}</div>`).join("")}</div>`;
  const group = (key,selected,options,label="Pilih metrik") => `<div class="vi-tabs" role="group" aria-label="${safe(label)}">${options.map(([v,t])=>`<button type="button" data-vkey="${key}" data-vval="${safe(v)}" aria-pressed="${String(v)===String(selected)}">${safe(t)}</button>`).join("")}</div>`;
  const picker = (key,selected,options,label) => `<label class="select-control"><span class="sr">${safe(label)}</span><select data-vkey="${key}">${options.map(([v,t])=>`<option value="${safe(v)}" ${String(v)===String(selected)?"selected":""}>${safe(t)}</option>`).join("")}</select>${icon("chevron-down")}</label>`;
  const drawers = new Map();
  let uid=0;
  // Release view state (including lead rows) as soon as its section is removed.
  new MutationObserver(()=>{
    for(const id of drawers.keys()) if(!document.getElementById(id)) drawers.delete(id);
    const active=document.querySelector(".page-tabs [aria-current]");
    if(active && active.parentElement.scrollWidth>active.parentElement.clientWidth) {
      const tabs=active.parentElement;
      tabs.scrollLeft=active.offsetLeft-tabs.offsetLeft-(tabs.clientWidth-active.offsetWidth)/2;
    }
  }).observe(document.getElementById("main"),{childList:true});
  function widget(model,draw) {
    const id="vi-"+(++uid);
    drawers.set(id,{model,draw});
    return `<div class="vi-widget" id="${id}">${draw(model)}</div>`;
  }
  function update(control) {
    const root=control.closest(".vi-widget"), view=drawers.get(root?.id);
    if(!view) return;
    const {vkey,vval}=control.dataset;
    const value=vval??control.value;
    if(control.dataset.toggle!==undefined) {
      const set=view.model[vkey];
      if(set.has(value)) set.delete(value); else set.add(value);
    } else view.model[vkey]=value;
    if(vkey!=="page") view.model.page=0;
    root.innerHTML=view.draw(view.model);
    const replacement=Array.from(root.querySelectorAll("[data-vkey]")).find(el=>el.dataset.vkey===vkey&&el.dataset.vval===vval);
    replacement?.focus({preventScroll:true});
    if(window.innerWidth<=720 && (vkey==="stage"||vkey==="pick")) {
      root.querySelector(".vi-detail")?.scrollIntoView({block:"nearest"});
    }
    if(vkey==="page") root.querySelector(".vi-results")?.scrollIntoView({block:"start"});
  }
  document.addEventListener("click",event=>{
    const b=event.target.closest("button[data-vkey]");
    if(b) update(b);
    const path=event.target.closest("[data-vi-path]");
    if(path) state.channel=path.dataset.viPath;
    const c=event.target.closest("[data-vi-campaign]");
    if(c && $("#campaign")) {
      $("#campaign").value=c.dataset.viCampaign;
      $("#campaign").dispatchEvent(new Event("change",{bubbles:true}));
    }
  });
  document.addEventListener("change",event=>{
    if(event.target.matches("select[data-vkey]")) update(event.target);
  });
  document.addEventListener("input",event=>{
    if(event.target.matches("input[data-vkey]") && !event.isComposing) {
      const pos=event.target.selectionStart;
      update(event.target);
      document.activeElement?.setSelectionRange?.(pos,pos);
    }
  });

  function trend(values,prior,labels,format,priorLabels=[]) {
    const valid=values.concat(prior).filter(Number.isFinite);
    if(!valid.length) return info("Belum ada data tren.");
    const peak=Math.max(1,...valid);
    const x=i=>4+492*i/Math.max(1,values.length-1);
    const y=v=>125-v/peak*114;
    const segments=series=>series.map((v,i)=>v==null?"":(i===0||series[i-1]==null?"M":"L")+x(i)+" "+y(v)).join(" ");
    const detail=i=>`${labels[i]} · ${format(values[i])}${prior.length?"   /   "+(priorLabels[i]||"Sebelumnya")+" · "+format(prior[i]):""}`;
    const end=values.length-1;
    return `<div class="vi-trend">
      <output>${safe(detail(end))}</output>
      <div class="vi-plot">
        <svg viewBox="0 0 500 132" preserveAspectRatio="none" aria-hidden="true">
          ${[11,49,87,125].map(h=>`<path d="M0 ${h}H500" stroke="#dce7f1"/>`).join("")}
          ${values.every(Number.isFinite)?`<path d="${segments(values)} L${x(end)} 125 L4 125Z" fill="#dcecfb"/>`:""}
          ${[prior,values].map((series,i)=>`<path d="${segments(series)}" fill="none" stroke="${i?colors[0]:"#83a6c8"}" stroke-width="${i?2.6:2}" stroke-dasharray="${i?"none":"5 4"}" vector-effect="non-scaling-stroke"/>`).join("")}
        </svg>
        ${values.map((v,i)=>`<button type="button" data-point="${safe(detail(i))}" aria-label="${safe(detail(i))}" class="${i===end?"on":""}" style="left:${x(i)/5}%;width:${Math.min(100/values.length,100/Math.max(1,end))}%;--y:${v==null?100:y(v)/1.32}%">${v==null?"":'<i></i>'}</button>`).join("")}
      </div><div class="vi-dates"><span>${safe(labels[0])}</span><span>${safe(labels[end])}</span></div></div>`;
  }
  function point(e){
    const b=e.target.closest("[data-point]");
    if(!b)return;
    const chart=b.closest(".vi-trend");
    chart.querySelector("output").textContent=b.dataset.point;
    chart.querySelector(".on")?.classList.remove("on");b.classList.add("on");
  }
  for(const event of ["pointerover","focusin","click"]) document.addEventListener(event,point);
  function timeChart() {
    const metrics=[["2","Klik"],["0","Belanja"],["1","Tayangan"]];
    const end=live()?funnelBridge.until:"2026-11-19";
    return widget({metric:"2"},({metric})=>{
      const fmt=metric==="0"?cash:count;
      const campaigns=scope();
      const series=Array.from({length:state.days*2},(_,i)=>{
        if(!campaigns.length || (live()&&!campaigns.some(c=>c.reportedDays[i]?.[metric]))) return null;
        return campaigns.reduce((n,c)=>n+(dailyRows[c.id][i]?.[metric]??0),0);
      });
      const dates=series.map((_,i)=>dateLabel(new Date(Date.parse(end)-i*864e5).toISOString().slice(0,10)));
      const current=series.slice(0,state.days).reverse(),before=series.slice(state.days).reverse();
      const sum=arr=>arr.some(Number.isFinite)?arr.reduce((a,b)=>a+(b??0),0):null;
      const partial=series.includes(null);
      const change=partial?null:relative(sum(current),sum(before));
      return box(head("Tren harian",partial?"Data belum lengkap. Garis putus-putus menunjukkan periode lalu.":"Garis putus-putus menunjukkan periode lalu.",group("metric",metric,metrics))+
        `<div class="vi-total">${fmt(sum(current))} ${change==null?"":chip((change>0?"+":"")+pct(change),metric==="0"?"blue":shade(change))}</div>`+
        trend(current,before,dates.slice(0,state.days).reverse(),fmt,dates.slice(state.days).reverse()));
    });
  }
  function allocation(rows) {
    if(!rows.length) return info("Pilih campaign dengan satu jalur penjualan untuk melihat hasilnya.");
    return widget({metric:"spend"},({metric})=>{
      const sum=rows.reduce((n,r)=>n+r[metric],0);
      return box(head("Distribusi campaign","Pilih campaign untuk memfilter halaman.",group("metric",metric,[["spend","Belanja"],["clicks","Klik"]]))+
        `<div class="vi-stackbar" aria-hidden="true">${rows.map((r,i)=>`<i style="width:${width(r[metric]/sum)}%;background:${colors[i%7]}"></i>`).join("")}</div>
        <div class="vi-campaigns">${rows.map(({campaign:c,clicks,spend,results,rate:r,priorRate},i)=>`<button class="vi-campaign" data-vi-campaign="${safe(state.campaign==="all"?c.id:"all")}">
          <span class="vi-dot" style="background:${colors[i%7]}"></span>
          <span><strong>${safe(c.name)}</strong><small>${cash(spend)} · ${count(clicks)} klik</small></span>
          <span><strong>${count(results)} ${c.channel==="web"?"pembelian":"chat"}</strong><small>Konversi ${rate(r)} · lalu ${rate(priorRate)}</small></span>${icon("chevron-right")}</button>`).join("")}</div>`);
    });
  }
  function overview(rows,findings,mixed=false,funnels) {
    const conversions=widget({view:"path"},({view})=>box(
      head("Konversi", "",group("view",view,[["path","Per jalur"],["campaign","Per campaign"]]))+
      (view==="path"?mixed?info("Pilih satu jalur di funnel untuk memisahkan campaign campuran.")+go("funnel","Pisahkan kanal"):funnelConversionPanel(funnels):
        rows.length?rows.map(r=>`<div class="vi-compare"><div class="vi-row"><strong>${safe(r.campaign.name)}</strong><small>Klik → ${r.campaign.channel==="wa"?"chat":"pembelian"}</small></div>${twobar(r.priorRate,r.rate,rate)}</div>`).join(""):info("Belum ada campaign dengan satu jalur.")),"vi-conversions"));
    return pair(timeChart(),findings,"vi-wide vi-hero")+pair(allocation(rows),conversions,"vi-wide");
  }
  function reports(rows){
    return tip("Laporan "+selectedPeriod().label,"Periksa tren dan pembagian belanja sebelum mengunduh data campaign.",button("Unduh CSV","download","download","primary"),"blue","file-chart-column")+
      pair(timeChart(),allocation(rows),"vi-even");
  }


  function funnel(f,diagnosis,history,problem) {
    const stages=f.stages.map((s,i)=>({...s,p:f.pairs[i-1]}));
    const priority=stages.find(s=>s.key===f.priorityStage?.to);
    const observed=stages.find(s=>s.key==="observed");
    const last=stages.at(-1);
    const focusLabel={link_clicks:"Rasio klik tautan",messaging_started:"Rasio klik ke chat",lpv:"Rasio klik ke halaman",view_content:"Rasio halaman ke lihat produk",add_to_cart:"Rasio lihat produk ke keranjang",replied:"Rasio balasan CS",closed:"Rasio closing",purchase:"Konversi keranjang ke pembelian"};
    const lead=priority ? tip((focusLabel[priority.key]||"Konversi ke "+priority.label)+" turun "+num(Math.abs(priority.p.deltaPp),2)+" poin persentase",
      "Dari "+rate(priority.p.baseline)+" menjadi "+rate(priority.p.rate)+". "+diagnosis(priority.p),
      go(state.channel==="wa"?"prioritas":"tracking","Periksa sekarang"),"orange","triangle-alert"):
      tip(f.note?.includes("tracking")?"Periksa tracking sebelum menilai penurunan":"Belum ada kebocoran yang bisa dipastikan",
        f.note||"Pilih tahap untuk melihat perubahan dan kecukupan data.",go("tracking","Lihat tracking"),"blue","activity");
    const chart=widget({stage:priority?.key||stages[2]?.key||last.key},({stage})=>{
      const idx=stages.findIndex(s=>s.key===stage);
      const current=stages[idx],p=current.p;
      const cross=stage==="observed";
      const title=idx?stages[idx-1].label+" → "+current.label:current.label;
      const focus=box(head(title,cross?"Cakupan dua sumber":idx?"Konversi dari tahap sebelumnya":"Awal funnel")+
        `<div class="vi-focus">${ring(p?.rate,idx&&!cross?rate(p?.rate):count(current.value),cross?"lead":idx?"periode ini":"tayangan",priority===current?"#c15b46":colors[1])}
         <div>${stats([["Sekarang",count(current.value)],["Sebelumnya",count(current.previousValue)]])}
         ${p&&!cross?`<p>Konversi lalu <b>${rate(p.baseline)}</b></p>${p.eligible?chip(points(p.deltaPp),shade(p.deltaPp)):chip("Perbandingan terbatas","neutral")}`:""}</div></div>`+
        (history?historyPlot(history,stage):"")+
        `<div class="vi-note"><b>${cross?"Perbedaan sumber":"Langkah pemeriksaan"}</b><p>${safe(cross?(p?.note||"Lead tercatat dihitung dari kontak unik WhatsApp yang masuk, bukan dari klaim hasil Meta Ads."):p?diagnosis(p):"Bandingkan jangkauan dan belanja dengan periode sebelumnya.")}</p>
        ${!cross&&p?.note?`<small>${safe(f.note?.includes("tracking")?f.note:p.note)}</small>`:""}</div>
        <div class="fl-links"><button class="button secondary" ${live()?`data-fl-stage="${safe(stage)}"`:`data-stage="${idx}"`}>Rincian tahap ${icon("chevron-right")}</button>${go(history?"funnel":"kebocoran",history?"Lihat funnel":"Deteksi kebocoran")}</div>`,"vi-detail");
      const steps=stages.map((s,i)=>{
        const selected=s.key===stage, alert=priority===s, estimate=s.key==="observed";
        const caption=estimate?"Cakupan WA":s.p?rate(s.p.rate):"Awal";
        const slope=s.p?.eligible&&s.p.deltaPp!=null?chip(points(s.p.deltaPp),shade(s.p.deltaPp)):"";
        return (estimate?`<div class="vi-cut">Kontak unik WhatsApp · sumber berbeda</div>`:"")+
          `<button class="vi-step ${alert?"warn":""}" data-vkey="stage" data-vval="${safe(s.key)}" aria-pressed="${selected}">
            <span class="vi-step-no">${i+1}</span><span><strong>${safe(s.label)}</strong>${s.p&&!estimate?rail(s.p.rate,alert?"#cc684a":selected?colors[1]:colors[0]):`<small>${safe(s.source==="meta"?"Meta Ads":s.source==="cross"?"WhatsApp":s.source||"WhatsApp")}</small>`}</span>
            <span><b>${count(s.value)}</b><small>${caption}</small></span>${history?slope:""}${icon("chevron-right")}</button>`;
      }).join("");
      return pair(box(head(history?"Perubahan konversi":"Perjalanan menuju penjualan","Pilih tahap. Panjang bar menunjukkan rasio dari tahap sebelumnya.")+`<div class="vi-flow">${steps}</div>`),focus,"vi-even");
    });
    const compared=problem?.campaigns?.filter(c=>c.rate!=null||c.baseline!=null)||[];
    const extra=compared.length?box(head("Perbandingan per campaign",problem.impactCaption||"Perubahan di tahap yang sama")+
      grid(compared.map(c=>`<article class="vi-tile"><strong>${safe(c.name)}</strong>${twobar(c.baseline,c.rate,rate)}${c.eligible?chip(points(c.deltaPp),shade(c.deltaPp)):chip("Sampel belum cukup")}</article>`).join(""))):"";
    return channelTabs()+lead+chart+extra+
      `<div class="fl-links">${go("penempatan","Penempatan iklan")}${observed?go("pipeline","Papan pipeline"):""}${go("tracking","Kesehatan tracking")}</div>`;
  }
  function historyPlot(history,key) {
    const h=history.stages.find(s=>s.key===key);
    if(!h)return "";
    const values=[...h.values].reverse(),dates=history.periods.map(p=>p.label).reverse();
    return head("Riwayat "+h.label,"Pilih titik untuk membaca jumlah.")+trend(values,[],dates,count);
  }
  function offlineFunnel(){
    const channel=state.channel,list=channelScope(channel);
    if(!list.length)return channelTabs()+empty("Jalur ini tidak tersedia","Pilih campaign yang sesuai.",button("Semua campaign","reset-filter"));
    const data=funnelStages(channel),worst=largestDecline(data);
    const stages=data.map(s=>({label:stageNames[channel][s.index],value:s.count,previousValue:s.previousCount,key:String(s.index),source:originForStage(channel,s.index)}));
    const pairs=data.slice(1).map(s=>({to:String(s.index),rate:s.rate,baseline:s.baseline,deltaPp:s.change,eligible:s.change!=null}));
    const periods=leakHistory(list).reverse();
    const history=state.route==="kebocoran"?{periods,stages:stages.map((s,i)=>({...s,values:periods.map(p=>p.counts[i])}))}:null;
    const checks=channel==="wa"?["","Uji visual pembuka yang berbeda.","Periksa pesan pembuka dan nomor WhatsApp.","Tinjau pertanyaan tentang harga dan stok.","Jawab keberatan calon pembeli.","Periksa permintaan invoice. Indikasi dari chat masih perlu dikonfirmasi."]:
      ["","Bandingkan penempatan dan pembuka iklan.","Uji kecepatan halaman di ponsel.","Pastikan halaman produk tampil dengan benar.","Cek penawaran dan ketersediaan stok.","Cek ongkir dan metode pembayaran."];
    const campaigns=worst?list.map(c=>{
      const i=worst.index,a=stageTotals(c,state.days),b=stageTotals(c,state.days,state.days);
      const rate=stageRate(a[i+1],a[i]),baseline=stageRate(b[i+1],b[i]);
      return {name:c.name,rate,baseline,eligible:rate!=null&&baseline!=null,deltaPp:(rate-baseline)*100};
    }):[];
    return funnel({stages,pairs,priorityStage:worst?{to:String(worst.index)}:null},p=>checks[Number(p.to)],history,history?{campaigns}:null);
  }

  function twobar(base,now,format,labels=["Sebelumnya","Sekarang"]) {
    const max=Math.max(0,base||0,now||0);
    return `<div class="vi-double">${[base,now].map((v,i)=>`<div><small>${safe(labels[i])}</small>${rail(v/max,i?colors[0]:"#a9c6e1")}<b>${format(v)}</b></div>`).join("")}</div>`;
  }
  function placements(report) {
    const rows=report.placements;
    if(!rows.length) return empty("Belum ada data penempatan","Sinkronkan rincian penempatan di akun Meta.",go("pengaturan","Lihat koneksi"));
    const label=r=>[r.publisherPlatform,r.platformPosition].join(" ").replace(/_/g," ").replace(/\b[a-z]/g,c=>c.toUpperCase());
    const channels=[...new Set(rows.map(r=>r.objectiveGroup))].map(k=>[k,k==="wa"?"WhatsApp":k==="web"?"Website":"Lainnya"]);
    return widget({channel:channels[0][0],metric:"cost",pick:""},m=>{
      const wa=m.channel==="wa",result=wa?"chat":"pembelian website";
      const data=rows.filter(r=>r.objectiveGroup===m.channel);
      const metrics={
        cost:["Biaya / hasil","Biaya per "+result,"costPerMetaResultMinor",cash,true],
        results:["Hasil",wa?"Chat dimulai":"Pembelian website","metaResults",count],
        ctr:["CTR","CTR tautan","ctr",rate],
        spend:["Belanja","Belanja iklan","spendMinor",cash],
        ...(wa?{hot:["Biaya / Hot","Biaya per lead Hot","costPerHotLeadMinor",cash,true],closed:["Closing","Closing terkonfirmasi","closedLeads",count]}:{})
      };
      if(!metrics[m.metric])m.metric="cost";
      const [,title,key,fmt,lower]=metrics[m.metric];
      const ranked=[...data].sort((a,b)=>a[key]==null?(b[key]==null?0:1):b[key]==null?-1:(lower?1:-1)*(a[key]-b[key]));
      const best=ranked.filter(r=>r[key]!=null&&(key==="costPerHotLeadMinor"?r.eligible:r.comparable));
      const max=Math.max(0,...ranked.map(r=>r[key]||0));
      const row=ranked.find(r=>String(rows.indexOf(r))===m.pick)||ranked[0];
      const tied=best.filter(r=>r[key]===best[0][key]);
      const text=lower && best.length>1 ? (tied.length>1?new Intl.ListFormat("id").format(tied.map(label))+" sama-sama "+fmt(best[0][key])+" per "+(m.metric==="hot"?"Hot":result):label(best[0])+" paling hemat · "+fmt(best[0][key])+" per "+(m.metric==="hot"?"Hot":result)):lower?"Belum cukup posisi untuk menentukan biaya terendah":title+" per posisi";
      const note=m.metric==="hot"?"Perbandingan perlu 10 lead yang dinilai selama 24 jam dan 100 tayangan per posisi.":m.metric==="closed"?"Hanya closing terkonfirmasi dengan satu posisi iklan yang bisa diatribusikan.":m.metric==="cost"?"Bandingkan posisi dengan minimal 100 tayangan dan 10 hasil. Uji dengan materi dan audiens yang sama.":"Pilih posisi untuk melihat biaya, hasil, dan cakupan data.";
      const chart=box(head("Hasil menurut Meta",title+(lower?" · Makin rendah makin hemat":""),group("metric",m.metric,Object.entries(metrics).map(([k,v])=>[k,v[0]])))+
        `<div class="vi-ranks">${ranked.map(r=>`<button data-vkey="pick" data-vval="${rows.indexOf(r)}" aria-pressed="${row===r}">
          <span class="vi-platform" style="--tone:${r.publisherPlatform.toLowerCase()==="instagram"?"#7454a1":"#2869ab"}">${safe(({instagram:"IG",facebook:"FB",messenger:"MS"})[r.publisherPlatform.toLowerCase()]||r.publisherPlatform.slice(0,2).toUpperCase())}</span>
          <span><strong>${safe(label(r))}</strong>${rail(r[key]/max,row===r?colors[1]:colors[0])}</span><b>${fmt(r[key])}</b>${icon("chevron-right")}</button>`).join("")}</div>`+
        `<small>${lower?"Tanda — berarti biaya belum bisa dihitung.":"Panjang bar relatif terhadap nilai terbesar."}</small>`);
      const detail=box(head(label(row),channelName(row.objectiveGroup)+" · "+count(row.impressions)+" tayangan")+
        stats([["Belanja",cash(row.spendMinor)],["Klik tautan",count(row.linkClicks),rate(row.ctr)+" CTR"],[wa?"Chat":"Pembelian",count(row.metaResults),cash(row.costPerMetaResultMinor)+" / hasil"]])+
        (wa?head("Kualitas lead WhatsApp","Hot dalam 24 jam pertama")+
          stats([["Lead dinilai",count(row.assessed)],["Hot",count(row.hotLeads),cash(row.costPerHotLeadMinor)+" / Hot"],["Closing",count(row.closedLeads),cash(row.costPerClosedLeadMinor)+" / closing"]]):"")+
        info(safe(row.note))+(wa?go("pipeline","Lihat pipeline"):`<a class="vi-link" data-vi-path="web" href="/dashboard/funnel">Lihat funnel website ${icon("chevron-right")}</a>`),"vi-detail");
      return group("channel",m.channel,channels,"Jalur iklan")+tip(text,note,"","blue","layers-2")+pair(chart,detail,"vi-wide")+
        (wa&&live()?info(`${report.ambiguousLeads} lead dengan posisi ambigu · ${report.unattributedLeads} tanpa kecocokan iklan. Hasil Meta terpisah dari konfirmasi tim penjualan.`):"");
    });
  }


  const temperature=r=>({HOT:"Hot",WARM:"Warm",COLD:"Cold"})[r.temperature]||"Belum dinilai";
  const person=r=>r.name||r.phoneMasked||"Lead "+r.id;
  const priority=r=>({SEGERA:"Segera",TINGGI:"Tinggi",NORMAL:"Normal",RENDAH:"Rendah",SELESAI:"Selesai"})[r.priority]||"Belum dinilai";
  const delay=r=>live()?r.firstRepliedAt&&r.firstSeenAt?Math.max(0,Math.round((Date.parse(r.firstRepliedAt)-Date.parse(r.firstSeenAt))/60000)):null:r.minutes;
  const duration=n=>n==null?"—":n<60?num(n,n%1?1:0)+" mnt":n<1440?Math.floor(n/60)+" jam "+Math.floor(n%60)+" mnt":Math.floor(n/1440)+" hari "+Math.floor(n%1440/60)+" jam";
  function breakdown(rows,by,selected,title,palette={}) {
    const groups=new Map();
    for(const r of rows)groups.set(by(r),(groups.get(by(r))||0)+1);
    const parts=[...groups].sort((a,b)=>b[1]-a[1]);
    let offset=0;
    const entries=parts.map(([name,n],i)=>{
      const from=offset;
      offset+=100*n/rows.length;
      return {name,n,arc:from+"% "+offset+"%",color:Object.hasOwn(palette,name)?palette[name]:colors[i%colors.length]};
    });
    const total=selected===""?rows.length:groups.get(selected)||0;
    return box(head(title,"Pilih kategori untuk menyaring daftar.")+
      `<div class="vi-distribution">
        <button class="vi-ring" style="background:conic-gradient(${entries.map(e=>(selected&&selected!==e.name?"#dbe6f2":e.color)+" "+e.arc).join(",")})" data-vkey="filter" data-vval="" aria-label="Tampilkan semua lead"><span><strong>${num(total)}</strong><small>${selected?"dari "+rows.length:"lead"}</small></span></button>
        <div class="vi-legend">${entries.map(e=>`<button data-vkey="filter" data-vval="${safe(selected===e.name?"":e.name)}" aria-pressed="${selected===e.name}">
          <i class="vi-dot" style="background:${e.color}"></i>${safe(e.name)}<b>${e.n}</b><small>${pct(e.n/rows.length)}</small></button>`).join("")}</div>
      </div>`);
  }
  function audience(data,history) {
    const mode=state.route,urgent=mode==="prioritas",speed=mode==="kecepatan",chats=mode==="percakapan";
    const rows=urgent?data.filter(r=>!["LOST","CLOSED"].includes(r.stage)):data;
    const title=urgent?"Urgensi balasan":speed?"Waktu balasan":chats?"Jenis respons":"Minat beli";
    const timeGroup=r=>delay(r)==null?"Belum terukur":delay(r)<15?"Di bawah 15 mnt":delay(r)<60?"15–59 mnt":delay(r)<240?"1–4 jam":"4 jam atau lebih";
    const by=urgent?priority:speed?timeGroup:chats?r=>r.responseType||"Belum dinilai":temperature;
    const palette={Hot:"#c15b46",Warm:"#cc8b30",Cold:"#326eae",Segera:"#c15b46",Tinggi:"#cc8b30",Normal:"#326eae",Rendah:"#6086a6","Belum dinilai":"#95a4b7","Belum terukur":"#95a4b7","Di bawah 15 mnt":"#168187","4 jam atau lebih":"#bf5a42"};
    const calibration=history?box(head("Minat awal dan closing dalam 14 hari","Lead masuk selama 90 hari hingga 14 hari lalu. Kelompok mengikuti penilaian pertama dalam 24 jam sebelum penjualan diketahui.")+
      (history.length?grid(history.map(g=>`<div class="vi-tile"><strong>${temperature(g)}</strong>${rail(g.rate)}<p>${g.confirmed} dari ${g.total} closing · ${g.rate==null?"Rasio perlu 30 lead":pct(g.rate)}</p></div>`).join("")):info("Belum ada lead yang diamati selama 14 hari penuh. Rasio muncul setelah 30 lead per kelompok."))):"";
    if(!rows.length)return empty(urgent?"Semua tindak lanjut selesai":"Belum ada lead","Coba kampanye atau periode lain.")+calibration;
    return widget({filter:"",q:"",sort:urgent?"priority":speed?"delay":"priority",page:0},m=>{
      const batch=rows.filter(r=>!m.filter||by(r)===m.filter);
      const waiting=batch.filter(r=>r.waitingMinutes!=null);
      const active=batch.filter(r=>r.priority!=="SELESAI");
      const times=batch.map(delay).filter(v=>v!=null);
      const highlights=speed?[["Median",times.length?duration(median(times)):"—"],["Terukur",times.length+" / "+batch.length],["Belum terukur",batch.length-times.length]]:
        [["Menunggu CS",waiting.length],["Hot aktif",active.filter(r=>r.temperature==="HOT").length],[urgent?"Segera":"Closing",batch.filter(r=>urgent?r.priority==="SEGERA":r.stage==="CLOSED").length]];
      const visible=batch.filter(r=>[person(r),r.topic,r.campaignName,r.id,r.responseType,r.creativeName,r.quote,temperature(r)].join(" ").toLowerCase().includes(m.q.trim().toLowerCase()));
      const sort={name:(a,b)=>person(a).localeCompare(person(b),"id"),delay:(a,b)=>(delay(b)??-1)-(delay(a)??-1),waiting:(a,b)=>(b.waitingMinutes??-1)-(a.waitingMinutes??-1)};
      if(sort[m.sort])visible.sort(sort[m.sort]);
      const top=batch[0];
      const text=speed?(live()?"Dari chat pertama sampai CS membalas":"Dari pesan CS sampai lead membalas"):chats?"Bukti percakapan":urgent?(m.filter==="Rendah"?"Tinjau sebelum menghubungi":"Hubungi lebih dulu"):"Fokus penjualan";
      const focus=box(head(text,m.filter|| (urgent?"Termasuk lead lama yang masih aktif":"Sesuai periode dan campaign"))+stats(highlights)+
        (speed?`<div class="vi-note"><b>${times.length?count(times.filter(t=>t<15).length)+" dari "+times.length+" balasan di bawah 15 menit":"Waktu balasan belum tersedia"}</b>${rail(times.filter(t=>t<15).length/times.length,colors[1])}</div>`:
          `<button class="vi-lead-tip" data-fl-lead="${safe(top.id)}"><span>${icon("message-circle")} ${safe(person(top))}</span><p>${safe(chats?top.quote||top.reason||"Belum ada kutipan":top.nextAction)}</p>${icon("chevron-right")}</button>`),"vi-detail");
      const pager=visible.length>12?group("page",m.page,Array.from({length:Math.ceil(visible.length/12)},(_,i)=>[i,String(i+1)]).filter(([i])=>i===0||i===Math.ceil(visible.length/12)-1||Math.abs(i-Number(m.page))<=2),"Halaman lead"):"";
      const controls=`<div class="fl-links"><label class="input-control">${icon("search")}<input type="search" data-vkey="q" placeholder="Cari lead atau topik" aria-label="Cari lead atau topik" value="${safe(m.q)}"></label>${picker("sort",m.sort,[["priority","Urutkan prioritas"],["name","Nama A–Z"],["waiting","Paling lama menunggu"],["delay","Jeda terlama"]],"Urutkan lead")}</div>`;
      const cards=visible.slice(m.page*12,m.page*12+12).map(r=>{
        const badge=urgent?priority(r):temperature(r);
        const meta=[r.campaignName,r.creativeName].filter(Boolean).join(" · ");
        return `<button class="vi-tile vi-contact" data-fl-lead="${safe(r.id)}">
          <span class="vi-row"><strong>${safe(person(r))}</strong>${chip(badge,urgent?(r.priority==="SEGERA"?"orange":r.priority==="TINGGI"?"amber":"blue"):tempClass(badge))}</span>
          <small>${safe(meta||"Tanpa atribusi")}</small>
          <span class="vi-quote">${safe(r.quote?"“"+r.quote+"”":urgent?r.priorityReason:r.reason||"Belum ada kutipan")}</span>
          <span class="vi-row">${chip(r.responseType||"Belum dinilai","neutral")}<small>${safe(speed?duration(delay(r)):r.waitingMinutes!=null?"Menunggu "+duration(r.waitingMinutes):r.topic||temperature(r))}</small></span>
          ${speed?rail(delay(r)/Math.max(1,...times),palette[timeGroup(r)]||colors[0]):""}
          ${urgent?`<small>${safe(r.priorityReason)}</small>`:""}
          <span class="vi-next">${safe(r.nextAction)} ${icon("chevron-right")}</span></button>`;
      }).join("");
      return pair(breakdown(rows,by,m.filter,title,palette),focus,"vi-even")+
        `<div class="vi-results">${head((urgent?"Antrean":"Daftar")+" · "+visible.length+" lead",m.filter?"Filter aktif · "+m.filter:"Pilih lead untuk membuka percakapan dan tahap penjualan.",controls)}${cards?grid(cards):info("Tidak ada kecocokan. Periksa pencarian atau kategori.")}${pager}</div>`+calibration;
    });
  }
  function speed(data) {
    const d=data||{};
    const levels={HOT:"Hot",WARM:"Warm",COLD:"Cold"};
    const avg=d.avgFirstReplySeconds==null?null:d.avgFirstReplySeconds/60;
    const buckets=d.buckets||[],total=buckets.reduce((n,b)=>n+(b.count||0),0),max=Math.max(1,...buckets.map(b=>b.count||0));
    const heat=d.cohortHeatmap;
    const insight=tip(avg==null?"Waktu balasan belum terukur":"Rata-rata balasan CS "+duration(avg),
      d.explanation?.text||d.note||(avg==null?"Belum ada lead yang dibalas pada periode ini.":"Dihitung dari lead yang sudah dibalas pada periode ini."),
      go("prioritas","Lihat prioritas"),avg==null?"orange":"blue","clock-3");
    const summary=box(head("Ringkasan kecepatan balasan",d.period?.label||"")+
      stats([["Rata-rata balasan",avg==null?"—":duration(avg),"Sejak chat pertama masuk"],
        ["Balasan terlama",d.longestWaitMinutes==null?"—":duration(d.longestWaitMinutes),"Jeda CS terlama"],
        ["Lead tertahan",count(d.stuckLeads),"Belum dibalas > 24 jam"]])+
      (d.note?info(safe(d.note)):""));
    const distribution=box(head("Sebaran waktu balasan",total?count(total)+" lead dengan balasan terukur":"Belum ada balasan terukur")+
      buckets.map(b=>`<div class="vi-compare"><div class="vi-row"><strong>${safe(b.label)}</strong><small>${count(b.count)} lead${total?" · "+pct((b.count||0)/total):""}</small></div>${rail((b.count||0)/max)}</div>`).join(""));
    const heatmap=heat?box(head("Minat lead menurut kecepatan balasan","Porsi tiap tingkat minat di dalam bucket waktu balasan.")+
      grid(heat.levels.map(level=>{
        const cells=(heat.cells||[]).filter(c=>c.level===level);
        return `<article class="vi-tile"><strong>${safe(levels[level]||level)}</strong>${heat.buckets.map(bucket=>{
          const cell=cells.find(c=>c.bucket===bucket);
          return `<div class="vi-compare"><div class="vi-row"><span>${safe(bucket)}</span><b>${cell?pct(cell.share):"—"}</b></div>${rail(cell?.share||0)}<small>${cell?count(cell.leads)+" lead":"—"}</small></div>`;
        }).join("")}</article>`;
      }).join(""))):
      box(head("Minat lead menurut kecepatan balasan","Peta panas muncul bila setiap bucket punya minimal 10 lead.")+
        info(safe(d.heatmapNote||"Belum cukup data untuk peta panas.")));
    return insight+pair(summary,distribution,"vi-even")+heatmap;
  }
  function pipelineSummary(rows) {
    const won=rows.filter(r=>r.stage==="CLOSED"),lost=rows.filter(r=>r.stage==="LOST").length;
    const known=won.filter(r=>r.dealValueMinor!=null);
    return box(`<div class="vi-summary">${ring(won.length/rows.length,rows.length?rate(won.length/rows.length):"—","closing",colors[1])}
      ${stats([["Aktif",rows.length-won.length-lost],["Menuju closing",rows.filter(r=>r.stage==="CLOSING").length],["Terkonfirmasi",won.length],["Nilai tercatat",known.length?cash(known.reduce((n,r)=>n+r.dealValueMinor,0)):"—",known.length+" dari "+won.length+" transaksi"]])}
      </div>`,"vi-pipeline");
  }


  function offlineAssets(){
    const assets=visibleCreatives().map(c=>{
      const a=creativeAnalysis(c),f=a.fatigue;
      const q={assessedMatureLeads:c.leads,hotLeads:c.hot,hotRate:c.leads>=10?c.hot/c.leads:null,completeness:ratio(c.message[0],c.message[1])};
      return {creativeId:c.id,name:c.name,objectiveGroup:c.campaign==="web"?"web":"wa",spendMinor:c.spend,results:c.results,
        costPerResultMinor:c.results?c.spend/c.results:null,status:a.status,ctr:f.ctr1/100,q,
        dimensions:Object.fromEntries(["cost","attention","quality","health"].map((k,i)=>[k,a.dim[i]])),
        f:{status:f.status,drop:f.drop,frequency:{base:f.freq0,now:f.freq1},base:{ctr:f.ctr0/100,cprMinor:f.cost0},now:{ctr:f.ctr1/100,cprMinor:f.cost1}},
        advice:f.status==="Jenuh"?"Uji pembuka atau visual baru dan pantau biaya per hasil.":creativeWhy(c,a)};
    });
    return creative(assets);
  }
  const fmtFreq=v=>v==null?"—":num(v,2)+"×";
  const assetButton=(c,label="Lihat rincian")=>`<button class="vi-link" ${live()?"data-asset":"data-creative"}="${safe(c.creativeId)}">${safe(label)} ${icon("chevron-right")}</button>`;
  const assetName=c=>c.name||c.creativeId;
  const assetStatus=c=>c.f?.status==="Jenuh"?"Jenuh":c.status==="Winner"?"Kandidat uji":c.status;
  const tags=c=>`<div class="vi-row"><small>${icon(c.objectiveGroup==="wa"?"message-circle":"globe")} ${channelName(c.objectiveGroup)}</small>${chip(assetStatus(c),statusClass(assetStatus(c))||"neutral")}</div>`;
  function dimensionsView(c){
    return `<div class="vi-dims">${[["cost","Efisiensi"],["attention","Perhatian"],["quality","Kualitas"],["health","Kesehatan"]].map(([k,n])=>{
      const d=c.dimensions?.[k],v=d?.label||"Belum dinilai",level=v.toLowerCase();
      return `<span><small>${n}</small>${chip(v,level==="kuat"?"green":level==="lemah"?"orange":"neutral")}<small>${safe(d?.certainty)}</small></span>`;
    }).join("")}</div>`;
  }
  function fatigueCard(c) {
    const f=c.f;
    const status=f?.status||"Belum cukup data";
    const shift=f?.drop;
    const change=shift==null?"Belum terukur":shift===0?"CTR stabil":"CTR "+(shift>0?"turun ":"naik ")+rate(Math.abs(shift));
    return box(head(assetName(c),channelName(c.objectiveGroup),chip(status,statusClass(status)||"neutral"))+
      `<div class="vi-row"><strong class="vi-change">${safe(change)}</strong>${assetButton(c)}</div>`+
      [["CTR tautan",f?.base?.ctr,f?.now?.ctr,rate],["Frekuensi harian",f?.frequency?.base,f?.frequency?.now,fmtFreq],["Biaya / hasil",f?.base?.cprMinor,f?.now?.cprMinor,cash]].map(([label,a,b,fmt])=>
        `<div class="vi-slope"><div><small>${label}</small><strong>${fmt(a)} → ${fmt(b)}</strong></div>
          <div>${rail(a/Math.max(a,b),"#aac6e1")}${rail(b/Math.max(a,b),status==="Jenuh"?"#c15b46":colors[0])}</div></div>`).join("")+
      `<p class="vi-note">${safe(c.advice)}</p>`);
  }
  function qualityCard(c) {
    const q=c.q,n=q?.assessedMatureLeads;
    const allowed=q?.hotRate!=null;
    return box(head(assetName(c),"WhatsApp",assetButton(c))+
      `<div class="vi-focus">${allowed?ring(q.hotRate,rate(q.hotRate),"rasio Hot",colors[1]):ring(n/10,count(n)+" / 10","sampel")}
      <div><strong>${count(q?.hotLeads)} Hot dari ${count(n)} lead matang</strong>
        ${!allowed?`<small>${n==null?"Data penilaian belum tersedia":n<10?"Perlu "+(10-n)+" lead lagi untuk menampilkan rasio.":"Periksa cakupan atribusi."}</small>`:`<p>${rate(q.hotRate)} mencapai Hot dalam 24 jam.</p>`}
      </div></div>`+stats([["Biaya / chat",cash(c.costPerResultMinor)],["Biaya / Hot",allowed&&q.hotLeads&&(!live()||state.campaign==="all")?cash(c.spendMinor/q.hotLeads):"—"]])+
      (q?.completeness!=null?`<small>Kelengkapan pesan · ${rate(q.completeness)}</small>`:""));
  }
  function comparison(items,m) {
    const options=items.map(c=>[c.creativeId,assetName(c)]);
    const chosen=items.filter(c=>m.chosen.has(c.creativeId));
    const choice=box(head("Pilih materi",chosen.length+" dipilih · Bandingkan materi dengan tujuan dan audiens yang sebanding.")+
      `<div class="vi-tabs vi-choices">${options.map(([id,name])=>`<button data-vkey="chosen" data-vval="${safe(id)}" data-toggle aria-pressed="${m.chosen.has(id)}">${m.chosen.has(id)?icon("check"):""} ${safe(name)}</button>`).join("")}</div>`);
    if(chosen.length<2)return choice+info("Pilih minimal dua materi dengan jalur yang sama.");
    const metrics=[["ctr","CTR tautan",rate],["costPerResultMinor","Biaya / hasil",cash],["results",items[0].objectiveGroup==="wa"?"Jumlah chat":"Pembelian",count],["spendMinor","Belanja",cash]];
    const costs=chosen.filter(c=>c.costPerResultMinor!=null && c.results>0).sort((a,b)=>a.costPerResultMinor-b.costPerResultMinor);
    const unit=items[0].objectiveGroup==="wa"?"chat":"pembelian";
    const cue=costs.length<2?info("Biaya per hasil belum bisa dibandingkan untuk dua materi."):
      tip(costs[0].costPerResultMinor===costs[1].costPerResultMinor?"Dua biaya terendah sama di "+cash(costs[0].costPerResultMinor)+" per "+unit:
        assetName(costs[0])+" lebih hemat "+cash(costs[1].costPerResultMinor-costs[0].costPerResultMinor)+" per "+unit+" dibanding "+assetName(costs[1]),
        "Periksa volume hasil dan kekuatan sampel, lalu uji dengan anggaran sebanding. Perbedaan ini bersifat observasional.");
    return choice+cue+grid(metrics.map(([key,title,fmt])=>{
      const list=[...chosen].sort((a,b)=>a[key]==null?1:b[key]==null?-1:(key==="costPerResultMinor"?1:-1)*(a[key]-b[key]));
      const max=Math.max(...list.map(c=>c[key]||0));
      return box(head(title,key==="costPerResultMinor"?"Makin rendah makin hemat":"Diurutkan dari nilai tertinggi")+
        list.map(c=>`<div class="vi-compare"><div class="vi-row"><span>${safe(assetName(c))}</span><b>${fmt(c[key])}</b></div>${rail(c[key]/max,colors[chosen.indexOf(c)%7])}</div>`).join(""));
    }).join(""),"vi-two")+grid(chosen.map((c,i)=>box(`<div class="vi-row"><strong><i class="vi-dot" style="background:${colors[i%7]}"></i> ${safe(assetName(c))}</strong>${assetButton(c)}</div>`+dimensionsView(c))).join(""));
  }
  function creative(all) {
    const mode=state.route,fatigue=mode==="kejenuhan",quality=mode==="kualitas",compare=mode==="bandingkan";
    const list=quality?all.filter(c=>c.objectiveGroup==="wa"):all;
    if(!list.length)return empty("Belum ada materi yang sesuai",quality?"Pilih campaign WhatsApp.":"Periksa sinkronisasi atau ubah filter.");
    const channels=[...new Set(list.map(c=>c.objectiveGroup))];
    const options=[...(!compare&&channels.length>1?[["all","Semua jalur"]]:[]),...channels.map(ch=>[ch,channelName(ch)])];
    const selected=new Set(state.selection);
    for(const ch of channels) {
      const group=list.filter(c=>c.objectiveGroup===ch);
      if(!group.some(c=>selected.has(c.creativeId)))group.slice(0,2).forEach(c=>selected.add(c.creativeId));
    }
    const show=widget({channel:options[0][0],status:"",chosen:selected,metric:"ctr"},m=>{
      const items=list.filter(c=>m.channel==="all"||c.objectiveGroup===m.channel);
      const tabs=options.length>1?group("channel",m.channel,options,"Jalur iklan"):"";
      const note=live()?"Kejenuhan dan kualitas memakai riwayat materi di seluruh akun. Belanja dan hasil mengikuti filter campaign.":"Data simulasi materi iklan · 19 Nov 2026";
      if(compare)return tabs+comparison(items,m)+info(note);
      if(quality) {
        const valid=items.filter(c=>c.q?.hotRate!=null).sort((a,b)=>b.q.hotRate-a.q.hotRate);
        return tip(valid.length?valid.length+" materi punya cukup data untuk membaca rasio Hot":"Kumpulkan lebih banyak penilaian lead",
          "Rasio tampil mulai 10 lead yang sudah diamati 24 jam per materi. "+note,go("lead","Lihat lead"),"blue","users")+
          grid([...items].sort((a,b)=>(b.q?.hotRate??-1)-(a.q?.hotRate??-1)).map(qualityCard).join(""));
      }
      const tired=items.filter(c=>c.f?.status==="Jenuh").sort((a,b)=>b.f.drop-a.f.drop);
      const lead=tired[0];
      const summary=lead?tip(assetName(lead)+" · CTR turun "+rate(lead.f.drop),lead.advice,fatigue?assetButton(lead):go("kejenuhan","Lihat kejenuhan"),"orange","triangle-alert"):
        tip("Belum ada sinyal jenuh yang kuat","Pantau perubahan CTR, frekuensi dan biaya per hasil. Periksa kecukupan sampel tiap materi.","","blue","clapperboard");
      if(fatigue) {
        const status=c=>c.f?.status||"Belum cukup data";
        const filters=[["","Semua · "+items.length],...[...new Set(items.map(status))].map(s=>[s,s+" · "+items.filter(c=>status(c)===s).length])];
        if(!filters.some(([s])=>s===m.status))m.status="";
        return tabs+summary+box(head("Kejenuhan kreatif","Bar muda menunjukkan 7 hari awal, bar pekat 3 hari terakhir. Frekuensi memakai rata-rata harian.",group("status",m.status,filters)))+
          grid(items.filter(c=>!m.status||status(c)===m.status).sort((a,b)=>(b.f?.drop??-Infinity)-(a.f?.drop??-Infinity)).map(fatigueCard).join(""))+info(note);
      }
      const metrics=[["ctr","CTR"],["spendMinor","Belanja"],...(m.channel==="all"?[]:[["costPerResultMinor","Biaya / hasil"],["results","Hasil"]])];
      if(!metrics.some(([k])=>k===m.metric))m.metric="ctr";
      const sorted=[...items].sort((a,b)=>a[m.metric]==null?1:b[m.metric]==null?-1:(m.metric==="costPerResultMinor"?1:-1)*(a[m.metric]-b[m.metric]));
      const max=Math.max(...items.map(c=>c[m.metric]||0));
      const fmt=m.metric==="ctr"?rate:m.metric==="results"?count:cash;
      return tabs+summary+box(head("Kinerja materi iklan",note,group("metric",m.metric,metrics)))+
        grid(sorted.map(c=>box(tags(c)+head(assetName(c),"",assetButton(c))+
          `<div class="vi-compare"><div class="vi-row"><span>${metrics.find(([k])=>k===m.metric)[1]}</span><strong>${fmt(c[m.metric])}</strong></div>${rail(c[m.metric]/max,c.objectiveGroup==="wa"?colors[1]:colors[0])}</div>`+
          stats([["Belanja",cash(c.spendMinor)],[c.objectiveGroup==="wa"?"Chat":"Pembelian",count(c.results)],["Biaya / hasil",cash(c.costPerResultMinor)]])+
          `<details><summary>${icon("chart-no-axes-combined")} Penilaian dan saran</summary>${dimensionsView(c)}<p class="vi-note">${safe(c.advice)}</p></details>`)).join(""));
    });
    if(!live()&&compare)return tabRow([["obs","Perbandingan observasional"],["ab","Uji A/B Meta"]],state.compareType,"compare-type")+show;
    return show;
  }


  function sources(items) {
    const status={connected:"Terhubung",disconnected:"Belum terhubung",error:"Perlu diperiksa",active:"Aktif",pending:"Menunggu"};
    return grid(items.map((s,i)=>`<details class="vi-tile vi-source"><summary><span class="glyph blue">${icon(["layers-2","message-circle","globe"][i%3])}</span><strong>${safe(s.label)}</strong>${chip(status[s.status]||s.status,["connected","active"].includes(s.status)?"green":"neutral")}${icon("chevron-down")}</summary>
      <p>${safe(s.note|| (s.lastSyncAt?"Terakhir disinkronkan "+new Date(s.lastSyncAt).toLocaleString("id-ID"):"Belum ada sinkronisasi."))}</p></details>`).join(""));
  }
  function tracking(t) {
    const events=[...t.events];
    for(const d of t.dataFreshness||[])if(!events.some(e=>e.eventName===d.eventName))events.push({eventName:d.eventName});
    return (t.warnings.length?tip(t.warnings.length+" pemeriksaan perlu perhatian",t.warnings.map(w=>w.message).join(" "),go("pengaturan","Periksa koneksi"),"orange","triangle-alert"):
      tip("Tidak ada peringatan tracking","Periksa waktu event terbaru sebelum menilai konversi.",go("pengaturan","Lihat koneksi")))+
      grid([["Pixel",t.pixel.name||t.pixel.note||"Belum tersedia",t.pixel.browserShare,rate(t.pixel.browserShare),"browser"],
        ["Deduplikasi CAPI","Target "+rate(t.capi.target),t.capi.dedupRate,rate(t.capi.dedupRate),"event"],
        ["Kualitas pencocokan",t.emq.status||"Belum terukur",t.emq.average/t.emq.scale,t.emq.average==null?"—":num(t.emq.average,1),"dari "+t.emq.scale]]
        .map(([title,note,v,label,sub],i)=>box(`<div class="vi-summary">${ring(v,label,sub,colors[i])}${head(title,note)}</div>`)).join(""))+
      box(head("Event website","Data terakhir · "+(t.date||"Tanggal belum tersedia")+". Buka event untuk memeriksa jumlah dari kedua sumber.")+
        grid(events.map(e=>{
          const f=t.dataFreshness?.find(d=>d.eventName===e.eventName);
          return `<details class="vi-tile"><summary><span class="vi-row"><strong>${safe(e.eventName)}</strong>${chip(f?.stale?"Data lama":e.status||"Belum terukur",f?.stale?"amber":"neutral")}${icon("chevron-down")}</span></summary>
            ${twobar(e.browserCount,e.serverCount,count,["Browser","Server"])}
            <p>${safe(e.nextCheck||e.note||(f?.lastSeenAt?"Terakhir tercatat "+f.lastSeenAt:"Periksa pemasangan event."))}</p></details>`;
        }).join("")));
  }
  function alerts(items) {
    if(!items.length)return empty("Tidak ada peringatan aktif","Semua temuan sudah ditinjau.");
    const critical=items.filter(a=>a.level==="CRITICAL");
    return widget({status:"all"},m=>box(head("Peringatan aktif","Seluruh akun · Urut berdasarkan tingkat urgensi",group("status",m.status,[["all","Semua · "+items.length],["critical","Mendesak · "+critical.length],["watch","Pantau · "+(items.length-critical.length)]])))+
      grid([...critical,...items.filter(a=>!critical.includes(a))].filter(a=>m.status==="all"||critical.includes(a)===(m.status==="critical")).map(a=>{
        const urgent=critical.includes(a),e=a.evidence||{};
        const route=a.entityType==="creative"?"kejenuhan":a.entityType==="lead"?"prioritas":a.route==="/tracking-health"?"tracking":"kebocoran";
        const detail=e.deltaPp!=null?"Konversi turun dari "+rate(e.baseline)+" menjadi "+rate(e.rate)+" ("+points(e.deltaPp)+").":e.drop!=null?"CTR turun "+rate(e.drop)+" dan berada di bawah acuan selama "+e.consecutiveDays+" hari.":e.waitingMinutes!=null?"Saat peringatan dibuat, lead sudah menunggu "+duration(e.waitingMinutes)+".":a.body;
        return box(`<div class="vi-row">${chip(urgent?"Mendesak":"Pantau",urgent?"orange":"amber","bell")}<small>${e.since&&e.until?safe(dateLabel(e.since)+" – "+dateLabel(e.until)):""}</small></div>`+
          head(e.leadName||e.creativeName?a.title+" · "+(e.leadName||e.creativeName):a.title,detail)+ (e.metaConversations!=null?twobar(e.metaConversations,e.observedConversations,count,["Meta","Inbox"]):"")+
          `<div class="vi-row">${e.leadId?`<button class="vi-link" data-fl-lead="${safe(e.leadId)}">Buka percakapan ${icon("chevron-right")}</button>`:go(route,"Periksa")}<button class="button secondary" data-resolve="${safe(a.id)}">${icon("check")} Tandai selesai</button></div>`);
      }).join("")));
  }
  function stageTrend(history){
    const data=[...history].sort((a,b)=>a.since&&b.since?a.since.localeCompare(b.since):0);
    return head("Riwayat jumlah","Pilih titik untuk melihat periode.")+
      trend(data.map(h=>h.value),[],data.map(h=>h.label),count);
  }
  return {stageTrend,overview,reports,offlineFunnel,funnel,placements,audience,speed,pipelineSummary,offlineAssets,creative,sources,tracking,alerts,twobar,dimensionsView};
})();
