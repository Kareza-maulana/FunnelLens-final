import {describe,expect,it} from "bun:test";
import {placementReport} from "@/modules/dashboard";
import {followUp} from "@shared/follow-up";

const ad = {ad:"a", platform:"instagram", position:"feed", channel:"wa", spend:50000, impressions:4000, clicks:200};
const leads = {ad:"a",total:14,assessed:10,hot:4,closed:2};
describe("Sales decisions", () => {
    it("counts each lead once and withholds ambiguous placement results", () => {
        const report=placementReport([ad,{...ad,position:"story"}],[leads,{...leads,ad:null,total:3}]);
        expect(report.ambiguousLeads).toBe(14);
        expect(report.unattributedLeads).toBe(3);
        for (const row of report.placements) {
            expect(row.ctr).toBe(0.05);
            expect(row.hotRate).toBeNull();
            expect(row.costPerClosedLeadMinor).toBeNull();
        }
    });
    it("uses mature assessments for Hot and confirmed sales for closing", () => {
        const [row]=placementReport([ad],[leads]).placements;
        expect(row.hotRate).toBe(0.4);
        expect(row.costPerHotLeadMinor).toBe(12500);
        expect(row.costPerClosedLeadMinor).toBe(25000);
        expect(placementReport([ad],[{...leads,assessed:9}]).placements[0].eligible).toBe(false);
        expect(placementReport([{...ad,channel:"web"}],[leads]).placements[0].hotLeads).toBeNull();
    });
    it("compares reported Meta results without assigning a closing to a mixed placement", () => {
        const one={...ad,results:10,complete:true};
        const report=placementReport([one,{...one,position:"story",results:5}],[leads]);
        expect(report.placements[0]).toMatchObject({metaResults:10,costPerMetaResultMinor:5000,comparable:true,closedLeads:null});
        expect(report.placements[1].comparable).toBe(false);
        const [web]=placementReport([{...one,channel:"web"}],[]).placements;
        expect(web).toMatchObject({metaResults:10,comparable:true,hotLeads:null});
    });
    it("suppresses incomplete results without turning missing values into zero", () => {
        const partial=placementReport([{...ad,results:10,complete:false}],[leads]);
        expect(partial.placements[0]).toMatchObject({metaResults:null,closedLeads:null,comparable:false});
        expect(partial.ambiguousLeads).toBe(14);
        const [missing]=placementReport([{...ad,results:10},{...ad,ad:"b",results:null}],[]).placements;
        expect(missing.costPerMetaResultMinor).toBeNull();
        expect(missing.metaResults).toBeNull();
        expect(placementReport([{...ad,results:0}],[]).placements[0].metaResults).toBe(0);
    });
    it("prioritizes a new request even when a previous message was answered", () => {
        const r={firstSeenAt:new Date(0),firstRepliedAt:new Date(500),lastInboundAt:new Date(60000),
            lastOutboundAt:new Date(500),responseType:"Komitmen",closedAt:null,stage:"CLOSING",temperature:"HOT"} as const;
        expect(followUp(r,180000)).toMatchObject({priority:"SEGERA",waitingMinutes:2});
        expect(followUp({...r,stage:"LOST"},180000).priority).toBe("SELESAI");
        expect(followUp({...r,lastOutboundAt:new Date(120000)},180000).waitingMinutes).toBeNull();
    });
});
