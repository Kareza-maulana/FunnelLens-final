import {addDays} from "@shared/dates";
import {DEFAULT_SNAPSHOT_END, SCENARIO_NOW} from "@shared/period";

export const campaigns = [
    "Grosir sekolah · Jawa", "Rekrut reseller · Nasional", "Pesan ulang · Mitra",
    "Katalog keluarga · Website", "Keranjang tertunda · Website",
];
export const campaignId = (i:number) => "sim_kaus_c"+i;
export const adId = (i:number) => "sim_kaus_a"+i;
export const creativeId = (i:number) => "sim_kaus_k"+i;
export const setId = (i:number) => "sim_kaus_s"+i;
const placements = [
    ["instagram","reels"],["instagram","feed"],["facebook","feed"],
    ["instagram","story"],["facebook","reels"],["facebook","story"],
];
export const assets = [
    // Campaign, creative, position, daily impressions, link CTR, CPM in rupiah, Hot propensity, fatigue, days
    [0,"Diskon lusinan • 3 warna",2,4600,.027,18500,.19,.53,65],
    [0,"Dari mesin rajut ke toko",0,3850,.022,21300,.38,0,120],
    [0,"Panduan ukuran seragam",1,3100,.018,17500,.29,.19,54],
    [1,"Buka toko dengan 12 lusin",3,3250,.021,20600,.27,0,120],
    [1,"Cerita mitra Bandung",0,2750,.024,18800,.42,0,84],
    [1,"Hitung margin reseller",2,3550,.016,15200,.18,0,120],
    [2,"Stok putih siap kirim",1,2400,.029,27100,.56,0,120],
    [2,"Harga mitra sampai Jumat",3,2200,.026,24600,.40,.38,45],
    [3,"Paket keluarga 6 pasang",0,4900,.021,20200,0,0,120],
    [3,"Katun sejuk untuk sekolah",2,3700,.019,16500,0,.34,62],
    [3,"Coba ketahanan karet",1,2900,.024,21400,0,0,75],
    [4,"Lanjutkan pesanan kemarin",3,2300,.031,25200,0,0,120],
    [4,"Ongkir hemat akhir bulan",2,2400,.022,19400,0,.18,60],
    [1,"Unboxing paket pertama",4,1250,.017,16600,.26,0,4],
    [1,"Motif olahraga baru",5,1150,.014,14800,.20,0,25],
] as const;

function random(seed:number) {
    let x=seed>>>0;
    return () => {
        x=(Math.imul(x,1664525)+1013904223)>>>0;
        return x/4294967296;
    };
}
const round=Math.round;
export function deliveries() {
    const data=[];
    for(let ago=119;ago>=0;ago--) {
        const date=addDays(DEFAULT_SNAPSHOT_END,-ago);
        for(const [i,[camp,name,slot,imps,baseCtr,cpm,hot,decline,days]] of assets.entries()){
            if(ago>=days) continue;
            const rng=random((ago+181)*7951+i*41771);
            const [platform,position]=placements[slot];
            const web=camp>=3;
            const weekend=[0,6].includes(new Date(date).getUTCDay());
            const ramp=Math.max(0,1-ago/16);
            const traffic=(weekend?(web?1.19:.76):1)*(date.endsWith("-25")?1.14:1);
            const impressions=round(imps*traffic*(.84+.32*rng()));
            const wear=ramp*decline;
            const frequency=1.10+.14*rng()+wear*2.9;
            const reach=round(impressions/frequency);
            const clicks=round(impressions*baseCtr*(1-wear)*(.94+.12*rng()));
            const spend=round(impressions*cpm/1000*(.96+.08*rng())*(1+wear*.58))*100;
            const chats=web?0:Math.max(1,round(clicks*(camp===2?.098:.077)*(.82+.36*rng())));
            const lpv=round(clicks*(.78+.12*rng()));
            const views=round(lpv*(.68+.12*rng()));
            const carts=round(views*(camp===4?.36:.22)*(.84+.32*rng()));
            const conversion=(camp===4?.46:.35)*(ago<7?(camp===3?.40:.62):ago<14?.92:1);
            const purchases=round(carts*conversion*(.83+.34*rng()));
            const events:Record<string,number>=web?
                {landing_page_view:lpv,view_content:views,add_to_cart:carts,purchase:purchases}:
                {"onsite_conversion.messaging_conversation_started_7d":chats};
            const contacts=web?0:chats-(chats>2 && rng()<.17?1:0);
            data.push({i,camp,name,web,date,ago,platform,position,impressions,reach,clicks,spend,events,
                contacts,hot,video:i%3!==2,orderValue:(camp===4?169000:119000)*100});
        }
    }
    return data;
}
type Delivery=ReturnType<typeof deliveries>[number];
type Level="HOT"|"WARM"|"COLD";
type Stage="CHAT_STARTED"|"REPLIED"|"QUALIFIED"|"CLOSING"|"CLOSED"|"LOST";
const people=["Ayu","Nadia","Rini","Wahyu","Teguh","Yuni","Sari","Vina","Dimas","Nisa","Hasan","Bagas","Rina","Riko","Tari","Maya","Siska","Andi","Agus","Endah","Ardi","Fajar","Nia","Erik","Dewi","Irfan","Retno","Dita","Surya","Yeni","Rika","Aji"];
const stores=["Toko Melati","Koperasi Pelajar","Seragam Jaya","Kios Cendana","Serba Sport","Toko Berkah","Bintang Kids","Mitra Sandang","Lapak Ceria","Kios Mentari","Aneka Seragam","Pojok Sekolah","Toko Cahaya","Koperasi Mandiri","Langkah Kecil","Rumah Grosir","Pasar Baru","Kios Nusantara","Toko Abadi","Griya Seragam"];
const cities=["Bekasi","Surabaya","Bandung","Malang","Depok","Kediri","Bogor","Kudus","Serang","Semarang","Magelang","Jakarta","Solo","Cimahi","Tegal","Klaten","Madiun","Cirebon","Garut","Sleman"];
const closingCases=[
    ["Nadya · Koperasi Tunas","Bandung",50,"Tolong kirim invoice atas nama Koperasi Tunas untuk 50 lusin. Saya transfer DP malam ini.",96],
    ["Fikri · Seragam Prima","Bekasi",32,"Saya setuju 32 lusin hitam. Bisa kirim nomor rekening dan total dengan ongkir?",72],
    ["Wulan · Toko Pagi","Surabaya",24,"Bisa tahan stok 24 lusin sampai besok pagi? Surat pesanan sudah disetujui.",48],
    ["Arya · Kios Merdeka","Solo",18,"Sudah cocok dengan sampelnya. Buatkan nota 18 lusin, ya.",19],
] as const;
const minutes=(time:Date,n:number)=>new Date(time.getTime()+n*60000);

export function conversations(data:Delivery[]) {
    const leads=[];
    for(const d of data)for(let j=0;j<d.contacts;j++){
        const rng=random(137842+d.i*7741+d.ago*447541+j*17171);
        const pick=<T>(values:readonly T[])=>values[Math.floor(rng()*values.length)];
        const slot=[6,1,4,3].indexOf(d.i);
        const example=d.ago===0 && j===0 && slot>=0 ? closingCases[slot]:undefined;
        const city=example?.[1]??pick(cities);
        const name=example?.[0]??pick(people)+" · "+pick(stores)+" "+city;
        const qty=example?.[2]??pick([6,12,12,15,18,20,24,30,36,40,50,60]);
        const product=pick(["putih polos SD","hitam SMP","putih garis biru","olahraga pendek","katun ukuran SMA"]);
        const unit=qty>=30?54000:qty>=12?59500:64000;
        const amount=qty*unit*100;
        const ref=d.date.replaceAll("-","").slice(2)+"-"+d.i+"-"+j;
        const seen=example?new Date(SCENARIO_NOW-(example[4]+95)*60000):
            minutes(new Date(d.date+"T01:00:00Z"),Math.floor(rng()*545));
        const replyChance=d.ago<7?[.48,.68,.90][d.camp]:d.ago<14?.90:.952;
        const replied=!!example||rng()<replyChance;
        const delay=example?4:1+Math.floor(rng()**2*(d.ago<7?(d.camp===0?156:76):36));
        const reply=replied?minutes(seen,delay):null;
        const hot=(!!example||rng()<d.hot)&&replied;
        const cold=!hot&&rng()<.41;
        const level:Level=hot?"HOT":cold?"COLD":"WARM";
        const qualified=replied && (!!example||hot||(!cold&&rng()<.57));
        const pending=!!example||(qualified&&hot&&rng()<.68);
        const closed=!example&&qualified&&rng()<(hot?.54:.13)*(d.ago<7?(d.camp===2?.42:.62):1);
        const lost=!example&&!closed&&(d.ago>12||rng()<(d.ago>6?.81:cold?.63:.17));
        const stage:Stage=closed?"CLOSED":lost?"LOST":pending?"CLOSING":qualified?"QUALIFIED":replied?"REPLIED":"CHAT_STARTED";
        const startWarm=hot&&replied&&rng()<.44;
        const initial:Level=replied && !cold && (d.i+j*3+d.ago)%17===0?"COLD":startWarm?"WARM":level;
        const ask=pick(["Halo, saya lihat iklannya.","Selamat siang, Kak.","Boleh minta katalog?","Mau cek stok grosir.","Saya dari "+city+"."]);
        const first=ask+" "+(d.camp===2?"Saya mau restok ":"Ada kaus kaki ")+product+" untuk "+qty+" lusin?";
        const second=initial==="HOT"?"Kalau stok siap, saya langsung pesan. Bisa dibantu hitung totalnya?":
            initial==="COLD"?"Saya masih bandingkan beberapa toko, belum tentu pesan.":"Berapa harga grosir dan minimal pembeliannya?";
        const type=!replied&&!lost?(cold?"Menunda":"Tanya lanjut"):closed||example?"Komitmen":lost?"Menolak":hot?"Komitmen":cold?"Menunda":pick(["Tanya lanjut","Keberatan","Menunda","Tanya lanjut"]);
        const topic=closed?"Pembayaran":lost?pick(["Harga","Jadwal kirim","Pemasok lain","Kebutuhan batal"]):example?"Invoice":hot?"Pemesanan":type==="Keberatan"?"Ongkir":type==="Menunda"?"Jadwal pembelian":"Stok dan ukuran";
        const lastQuote=example?.[3]??(closed?"Pembayaran untuk "+qty+" lusin sudah saya transfer. Mohon dicek ya.":
            lost?({"Harga":"Harga masih di atas anggaran kami.","Jadwal kirim":"Kami butuh besok, jadi belum bisa ambil.","Pemasok lain":"Sudah pesan ke pemasok lain, terima kasih.","Kebutuhan batal":"Maaf, pesanan sekolah dibatalkan."} as Record<string,string>)[topic]:
            hot?pick(["Saya ambil "+qty+" lusin. Bisa kirim hari ini?","Tolong hitungkan total sampai "+city+", saya siap bayar.","Boleh kirim tagihannya ke sini? Jumlahnya sudah cocok."]):
            type==="Keberatan"?"Ongkir ke "+city+" lumayan mahal. Ada pilihan kargo?":type==="Menunda"?"Saya cek dulu stok di toko, nanti saya kabari.":"Boleh campur "+product+" dengan ukuran lain?");
        const quote=!replied&&!lost?second:lastQuote;
        const reason=closed?"Pembeli mengirim kabar pembayaran. Tim sudah memeriksanya.":lost?"Calon pembeli membatalkan pesanan karena "+topic.toLowerCase()+".":
            hot?"Jumlah pesanan jelas dan pembeli meminta langkah transaksi.":type==="Keberatan"?"Calon pembeli masih mempertimbangkan biaya kirim.":cold?"Belum ada keputusan untuk membeli.":"Ada pertanyaan tentang harga, ukuran atau stok.";
        const firstSignal=minutes(seen,(10+(j*7+d.i*3+d.ago)%44)/60);
        const lastIn=quote===second?firstSignal:example?minutes(seen,95):reply?minutes(reply,3+Math.floor(rng()*32)):minutes(seen,1);
        const qualifyingAt=qualified?minutes(reply!,2):null;
        const settledAt=minutes(lastIn,4+Math.floor(rng()*24));
        const waiting=!closed&&!lost&&(!!example||!reply||(rng()<(d.ago===0?.5:.07)&&!hot));
        const firstAnswer=`Stok tersedia, Kak. Untuk ${qty} lusin, harganya Rp${unit.toLocaleString("id-ID")} per lusin. Boleh minta alamat kirim di ${city}?`;
        const follow=closed?"Pembayaran sudah kami terima. Pesanan "+ref+" sedang dikemas.":lost?"Baik, terima kasih sudah mengabari.":
            hot?"Saya kirim rincian pesanan "+ref+" sekarang. Kami tunggu konfirmasinya.":type==="Keberatan"?"Bisa lewat kargo. Saya bantu cek tarifnya.":"Bisa, Kak. Saya kirim katalog lengkapnya ya.";
        // Historical leads have a longer decision cycle. Keep the last day's records within the snapshot.
        const end=minutes(settledAt,d.ago>2 && (lost||closed)?Math.floor(rng()*2650):0);
        const messages=[
            {at:seen,text:first,inbound:true},
            {at:firstSignal,text:second,inbound:true},
            ...(reply?[{at:reply,text:firstAnswer,inbound:false}]:[]),
            ...(quote!==second?[{at:lastIn,text:quote,inbound:true}]:[]),
            ...(waiting||!reply?[]:[{at:settledAt,text:follow,inbound:false}])
        ];
        const history:{stage:Stage;at:Date;reason:string}[]=[];
        if(reply)history.push({stage:"REPLIED",at:reply,reason:"CS menjawab pertanyaan stok."});
        if(qualifyingAt)history.push({stage:"QUALIFIED",at:qualifyingAt,reason:"Jumlah, ukuran dan tujuan kirim diketahui."});
        if(qualified&&(pending||closed))history.push({stage:"CLOSING",at:lastIn,reason:"Pembeli meminta rincian pesanan."});
        if(closed||lost)history.push({stage,at:end,reason:closed?"Pembayaran terverifikasi · INV-"+ref:topic+" · "+quote});
        leads.push({d,ref,name,seen,reply,qualifyingAt,level,initial,firstSignal,lastIn,stage,closedAt:closed?end:null,
            amount:closed?amount:null,first,quote,second,topic,type,reason,messages,history,waiting,example:!!example});
    }
    return leads;
}
