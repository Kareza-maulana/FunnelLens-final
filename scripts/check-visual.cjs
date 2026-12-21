// Run with Bun against the seeded local server. No writes to lead or alert data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const business=process.env.FUNNELLENS_DEMO==="grosir";
const capture=process.env.FUNNELLENS_SCREENSHOTS;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:["--disable-gpu","--disable-background-networking"]});
 const origin=new URL("/",process.env.FUNNELLENS_DEMO_URL||"http://127.0.0.1:3180/").href;
 const url=new URL("/app",origin).href;
 const routes="ringkasan funnel kebocoran kecepatan penempatan tracking lead pipeline prioritas percakapan kreatif kejenuhan kualitas bandingkan peringatan laporan pengaturan".split(" ");
 let issues=0,checks=0,visits=0,requests=0;
 const error=(...t)=>{issues++;console.log("ERROR",...t)};
 try {
 for(const live of [true,false]){
   const page=await browser.newPage({viewport:{width:1440,height:960}});
   page.setDefaultTimeout(7500);
   page.on("pageerror",e=>error(e.message,e.stack?.slice(0,230)));
   page.on("response",r=>{if(r.url().startsWith(origin+"api/"))requests++;if(r.status()>=400&&r.url().startsWith(origin))error(r.status(),r.url())});
   await page.goto(url+(live?business?"?demo=grosir#kebocoran":"?demo=server":""));
   if(live)await page.waitForFunction(s=>document.querySelector("#account")?.value===(s?"act_demo_grosir":"act_demo_funnellens") && document.querySelector(".vi-trend"),business);
   if(live && business && !await page.locator(".vi-step.warn").count())error("no WA leak");
   for(const width of [1440,390,768,360]){
    await page.setViewportSize({width,height:width>500?960:844});
    console.log(live,width);
    for(const route of routes){
     await page.goto(url+"#"+route);
     await page.waitForFunction(r=>state.route===r && document.querySelector("#main .page-content")&&!document.querySelector("#main")?.innerText.includes("Memuat data"),route);
     await page.waitForTimeout(140);
     const audit=await page.evaluate(()=>({
       overflow:document.documentElement.scrollWidth-window.innerWidth,
       len:document.querySelector("#main").innerText.length,
       error:document.querySelector("#main").innerText.includes("belum bisa dimuat"),
       tables:document.querySelectorAll("#main table").length,
       invalid:/NaN|undefined|\[object Object\]/.test(document.querySelector("#main").innerText),
       clipped:[...document.querySelectorAll(".vi-box,.vi-results,.vi-widget,.vi-tile,.vi-head,.vi-summary,.vi-row,.vi-duo")].filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>el.className+":"+el.scrollWidth+"/"+el.clientWidth).slice(0,3)
     }));
     if(audit.overflow>2||audit.error||audit.len<30||audit.invalid||audit.tables||audit.clipped.length)error(live,width,route,JSON.stringify(audit));
     visits++;
     if(capture&&live&&(width===1440||width===390&&["funnel","kreatif","ringkasan","prioritas","penempatan"].includes(route)))await page.screenshot({timeout:18000,animations:'disabled',path:capture+(business?"/sim":"/v")+width+route+".png"});
     if(width===768 || width===360) continue;
     if(width===390&&!["lead","ringkasan","penempatan","bandingkan","funnel"].includes(route)) continue;
     async function click(sel,waitFor){
       const el=page.locator(sel).first();await el.click(); if(waitFor)await page.locator(waitFor).first().waitFor();checks++;
     }
     const close=()=>click("#dialog [data-action=close]");
     try{
      if(route==="ringkasan"||route==="laporan"){
       await click('[data-vkey="metric"][data-vval="0"]');
       await page.locator("[data-point]").nth(1).hover();
       if(route==="ringkasan"){
         await click("[data-vkey=view][data-vval=campaign]",".vi-conversions .vi-compare");
         await click("[data-vkey=view][data-vval=path]",".ov-rings");
       }
       if(!await page.locator(".vi-trend output").innerText().then(t=>t.includes("Rp")))error("chart",route);
       if(route==="laporan"){const d=page.waitForEvent("download");await click('[data-action="download"]');console.log((await d).suggestedFilename());}
      }
      if(["funnel","kebocoran"].includes(route)){
       await click(".vi-step:last-child");
       await click(live?"[data-fl-stage]":"[data-stage]","#dialog[open]");await close();
       await click("[data-channel=web]",".vi-flow");await click(".vi-step:last-child");
       await click("[data-channel=wa]",".vi-flow");
      }
      if(route==="penempatan"){
        await click('[data-vkey=metric][data-vval=ctr]');await click(".vi-ranks button:last-child");await click('[data-vkey=channel][data-vval=web]');
        if(await page.getByText("Kualitas lead WhatsApp").count())error("channel");
      }
      if(["lead","prioritas","percakapan","kecepatan"].includes(route)){
        await click(".vi-legend button");await click(".vi-contact","#fl-edit");await close();
        await page.locator("[data-vkey=q]").fill("abc-no-match");
        if(await page.locator(".vi-contact").count())error("search",route);
        await page.locator("[data-vkey=q]").fill(""); await click("button.vi-ring");
      }
      if(live && business && width===1440) {
        if(route==="pipeline"){
           await click(".fl-more");
           await page.locator("#fl-find").fill("Nadya");
           if((await page.locator(".pipeline-card").count())!==1)error("pipeline search");
           await page.locator("#fl-find").fill("");
        }
        if(route==="prioritas"){
          await click(".vi-contact","#fl-edit");
          if(!(await page.locator("#dialog").innerText()).includes("Koperasi Tunas"))error("lead evidence");
          await close();
          await click('[data-vkey=page][data-vval="1"]');
        }
        if(route==="kejenuhan" && await page.locator(".vi-slope").count()!==45)error("creative list");
        if(route==="kebocoran"){
          await click("[data-channel=web]",".vi-flow");
          if(!(await page.locator(".vi-step.warn").innerText()).includes("Pembelian") ||
             !(await page.locator(".vi-step.warn").innerText()).includes("-16,24"))error("website leak");
          await click("[data-channel=wa]",".vi-flow");
        }
      }
      if(route==="pipeline"){await click("#fl-mode");await click("#fl-mode");await click(".fl-board [data-fl-lead]","#fl-edit");await close();}
      if(["kreatif","kejenuhan","kualitas"].includes(route)&&(live||route!=="kreatif")){
        await click(live?"[data-asset]":"[data-creative]","#dialog[open]");await close();
      }
      if(route==="bandingkan"){await click("[data-toggle]");await click('[data-vkey=channel][data-vval=web]');}
      if(route==="tracking") await click("details summary");
      if(route==="peringatan" && live) await click('[data-vkey=status][data-vval=critical]');
      if(route==="pengaturan" && live) await click(".vi-source summary");
      if(route==="kejenuhan") await click('[data-vkey=status][data-vval=Jenuh]');
      if(route==="kecepatan") {
        await page.selectOption('select[data-vkey=sort]',"name");
        if(!(await page.locator(".vi-contact").count())) error("sort");
      }
      if(route==="kreatif" && live)await click(".vi-box details summary");
      if(route==="bandingkan" && !live) {
        await click("[data-compare-type=ab]");await click("[data-compare-type=obs]");
      }
      if(route==="penempatan" && live){
        await page.selectOption("#period","30");
        await page.waitForSelector(".vi-ranks");
        await page.selectOption("#campaign",business?"sim_kaus_c3":"camp_demo_web");
        await page.waitForSelector(".vi-ranks");
        if((await page.locator("#main").innerText()).includes("Kualitas lead WhatsApp"))error("web filter");
        await page.selectOption("#campaign","all");
        await page.waitForSelector(".vi-ranks");
        await page.selectOption("#period","7");
        await page.waitForSelector(".vi-ranks");
      }
      if(route==="ringkasan"){
        if(live && !business && !(await page.locator(".ov-ring-key").innerText()).includes("74,5%")) error("website conversion");
        await click(".vi-campaign",".vi-campaign");
        if(await page.locator(".vi-campaign").count()!==1)error("campaign selection");
        await click(".vi-campaign",".vi-campaign");
      }
     } catch(e){error(live,route,e.message.slice(0,170));await page.keyboard.press("Escape")}
    }
   }
   await page.close();
 }
 } finally{await browser.close()}
 console.log({visits,checks,issues,requests});
 if(issues)process.exitCode=1;
})().catch(e=>{console.log(e.message,e.stack?.slice(0,300));process.exitCode=1});
