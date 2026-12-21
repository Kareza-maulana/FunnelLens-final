import {describe,expect,it} from "bun:test";
import {conversations,deliveries} from "../../scripts/scenario-data";
import {DEFAULT_SNAPSHOT_END,SCENARIO_NOW,SCENARIO_ACCOUNT_ID,resolvePeriod} from "@shared/period";
import {followUp} from "@shared/follow-up";

describe("Langkah Grosir simulation",()=>{
    const daily=deliveries();
    const leads=conversations(daily);
    it("keeps deterministic cohorts and event times inside the scenario",()=>{
        expect(resolvePeriod({id:SCENARIO_ACCOUNT_ID,timezoneName:"Asia/Jakarta"},{days:7}).until).toBe(DEFAULT_SNAPSHOT_END);
        expect(new Set(daily.map(d=>d.date)).size).toBe(120);
        expect(new Set(leads.map(l=>l.ref)).size).toBe(leads.length);
        expect(leads.every(l=>l.messages.every((msg,i)=>msg.at.getTime()<=SCENARIO_NOW && (!i || msg.at>=l.messages[i-1].at)))).toBe(true);
        expect(leads.every(l=>l.history.every((event,i)=>event.at.getTime()<=SCENARIO_NOW && (!i || event.at>=l.history[i-1].at)))).toBe(true);
        expect(leads.every(l=>l.messages.some(m=>m.inbound && m.text===l.quote && m.at.getTime()===l.lastIn.getTime()))).toBe(true);
        expect(leads.every(l=>l.stage==="CLOSED"?l.closedAt && l.amount:l.closedAt===null && l.amount===null)).toBe(true);
    });
    it("keeps both bottlenecks visible while preserving first-contact attribution",()=>{
        const now=leads.filter(l=>l.d.ago<7);
        const old=leads.filter(l=>l.d.ago>=7&&l.d.ago<14);
        const reply=(list:typeof now)=>list.filter(l=>l.reply).length/list.length;
        expect(reply(old)-reply(now)).toBeGreaterThan(.15);
        const checkout=(offset:number)=>{
            const rows=daily.filter(d=>d.web&&d.ago>=offset&&d.ago<offset+7);
            return rows.reduce((n,d)=>n+d.events.purchase,0)/rows.reduce((n,d)=>n+d.events.add_to_cart,0);
        };
        expect(checkout(7)-checkout(0)).toBeGreaterThan(.15);
        expect(now.filter(l=>l.level==="HOT"&&l.waiting)).toHaveLength(4);
        expect(now.every(l=>!l.d.web)).toBe(true);
    });
    it("uses a buying cue only if it refers to the latest inbound message",()=>{
        const sample=leads.find(l=>l.name.startsWith("Nadya"))!;
        const row={stage:sample.stage,temperature:sample.level,closedAt:null,firstSeenAt:sample.seen,firstRepliedAt:sample.reply,
            lastInboundAt:sample.lastIn,lastOutboundAt:sample.reply,responseType:sample.type,quote:sample.quote,eventAt:sample.lastIn};
        expect(followUp(row,SCENARIO_NOW)).toMatchObject({waitingMinutes:96,priority:"SEGERA"});
        expect(followUp(row,SCENARIO_NOW).nextAction).toContain("invoice");
        expect(followUp({...row,eventAt:sample.seen},SCENARIO_NOW).nextAction).not.toContain("invoice");
    });
});
