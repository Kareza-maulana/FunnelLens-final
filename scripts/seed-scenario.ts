import {queryClient as sql} from "@db/index";
import {DEFAULT_SNAPSHOT_END, SCENARIO_ACCOUNT_ID as account, SCENARIO_NOW, resolvePeriod} from "@shared/period";
import {campaigns, assets, adId, setId, creativeId, campaignId, deliveries, conversations} from "./scenario-data";

const tenant="00000000-0000-4000-8000-000000000001";
const stamp=new Date(SCENARIO_NOW).toISOString();
const accountName="Simulasi · Langkah Grosir";
const active="ACTIVE";

function* chunks<T>(items:T[]) {
    for(let i=0;i<items.length;i+=300) yield items.slice(i,i+300);
}

async function seed(){
    if(process.env.NODE_ENV==="production" || !["127.0.0.1","localhost","::1"].includes(process.env.DATABASE_HOST??""))
        throw new Error("Simulasi hanya dijalankan pada PostgreSQL lokal.");
    const daily=deliveries(), people=conversations(daily);
    await sql.begin(async tx=>{
        const [owner]=await tx`select id from users where tenant_id=${tenant} and email='demo@funnellens.test'`;
        if(!owner) throw new Error("Workspace contoh lokal belum tersedia.");
        const [prior]=await tx`select tenant_id from ad_accounts where id=${account}`;
        if(prior) {
            if(prior.tenant_id!==tenant) throw new Error("ID simulasi sudah digunakan oleh workspace lain.");
            console.log("Akun sudah tersedia. Data dan perubahan pengguna dipertahankan.");
            return;
        }
        await tx`insert into ad_accounts (id,tenant_id,name,currency,currency_offset,timezone_name,is_selected)
            values (${account},${tenant},${accountName},'IDR',100,'Asia/Jakarta',false)`;
        await tx`insert into campaigns ${tx(campaigns.map((name,i)=>({
            id:campaignId(i), account_id:account, name, objective:i>=3?"OUTCOME_SALES":"OUTCOME_LEADS",status:active
        })))}`;
        await tx`insert into ad_sets ${tx(campaigns.map((name,i)=>({
            id:setId(i),account_id:account,campaign_id:campaignId(i),name:"Audiens · "+name,status:active,objective_group:i>=3?"web":"wa"
        })))}`;
        await tx`insert into ad_creatives ${tx(assets.map(([camp,name],i)=>({
            id:creativeId(i),account_id:account,name,title:name,status:active,object_type:i%3!==2?"VIDEO":"IMAGE",
            video_length_seconds:i%3!==2?[15,20,30,25][i%4]:null,
            body:camp>=3?"Paket kaus kaki sekolah 6 pasang mulai Rp119.000. Cek ukuran dan belanja hari ini.":
                camp===2?"Khusus mitra toko, restok kaus kaki mulai Rp54.000 per lusin untuk 30 lusin. Chat untuk cek stok.":
                "Kaus kaki sekolah langsung dari pabrik untuk reseller. Harga mulai Rp54.000 per lusin. Minta katalog via WhatsApp.",
            call_to_action_type:camp>=3?"SHOP_NOW":"WHATSAPP_MESSAGE"
        })))}`;
        await tx`insert into ads ${tx(assets.map(([camp,name],i)=>({
            id:adId(i),account_id:account,campaign_id:campaignId(camp),adset_id:setId(camp),creative_id:creativeId(i),name,status:active
        })))}`;
        const tracking=new Map<string,Record<string,number>>();
        for(const batch of chunks(daily)){
            const rows=batch.map(d=>({
                account_id:account,level:"ad",entity_id:adId(d.i),ad_id:adId(d.i),campaign_id:campaignId(d.camp),adset_id:setId(d.camp),
                date:d.date,attribution_window:"7d_click",spend_minor:d.spend,impressions:d.impressions,reach:d.reach,
                clicks:Math.round(d.clicks*1.23),inline_link_clicks:d.clicks,
            }));
            const inserted=await tx`insert into ad_insights_daily ${tx(rows.map((r,j)=>{
                const d=batch[j];
                const plays=d.video?Math.round(d.impressions*(.35+.035*(d.i%5))):null;
                return {...r,currency:"IDR",currency_offset:100,frequency:d.impressions/d.reach,ctr:d.clicks/d.impressions,
                    fetched_at:stamp,is_final:true,video_play_actions:plays,
                    video_3_sec_watched_actions:plays?Math.round(plays*.72):null,
                    video_thruplay_watched_actions:plays?Math.round(plays*(.17+.04*(d.i%4))):null,
                    video_p25_watched_actions:plays?Math.round(plays*.53):null,
                    video_p50_watched_actions:plays?Math.round(plays*.37):null,
                    video_p75_watched_actions:plays?Math.round(plays*.24):null,
                    video_p100_watched_actions:plays?Math.round(plays*.14):null};
            }))} returning id,ad_id,date::text`;
            const ids=new Map(inserted.map(r=>[r.ad_id+r.date,r.id]));
            await tx`insert into ad_insight_actions ${tx(batch.flatMap(d=>Object.entries(d.events).map(([k,n])=>({
                insight_daily_id:ids.get(adId(d.i)+d.date),action_type:k,count:n,value_minor:k==="purchase"?n*d.orderValue:null,
            }))))}`;
            await tx`insert into ad_insights_breakdown_daily ${tx(rows.map((r,j)=>{
                const d=batch[j];
                return {...r,publisher_platform:d.platform,platform_position:d.position,impression_device:"all",
                    breakdown_hash:d.platform+"_"+d.position,actions:JSON.stringify(Object.entries(d.events).map(([action_type,value])=>({action_type,value:String(value)})))};
            }))}`;
            for(const d of batch) {
                const t=tracking.get(d.date)??{PageView:0,ViewContent:0,AddToCart:0,Purchase:0,Lead:0};
                if(d.web) {
                    t.PageView+=d.events.landing_page_view;
                    t.ViewContent+=d.events.view_content;
                    t.AddToCart+=d.events.add_to_cart;
                    t.Purchase+=d.events.purchase;
                } else t.Lead+=d.contacts;
                tracking.set(d.date,t);
            }
        }
        await tx`insert into pixel_sources (id,account_id,pixel_id,name,capi_configured,emq_avg,last_synced_at)
            values ('sim_kaus_pixel',${account},'sim_pixel_kaus','Langkah Grosir · Pixel simulasi',true,8.2,${stamp})`;
        for(const batch of chunks([...tracking].flatMap(([date,t])=>Object.entries(t).map(([event_name,n],i)=>({
            account_id:account,date,event_name,browser_count:Math.round(n*.93),server_count:n,dedup_rate:.97-i*.006,
            match_quality:8.8-i*.2,status:"NORMAL"
        }))))) await tx`insert into tracking_health_daily ${tx(batch)}`;

        for(const batch of chunks(people)){
            const rows=batch.map(l=>({
                account_id:account,external_id:l.ref,name:l.name,phone_masked:"Sim · "+l.ref,
                campaign_id:campaignId(l.d.camp),adset_id:setId(l.d.camp),ad_id:adId(l.d.i),creative_id:creativeId(l.d.i),
                source_platform:l.d.platform,source_position:l.d.position,attribution_method:"ctwa_referral",attribution_confidence:"tinggi",
                attribution_note:"Rujukan iklan simulasi",temperature:l.level,stage:l.stage,first_message:l.first,
                first_seen_at:l.seen.toISOString(),first_replied_at:l.reply?.toISOString()??null,qualified_at:l.qualifyingAt?.toISOString()??null,closed_at:l.closedAt?.toISOString()??null,
                deal_value_minor:l.amount,currency:"IDR",created_at:l.seen.toISOString(),
                updated_at:new Date(Math.max(l.messages[l.messages.length-1].at.getTime(),l.history[l.history.length-1]?.at.getTime()??0)).toISOString()
            }));
            const inserted=await tx`insert into leads ${tx(rows)} returning id,external_id`;
            const ids=new Map(inserted.map(r=>[r.external_id,r.id]));
            const messages=batch.flatMap(l=>l.messages.map((msg,i)=>{
                const timed=msg.inbound && l.reply && msg.at>l.reply;
                return {lead_id:ids.get(l.ref),wamid:"sim_kaus_"+l.ref+"_"+i,direction:msg.inbound?"INBOUND":"OUTBOUND",
                    sender_role:msg.inbound?"LEAD":"CS",body:msg.text,sent_at:msg.at.toISOString(),ad_id:adId(l.d.i),creative_id:creativeId(l.d.i),
                    response_type:msg.inbound&&msg.at===l.lastIn?l.type:null,topic:msg.inbound?l.topic:null,
                    replied_at:timed?l.reply!.toISOString():null,pair_method:timed?"reply":null,
                    response_seconds:timed?Math.round((msg.at.getTime()-l.reply!.getTime())/1000):null};
            }));
            await tx`insert into conversation_messages ${tx(messages)}`;
            const assessments=batch.flatMap(l=>{
                const one=l.lastIn===l.firstSignal;
                const initial={lead_id:ids.get(l.ref),level:l.initial,confidence:"sedang",applied:true,rule_version:"sim-grosir-1",model:"simulation",
                    event_at:l.firstSignal.toISOString(),created_at:l.firstSignal.toISOString(),quote:l.second,reason:one?l.reason:"Minat awal dari pertanyaan ketersediaan dan harga.",
                    topic:one?l.topic:"Stok",response_type:one?l.type:"Tanya lanjut",prior_level:null as string|null};
                return one?[initial]:[initial,{...initial,level:l.level,prior_level:l.initial,event_at:l.lastIn.toISOString(),created_at:l.lastIn.toISOString(),
                    confidence:"tinggi",quote:l.quote,reason:l.reason,topic:l.topic,response_type:l.type}];
            });
            await tx`insert into lead_assessments ${tx(assessments)}`;
            const milestones=batch.flatMap(l=>l.level==="COLD"?[]:[
                {lead_id:ids.get(l.ref),level:"WARM",first_at:(l.initial==="COLD"?l.lastIn:l.firstSignal).toISOString()},
                ...(l.level==="HOT"?[{lead_id:ids.get(l.ref),level:"HOT",first_at:(l.initial==="HOT"?l.firstSignal:l.lastIn).toISOString()}]:[])
            ]);
            if(milestones.length)await tx`insert into lead_milestones ${tx(milestones)}`;
            const history=batch.flatMap(l=>l.history.map((event,i)=>({
                lead_id:ids.get(l.ref),from_stage:l.history[i-1]?.stage??"CHAT_STARTED",stage:event.stage,occurred_at:event.at.toISOString(),
                reason:event.reason,deal_value_minor:event.stage==="CLOSED"?l.amount:null
            })));
            if(history.length)await tx`insert into lead_stage_events ${tx(history)}`;
        }
        console.log({account,days:tracking.size,ads:assets.length,leads:people.length,messages:people.reduce((n,l)=>n+l.messages.length,0)});
    });
    const {AlertEvaluateService}=await import("@/modules/alerts/evaluate.service");
    const {AggregationCache}=await import("@infra/cache");
    await new AggregationCache().invalidateAccount(account);
    const result=await new AlertEvaluateService().run(tenant,account,resolvePeriod({id:account,timezoneName:"Asia/Jakarta"},{days:7}));
    console.log({snapshot:DEFAULT_SNAPSHOT_END,alerts:result.alerts.map(a=>a.ruleKey)});
}
if(import.meta.main) {
    try { await seed(); }
    catch(e) { console.error(e instanceof Error?e.message.slice(0,300)+" "+e.stack?.split("\n").filter(s=>s.includes("seed-scenario.ts")).join():"Seed gagal");process.exitCode=1; }
    finally { await sql.end(); }
    process.exit(process.exitCode??0);
}
