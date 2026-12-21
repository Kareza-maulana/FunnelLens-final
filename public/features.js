// Dashboard extensions reuse the shell, cards, filters and accessible side panel.
window.FunnelFeatures = (() => {
  const stages = {
    CHAT_STARTED: "Chat masuk", REPLIED: "Sudah dibalas", QUALIFIED: "Memenuhi kriteria",
    CLOSING: "Menuju closing", CLOSED: "Closing terkonfirmasi", LOST: "Tidak jadi"
  };
  const priorities = {
    SEGERA: ["Segera","orange"], TINGGI: ["Tinggi","amber"], NORMAL: ["Normal","blue"],
    RENDAH: ["Rendah","neutral"], SELESAI: ["Selesai","green"]
  };
  const temperatures = {COLD:"Cold", WARM:"Warm", HOT:"Hot"};
  const demoKey = "funnellens-demo-sales-v1";
  const bridge = () => window.funnelBridge;
  const live = () => bridge()?.live === true;
  const session = () => live() ? String(bridge().accountId) : "demo";
  const active = row => !["CLOSED", "LOST"].includes(row.stage);
  const nameOf = row => row.name || row.phoneMasked || `Lead ${row.id}`;
  const label = (source, key, fallback = "Belum dinilai") => Object.hasOwn(source, key) ? source[key] : fallback;
  const levelOf = row => label(temperatures, row.temperature);
  const amountUnit = () => live() ? Number(bridge().currencyOffset) || 1 : 1;
  const currencyCode = () => live() ? bridge().currency || "IDR" : "IDR";
  function dateText(value) {
    if (!value || Number.isNaN(Date.parse(value))) return "Belum tercatat";
    return new Date(value).toLocaleString("id-ID", {
      timeZone: live() ? bridge().timezoneName : "Asia/Jakarta",
      day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit"
    });
  }
  function moneyText(minor, unit = amountUnit(), currency = currencyCode()) {
    if (!Number.isFinite(minor)) return "—";
    return new Intl.NumberFormat("id-ID", {
      style:"currency", currency, minimumFractionDigits:0, maximumFractionDigits:unit > 1 ? 2 : 0
    }).format(minor / unit);
  }
  function duration(minutes) {
    if (minutes == null) return "Belum terukur";
    if (minutes < 60) return num(minutes) + " menit";
    if (minutes < 1440) return num(Math.floor(minutes / 60)) + " jam " + num(minutes % 60) + " menit";
    return num(Math.floor(minutes / 1440)) + " hari " + num(Math.floor(minutes % 1440 / 60)) + " jam";
  }
  function leadButton(id) {
    return `<button type="button" class="button secondary" data-fl-lead="${safe(id)}" aria-haspopup="dialog">${icon("layout-dashboard")} Tahap &amp; hasil penjualan</button>`;
  }
  function fields(items) {
    return `<dl class="definitions lead-metrics">${items.map(([title, value]) =>
      `<div><dt>${safe(title)}</dt><dd>${safe(value ?? "—")}</dd></div>`
    ).join("")}</dl>`;
  }
  function kpis(items) {
    return `<section class="kpi-grid fl-kpis" aria-label="Ringkasan">${items.map(([title, value, caption]) =>
      `<article class="kpi"><span class="kpi-label">${safe(title)}</span><strong>${safe(value)}</strong><div class="kpi-foot">${safe(caption)}</div></article>`
    ).join("")}</section>`;
  }

  // Simulated stage outcomes for the sample excerpts, isolated from actual accounts.
  const demoStages = {
    "WA-4821": ["CLOSING", 20, "Pastikan stok 500 lusin dan siapkan invoice sesuai permintaan."],
    "WA-3174": ["REPLIED", 27, "Kirim katalog dan konfirmasi stok warna putih ukuran SD."],
    "WA-9062": ["CHAT_STARTED", 5, "Tanyakan kebutuhan dan jumlah yang sedang dicari."],
    "WA-6418": ["QUALIFIED", 65, "Konfirmasi opsi pengambilan sendiri dan estimasi ongkir."],
    "WA-7265": ["LOST", null, "Lead sudah membeli dari pemasok lain."],
    "WA-1538": ["QUALIFIED", null, "Tunggu keputusan tim pembeli sesuai waktu yang disepakati."],
    "WA-4816": ["LOST", null, "Salah sambung."],
    "WA-2730": ["CLOSED", null, "CS mengonfirmasi pesanan grosir dalam simulasi."]
  };
  function demoHistory() {
    try {
      const data = JSON.parse(localStorage.getItem(demoKey));
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch {
      return {};
    }
  }
  function demoSale(lead, changes) {
    const [initialStage, wait, action] = demoStages[lead.id] ?? ["CHAT_STARTED", null, "Periksa percakapan."];
    const at = lead.date + "T03:00:00Z";
    const initial = {stage:initialStage, at, reason:["CLOSED","LOST"].includes(initialStage) ? action : "Tahap awal simulasi"};
    const stageHistory = [...(Array.isArray(changes[lead.id]) ? changes[lead.id] : []), initial];
    const current = stageHistory[0];
    const completed = !active(current);
    const waitingMinutes = completed ? null : wait;
    const priority = completed ? "SELESAI" : current.stage === "CLOSING" || lead.level === "Hot" ? "SEGERA"
      : waitingMinutes >= 15 ? "TINGGI" : waitingMinutes != null ? "NORMAL" : "RENDAH";
    const followUp = {
      priority, waitingMinutes,
      priorityReason: completed ? label(stages, current.stage) : waitingMinutes != null
        ? `Menunggu balasan CS selama ${duration(waitingMinutes)}.`
        : "Menunggu kabar dari calon pembeli.",
      nextAction: completed ? current.reason : active(initial) ? action : "Periksa kembali minat dan kebutuhan lead.",
      lastInboundAt: at,
      lastOutboundAt: lead.minutes == null ? null : new Date(Date.parse(at) + (wait == null ? 1 : -lead.minutes) * 60000).toISOString()
    };
    return {
      id:lead.id, name:lead.alias, temperature:lead.level.toUpperCase(),
      stage:current.stage, updatedAt:current.at, firstSeenAt:at, stageHistory, followUp, ...followUp,
      lastStageReason:current.reason, dealValueMinor:current.dealValueMinor ?? null, currency:"IDR",
      campaignId:lead.campaign, campaignName:campaignName(lead.campaign),
      creativeName:creatives.find(item => item.id === lead.creative)?.name, creativeId:lead.creative,
      topic:lead.topic, responseType:lead.type, reason:lead.why, quote:lead.quote, confidence:lead.confidence,
      closedAt:current.stage === "CLOSED" ? current.at : null,
      trail:[...(lead.before ? [{direction:"OUTBOUND", body:lead.before}] : []), {direction:"INBOUND", body:lead.quote}]
    };
  }
  function demoSales(backlog) {
    const history = demoHistory();
    const selected = visibleLeads();
    const rows = leads.filter(lead => state.campaign === "all" || lead.campaign === state.campaign)
      .map(lead => demoSale(lead, history))
      .filter(row => (backlog && active(row)) || selected.some(lead => lead.id === row.id));
    const order = Object.keys(priorities);
    rows.sort((a,b) => order.indexOf(a.priority) - order.indexOf(b.priority) || b.waitingMinutes - a.waitingMinutes);
    return {rows, currencyOffset:1};
  }
  function demoPlacements() {
    const placements = scope().map(campaign => {
      const [spendMinor, impressions, linkClicks, chats, , hot, purchases] = stageTotals(campaign, state.days);
      const [publisherPlatform, ...position] = campaign.placement.split(" ");
      const isWa = campaign.channel === "wa";
      const metaResults = isWa ? chats : purchases;
      return {
        publisherPlatform, platformPosition:position.join(" "), objectiveGroup:campaign.channel,
        spendMinor, impressions, linkClicks, ctr:impressions ? linkClicks / impressions : null,
        metaResults, comparable:metaResults>=10 && impressions>=100,
        costPerMetaResultMinor:metaResults ? Math.round(spendMinor / metaResults) : null,
        hotLeads:isWa ? hot : null, costPerHotLeadMinor:isWa && hot ? Math.round(spendMinor / hot) : null,
        eligible:isWa && hot > 0, note:"Setiap campaign simulasi memakai satu penempatan."
      };
    });
    return {placements, currencyOffset:1};
  }

  let records = [];
  const priorityBadge = r => chip(...priorities[r.priority]);
  function pipeline(rows = demoSales(false).rows) {
    records = rows;
    heat=false;
    shown.clear();
    return LensUI.pipelineSummary(rows)+`<section class="panel pipeline-panel">
      <header class="pipeline-toolbar"><h2>Pipeline WhatsApp <span class="pipeline-count">${rows.length} lead</span></h2>
      <div class="pipeline-tools"><button type="button" class="button secondary" id="fl-mode">Menurut minat</button><label class="input-control">${icon("search")}<input id="fl-find" type="search" placeholder="Cari lead atau topik" aria-label="Cari lead"></label>
      <a class="button secondary" href="/dashboard/prioritas">Tindak lanjut</a></div></header>
      <div id="fl-board">${board(rows)}</div></section>`;
  }

  let heat=false;
  const shown=new Map();
  function more(key,total){
    const remaining=total-(shown.get(key)||4);
    return remaining>0?`<button class="button secondary fl-more" data-fl-more="${key}">Lihat ${Math.min(remaining,12)} lagi · ${remaining} tersisa</button>`:"";
  }
  function board(rows) {
    if(heat){
      return '<div class="pipeline-board">'+["COLD","WARM","HOT",null].map(temp=>{
        const lane=rows.filter(r=>active(r) && (r.temperature??null)===temp);
        if(!temp && !lane.length) return "";
        return '<section class="pipeline-column lead-'+(temp||"cold").toLowerCase()+'"><header class="pipeline-lane-header"><h3><i class="pipeline-dot"></i>'+label(temperatures,temp)+'</h3><span class="pipeline-count">'+lane.length+' lead</span></header><ul class="pipeline-lane-cards">'+lane.slice(0,shown.get(String(temp))||4).map(r=>
          '<li><button type="button" class="pipeline-card" data-fl-lead="'+safe(r.id)+'">'+pipelineIdentity({alias:nameOf(r)},stages[r.stage])+'<span class="pipeline-line">'+safe(r.topic||r.nextAction)+'</span></button></li>').join("")+'</ul>'+more(String(temp),lane.length)+'</section>';
      }).join("")+'</div>';
    }
    const lanes = [
      ["CHAT_STARTED","cold"], ["REPLIED","warm"], ["QUALIFIED","hot"],
      ["CLOSING","warm"], ["CLOSED","hot"], ["LOST","cold"]
    ];
    return `<div class="pipeline-board fl-board">${lanes.map(([stage,tone])=>{
      const items=rows.filter(row=>row.stage===stage);
      const value=items.reduce((n,r)=>n+(r.dealValueMinor??0),0);
      return `<section class="pipeline-column lead-${tone}"><header class="pipeline-lane-header"><h3><i class="pipeline-dot"></i>${stages[stage]}</h3><span class="pipeline-count">${items.length}</span></header>
      ${stage==="CLOSED" && value ? info("Nilai tercatat "+moneyText(value)):""}
      ${items.length ? `<ul class="pipeline-lane-cards">${items.slice(0,shown.get(stage)||4).map(row=>`<li><button type="button" class="pipeline-card" data-fl-lead="${safe(row.id)}">
        ${pipelineIdentity({alias:nameOf(row)},row.campaignName||"Tanpa atribusi")}
        <span class="pipeline-line">${chip(levelOf(row),tempClass(levelOf(row)))} ${active(row)?priorityBadge(row):""}</span>
        ${stage==="CLOSED"&&row.dealValueMinor!=null?`<span class="vi-sale-value">${moneyText(row.dealValueMinor)}</span>`:""}
        <span class="pipeline-line">${icon("message-circle")}${safe(active(row)?row.topic||row.nextAction:row.lastStageReason||stages[stage])}</span>
      </button></li>`).join("")}</ul>${more(stage,items.length)}`:'<p class="pipeline-empty">Belum ada lead.</p>'}</section>`;
    }).join("")}</div>`;
  }
  document.addEventListener("input",e=>{
    if(e.target.id==="fl-find") $("#fl-board").innerHTML=board(records.filter(r=>
      [nameOf(r),r.topic,r.campaignName,r.id].join(" ").toLowerCase().includes(e.target.value.trim().toLowerCase())));
  });
  function audience() {
    records=demoSales(state.route==="prioritas").rows.map(r=>{
      const sample=leads.find(l=>l.id===r.id);
      return {...r,minutes:sample.minutes,mood:sample.mood};
    });
    return LensUI.audience(records);
  }
  async function detail(id) {
    let r=records.find(x=>String(x.id)===String(id));
    try {
      if (live()) {
        const data=await bridge().request("/api/leads/"+encodeURIComponent(id));
        r={...r,...data,...data.followUp,reason:data.latestAssessment?.reason,quote:data.latestAssessment?.quote};
        r.stageHistory=r.stageHistory?.length?r.stageHistory:[{stage:r.stage,at:data.latestAssessment?.at||new Date().toISOString(),reason:data.latestAssessment?.reason||"Tahap saat ini"}];
        r.nextAction=r.nextAction||"Periksa percakapan dan lanjutkan tindak lanjut.";
      } else r=demoSale(leads.find(x=>x.id===id),demoHistory());
      const timeline=r.stageHistory.map(x=>`<li>${dateText(x.at)} · ${stages[x.stage]} ${safe(x.reason)}</li>`).join("");
      const messages=r.trail.map(m=>`<p class="vi-chat ${m.direction==="INBOUND"?"in":"out"}"><b>${m.direction==="INBOUND"?"Lead":"CS"}</b> · ${safe(m.body||"Isi tidak tersedia")}${m.at?`<small class="vi-chat-date">${dateText(m.at)}</small>`:""}</p>`).join("");
      showDialog(safe(nameOf(r)),`<div class="insight-tags">${priorityBadge(r)}${chip(levelOf(r),tempClass(levelOf(r)))}</div>
        ${fields([["Campaign",r.campaignName],["Kreatif",r.creativeName],["Tahap",stages[r.stage]],["Nilai",moneyText(r.dealValueMinor)]])}
        ${explanation(safe(r.nextAction),"Langkah berikutnya")}
        <form id="fl-edit" class="fl-form">
        <label>Tahap penjualan<select name="stage">${Object.entries(stages).map(([v,t])=>`<option value="${v}" ${v===r.stage?"selected":""}>${t}</option>`).join("")}</select></label>
        <label>Nilai transaksi (${safe(currencyCode())})<input type="number" name="amount" min="0" step="${1/amountUnit()}" value="${r.dealValueMinor==null?"":r.dealValueMinor/amountUnit()}"></label>
        <label>Catatan atau bukti konfirmasi<input name="reason" maxlength="500" placeholder="Misalnya nomor pesanan atau alasan batal"></label>
        <button class="button primary">Simpan perubahan</button><small role="alert"></small></form>
        <h3>Riwayat penjualan</h3><ul class="fl-history vi-history">${timeline||"<li>Belum ada perubahan tahap.</li>"}</ul>
        <h3>Bukti percakapan</h3>${info(safe(r.reason||"Menunggu penilaian"))}${messages||"<p>Pesan belum tersedia.</p>"}`);
      const form=$("#fl-edit");
      form.onsubmit=async e=>{
        e.preventDefault();
        const stage=form.elements.stage.value;
        const reason=form.elements.reason.value.trim();
        const amount=form.elements.amount.value;
        const dealValueMinor=amount===""?null:Math.round(Number(amount)*amountUnit());
        const feedback=form.querySelector("small");
        if(stage!==r.stage && ["CLOSED","LOST"].includes(stage) && !reason) {
          feedback.textContent="Isi bukti konfirmasi atau alasan tidak jadi terlebih dahulu.";return;
        }
        const submit=form.querySelector("button");
        submit.disabled=true;
        try {
          if(live()) {
            await bridge().request("/api/leads/"+id,{method:"PATCH",body:JSON.stringify({stage,reason,dealValueMinor,expectedUpdatedAt:r.updatedAt})});
          } else {
            const history=demoHistory();
            history[id]=[{stage,at:new Date().toISOString(),dealValueMinor,reason},...(history[id]||[])];
            localStorage.setItem(demoKey,JSON.stringify(history));
          }
          $("#dialog").close();
          render();
          toast("Tahap penjualan tersimpan.");
        } catch(err) {feedback.textContent=err.message;submit.disabled=false;}
      };
    } catch(err) {toast(err.message);}
  }
  document.addEventListener("click",e=>{
    if(e.target.id==="fl-mode") {
      heat=!heat;
      e.target.textContent=heat?"Menurut tahap":"Menurut minat";
      $("#fl-find").dispatchEvent(new Event("input",{bubbles:true}));
    }
    const lane=e.target.closest("[data-fl-more]")?.dataset.flMore;
    if(lane){
      const col=e.target.closest(".pipeline-column");
      const index=[...col.parentElement.children].indexOf(col);
      const n=shown.get(lane)||4;
      shown.set(lane,n+12);
      $("#fl-find").dispatchEvent(new Event("input",{bubbles:true}));
      document.querySelectorAll("#fl-board .pipeline-column")[index]?.querySelectorAll("[data-fl-lead]")[n]?.focus({preventScroll:true});
      return;
    }
    const b=e.target.closest("[data-fl-lead]");
    if(b) detail(b.dataset.flLead);
  });
  const penempatan=(report=demoPlacements())=>LensUI.placements(report);
  return {pipeline,audience,penempatan,leadButton,detail};
})();
