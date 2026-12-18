const PAL=["#1E3A5F","#5A7896","#A9B8C8","#0F766E","#2FA394","#93D5CA","#C2793A","#7A93AD","#3E5C7C","#BFE5DE","#8A6D3B","#DCE3EB"];
const SECPAL=["#1E3A5F","#3E5C7C","#6A84A0","#97A9BE","#BCC8D6","#DCE3EB","#2FA394","#0F766E","#93D5CA","#C2793A","#7A93AD","#5A7896"];
const STATUSES=["Screening","Monitoring","Approached","Under evaluation","Due diligence","On hold","Declined"];
const OWN=["Founder-owned","Private equity-backed","Venture-backed","Corporate carve-out","Listed","Other / unknown"];
const MODELS=["Recurring SaaS","Managed services","Licence & maintenance","Project / consulting","Hybrid","Other"];
const SUBS=["Vertical SaaS","Cybersecurity","Data & analytics","Cloud infrastructure","Managed IT services","Other"];
const CX=["Low","Low–Medium","Medium","Medium–High","High"];
const SUBC={"Vertical SaaS":"#0F766E","Cybersecurity":"#1E3A5F","Data & analytics":"#C2793A","Cloud infrastructure":"#6A84A0","Managed IT services":"#B9C4D0"};
const OKINDS=[{v:"caps",l:"Close capability gap"},{v:"rec",l:"Recurring revenue at least"},{v:"margin",l:"EBITDA margin at least"},{v:"segMax",l:"Segment share at most"},{v:"intl",l:"Revenue outside home market at least"}];
const KEY="acquisition-atlas-workspace-v2";
const BANDS=[[0,0],[1,1],[3,2],[8,3],[15,4],[30,5]];
const BANDTXT="£1m = 1 · £3m = 2 · £8m = 3 · £15m = 4 · £30m+ = 5";
const revScore=v=>{if(v==null||v<=0)return 0;for(let i=1;i<BANDS.length;i++){const a=BANDS[i-1],b=BANDS[i];if(v<=b[0])return a[1]+(v-a[0])/(b[0]-a[0])*(b[1]-a[1])}return 5};
const r05=v=>Math.round(Math.min(5,Math.max(0,v))*2)/2;
const DEMO_EV={msp:{basis:"evidence",segs:["msp"],geos:[],gm:28,bench:30,overlay:0,why:"Scale operator with mature NOC and service desk"},cloud:{basis:"evidence",segs:["cloud"],geos:[],gm:34,bench:35,overlay:0.5,why:"Premier hyperscaler partner status and in-house platform engineering not reflected in revenue alone"},cyber:{basis:"evidence",segs:["security"],geos:[],gm:18,bench:35,overlay:0,why:"Mostly resold licences; no in-house SOC"},software:{basis:"evidence",segs:["software"],geos:[],gm:null,bench:75,overlay:1,why:"Internal automation tooling exists but is not yet productised or sold"},data:{basis:"judgement",why:"Small BI team inside professional services; no separate revenue line"},ai:{basis:"judgement",why:"Pilot automation projects only; no dedicated team"},europe:{basis:"evidence",segs:[],geos:["benelux","dach","nordics","iberia"],gm:null,bench:30,overlay:-0.5,why:"Revenue comes from a single Dutch client served from the UK; no local team"}};
const W={High:5,Medium:3,Low:1};
const uid=()=>Math.random().toString(36).slice(2,9);
const nz=v=>v===null||v===undefined||v===""||(typeof v==="number"&&!isFinite(v));
const F=(v,s)=>({v:nz(v)?null:+v,s:s||"c"});
const fv=f=>f&&!nz(f.v)&&!isNaN(+f.v)?+f.v:null;
const div=(a,b)=>(a==null||b==null||!b||!isFinite(a/b))?null:a/b;
const m1=v=>v==null||!isFinite(v)?"—":(v<0?"−£":"£")+Math.abs(v).toFixed(1)+"m";
const pc=v=>v==null||!isFinite(v)?"—":(v*100).toFixed(1)+"%";
const pc0=v=>v==null||!isFinite(v)?"—":Math.round(v*100)+"%";
const xx=v=>v==null||!isFinite(v)?"n/m":v.toFixed(1)+"x";
const dm=v=>v==null||!isFinite(v)?"":(v>=0?"+":"−")+"£"+Math.abs(v).toFixed(1)+"m";
const dpt=v=>v==null||!isFinite(v)?"":(Math.abs(v)<0.0005?"±0.0":(v>0?"+":"−")+Math.abs(v*100).toFixed(1))+" pts";
const cxCol=c=>/High/.test(c||"")?"#8A4B0F":(c==="Medium"?"#3E5C7C":"#0F766E");
const PRESETS={down:{syn:50,attr:8,norm:-10,integ:50,val:10},base:{syn:100,attr:0,norm:0,integ:0,val:0},up:{syn:120,attr:0,norm:0,integ:0,val:-5}};
const normH=h=>String(h||"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
const csvEsc=v=>{const s=v==null?"":String(v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const parseCSV=txt=>{const rows=[];let row=[],cell="",q=false;for(let i=0;i<txt.length;i++){const ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else{if(ch==='"')q=true;else if(ch===","){row.push(cell);cell=""}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&txt[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell=""}else cell+=ch}}if(cell!==""||row.length){row.push(cell);rows.push(row)}return rows.filter(r=>r.some(c=>String(c).trim()!==""))};
const parseNum=s=>{const t=String(s==null?"":s).trim();if(t==="")return {v:null};const c=t.replace(/[£$€,%\s]/g,"").replace(/m$/i,"");const n=parseFloat(c);return isNaN(n)||!/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(c)?{v:null,bad:true}:{v:n}};
const blankTarget=()=>({id:uid(),demo:false,codename:"",name:"",desc:"",sub:"Vertical SaaS",hq:"",presence:"",ownership:"Founder-owned",model:"Recurring SaaS",status:"Screening",fin:{rev:F(null),ebitdaR:F(null),ebitdaN:F(null),rec:F(null),growth:F(null),ev:F(null),mult:F(null),netDebt:F(null)},valBasis:"ev",segs:{},geos:{},secs:{},caps:{},customers:"",expansion:"",ip:"",deal:{cs:F(null),rs:F(null),margin:F(40,"e"),integ:F(null),fee:F(3,"e")},cx:"Medium",risks:[],thesis:"",oneLine:"",synNote:"",integList:[],dd:[],notes:"",dir:"",created:Date.now()});

const DEMO=[
{id:"atlas",name:"Project Halden",co:"Halden Software BV",sub:"Vertical SaaS",hq:"Utrecht, NL",presence:"Netherlands, UK, Nordics, Germany",st:"Under evaluation",own:"Founder-owned",model:"Recurring SaaS",desc:"Cloud-native property and asset management software for social housing providers across the Netherlands, UK and Nordics.",rev:15,er:4.3,ebitda:4,growth:14,rec:90,ev:32,nd:2,e:["netDebt"],cs:0.8,rs:1.0,integ:1.5,cx:"Medium–High",dir:"Platform pivot: software and Europe",segs:{software:15},geo:{uk:4,benelux:8.5,nordics:1.5,dach:1},sec:{house:11,pub:3,prof:1},caps:{software:4.5,europe:4,data:2.5,ai:1.5,cloud:2,msp:0.5,cyber:0.5},customers:"Social housing providers and housing associations",expansion:"Benelux and Nordic customer base; foothold for DACH",ip:"Proprietary property and asset management platform; owned codebase across three core modules",
thesis:"Turns Meridian from a UK services business into a software-and-services group. Halden brings a mission-critical platform with 90% recurring revenue and an established Benelux and Nordic customer base, giving Meridian proprietary IP and a foothold in continental Europe in one transaction. It is the boldest of the three flagship options and uses most of the budget.",
oneLine:"Becomes a software-led group with a real European business. Biggest step-change, biggest cheque.",
risks:["Customer concentration: the top 10 housing associations make up about 38% of ARR","Dutch public-procurement cycles may slow renewals and price increases","Founder-led product roadmap, so keeping the CTO and two lead architects is critical","Uses about 69% of the acquisition budget all-in, which limits further deals"],
dd:["What share of ARR is on multi-year contracts, and what are renewal rates by cohort?","How much R&D is capitalised, and what is EBITDA once capitalised development is normalised?","Can Meridian's cloud platform replace Halden's hyperscaler hosting contract by year 2?","How realistic is cross-selling Halden into Meridian's UK public-sector base?","Do key customer contracts contain change-of-control clauses?"],
il:["Run Halden as a standalone software unit with its own product leadership","Move hosting onto Meridian cloud over 18–24 months (the main cost synergy)","Consolidate finance, HR and back-office systems; keep the Dutch entity for customer contracts","Build a UK go-to-market team for housing associations"],
synNote:"Cost: hosting migration and back-office consolidation (£0.8m). Revenue: managed hosting and security services sold to Halden customers.",
notes:"Proceed subject to: (1) QoE confirming the treatment of capitalised R&D; (2) retention packages for the CTO and lead architects; (3) price no higher than the maximum acceptable EV under the downside case."},
{id:"nova",name:"Project Nova",co:"Sentinel Cyber Ltd",sub:"Cybersecurity",hq:"Manchester, UK",presence:"UK, Ireland",st:"Approached",own:"Founder-owned",model:"Managed services",desc:"Managed detection and response, penetration testing and compliance services for UK mid-market organisations, delivered from a 24/7 security operations centre.",rev:8,ebitda:2,growth:22,rec:80,ev:18,nd:-1,cs:0.5,rs:2.0,integ:0.8,cx:"Low–Medium",dir:"Security-led services deepening",segs:{security:8},geo:{uk:7,ie:1},sec:{fin:3,pub:2,hlth:1.5,prof:1.5},caps:{cyber:4.5,msp:3,cloud:2,ai:1.5,data:1},customers:"UK mid-market financial services, public sector and healthcare",expansion:"Ireland",ip:"Proprietary SOC playbooks and detection content; tooling is mostly licensed",
thesis:"Closes Meridian's most urgent capability gap. Nova's 24/7 SOC and MDR services can be cross-sold to Meridian's c.400 managed-services customers, turning security from a resale line into a high-margin recurring practice. Low integration risk and a modest price leave room in the budget for a second deal.",
oneLine:"Stays a UK services group, but a much more defensible one. Lowest risk, and leaves budget for another deal.",
risks:["The revenue synergy case depends on cross-selling into Meridian's base, and conversion is unproven","Tight UK cyber talent market: SOC analyst attrition is about 18%","Does little for the software, Europe or recurring revenue objectives","Two clients make up about 20% of revenue"],
dd:["What is SOC analyst attrition, and how much of delivery depends on contractors?","How many Meridian customers already buy security from third parties?","Which tooling licences (SIEM, EDR) transfer, and at what cost?","What is the pipeline of compliance-driven work (NIS2, DORA, Cyber Essentials)?","Are there unresolved incident-response liabilities?"],
il:["Fold into Meridian as a Security Services division within 6 months","Combine SOC and NOC monitoring tools and shifts (the main cost synergy)","Train Meridian account managers to cross-sell MDR","Low systems complexity: both run similar PSA and ticketing platforms"],
synNote:"Cost: combined NOC/SOC operations and tooling (£0.5m). Revenue: MDR cross-sold to Meridian customers (£2.0m at the incremental margin).",
notes:"Proceed subject to: (1) evidence of cross-sell demand from at least 20 named Meridian accounts; (2) retention for the SOC leadership team; (3) earn-out linked to synergy revenue."},
{id:"orion",name:"Project Orion",co:"Lumen Analytics Ltd",sub:"Data & analytics",hq:"Edinburgh, UK",presence:"UK, Ireland, Norway",st:"Monitoring",own:"Venture-backed",model:"Hybrid",desc:"Data platform engineering and proprietary predictive-analytics modules for healthcare and retail clients, with a growing applied-AI practice.",rev:6,ebitda:1.5,growth:25,rec:65,e:["rec"],ev:12,cs:0.3,rs:0.8,integ:0.6,cx:"Medium",dir:"Data and AI differentiation",segs:{data:6},geo:{uk:4.5,ie:1,nordics:0.5},sec:{hlth:2,retail:2,fin:1,mfg:1},caps:{data:4.5,ai:4,software:3,cloud:2.5},customers:"Healthcare and retail data teams",expansion:"Limited: Ireland and one Nordic client",ip:"Four predictive-analytics modules; ownership of models trained on client data to be confirmed",
thesis:"Positions Meridian for the next wave of demand: data platforms and applied AI. Orion adds scarce data-engineering talent and proprietary analytics modules that set Meridian's cloud offering apart, at the lowest entry price of the three flagship options.",
oneLine:"Becomes a more differentiated, more technical UK group. A cheap option on AI demand with modest financial impact.",
risks:["Key-person risk: the founders lead most client relationships and the AI practice","Only about 65% recurring (estimate), so project revenue is lumpy","The AI market moves fast; proprietary modules may be overtaken by off-the-shelf tools","Smallest of the three: limited effect on the group's financial profile"],
dd:["What share of revenue comes from proprietary modules vs consulting days?","What retention terms apply to the founders and the 12 senior data engineers?","How defensible is the IP, and who owns models trained on client data?","Which Meridian cloud customers have live data-platform projects?","How have utilisation and billing rates moved over the past 8 quarters?"],
il:["Run as a Data & AI centre of excellence attached to the cloud division","Earn-out tied to retention and growth in module revenue","Bundle Orion analytics with Meridian cloud migrations","Few back-office savings; synergies come mostly from shared delivery"],
synNote:"Cost: shared delivery and office consolidation (£0.3m). Revenue: analytics bundled into cloud migrations.",
notes:"Proceed subject to: (1) founder lock-in of at least 3 years with an earn-out; (2) IP ownership confirmed; (3) treat it as a capability bolt-on alongside a larger platform deal."},
{id:"vega",name:"Project Vega",co:"Brightfield Managed Services",sub:"Managed IT services",hq:"Leeds, UK",st:"Monitoring",own:"Private equity-backed",model:"Managed services",desc:"Regional managed service provider supporting 220 SME and mid-market customers across Yorkshire and the North East.",rev:12,ebitda:1.8,growth:4,rec:55,ev:13,cs:0.9,rs:0.2,integ:0.9,cx:"Low",dir:"Scale consolidation",segs:{msp:10,prof:2},geo:{uk:12},sec:{prof:4,pub:3,retail:2,mfg:3},caps:{msp:4,cloud:3,cyber:1.5},thesis:"A classic buy-and-build consolidation: strong cost synergies from overlapping operations, but it deepens dependence on traditional IT services rather than reducing it.",oneLine:"More of the same: cheaper scale with strong cost synergies and no strategic shift.",risks:["Pushes the group further from its objective of reducing IT services dependency","Low growth (4%) and below-group margins"]},
{id:"lyra",name:"Project Lyra",co:"Kestrel Cloud GmbH",sub:"Cloud infrastructure",hq:"Munich, DE",st:"Screening",own:"Founder-owned",model:"Managed services",desc:"Sovereign private-cloud hosting and managed Kubernetes for German Mittelstand manufacturers.",rev:10,ebitda:1.8,growth:12,rec:75,ev:17,cs:0.6,rs:0.6,integ:1.4,cx:"High",dir:"European infrastructure footprint",segs:{cloud:10},geo:{dach:10},sec:{mfg:6,fin:2,prof:2},caps:{cloud:4,europe:3,msp:2,cyber:2},thesis:"Gives Meridian a credible DACH presence and data-sovereignty credentials, but overlaps with its existing cloud capability and carries high cross-border integration complexity.",oneLine:"Buys a European footprint in a capability Meridian already has.",risks:["German works council and language barriers complicate integration","Capability overlap limits strategic uplift beyond geography"]},
{id:"sirius",name:"Project Sirius",co:"Aegis Identity Ltd",sub:"Cybersecurity",hq:"Dublin, IE",st:"Screening",own:"Venture-backed",model:"Recurring SaaS",desc:"Identity and access management SaaS for regulated financial institutions in Ireland, the UK and Benelux.",rev:5,ebitda:0.6,growth:38,rec:92,ev:16,cs:0.3,rs:1.2,integ:0.7,cx:"Medium",dir:"Security software IP",segs:{software:3,security:2},geo:{ie:2,uk:2,benelux:1},sec:{fin:4,pub:1},caps:{cyber:4,software:3.5,europe:2,ai:1.5},thesis:"Strategically rich: security IP, software revenue and some European reach in one asset. But the price implies 27x current EBITDA, so the case rests on growth.",oneLine:"High-growth security software at a growth multiple.",risks:["Valuation of about 27x EBITDA leaves little margin for error","Early-stage profitability; growth must be sustained to justify the price"]},
{id:"draco",name:"Project Draco",co:"Pellworth Health Systems",sub:"Vertical SaaS",hq:"Bristol, UK",st:"Screening",own:"Private equity-backed",model:"Recurring SaaS",desc:"Patient-flow and community-care scheduling software used by NHS trusts and private providers.",rev:9,ebitda:2.2,growth:9,rec:85,ev:20,cs:0.5,rs:0.5,integ:1,cx:"Medium",dir:"UK vertical software",segs:{software:9},geo:{uk:9},sec:{hlth:8,pub:1},caps:{software:4,data:2.5,cloud:1.5},thesis:"Adds proprietary software and recurring revenue in a sector Meridian already serves, but concentrates exposure on NHS budgets and adds nothing in Europe.",oneLine:"Software without geographic diversification.",risks:["High dependence on NHS procurement and budgets","Raises healthcare sector concentration"]},
{id:"cygnus",name:"Project Cygnus",co:"Fjord Data AS",sub:"Data & analytics",hq:"Oslo, NO",st:"Screening",own:"Founder-owned",model:"Recurring SaaS",desc:"Energy and maritime analytics platform with machine-learning forecasting models.",rev:4,ebitda:0.5,growth:30,rec:70,ev:9,e:["rev","ev"],cs:0.2,rs:0.4,integ:0.6,cx:"Medium–High",dir:"Nordic data niche",segs:{data:4},geo:{nordics:4},sec:{mfg:2,prof:1,fin:1},caps:{data:4,ai:3.5,europe:2.5},thesis:"A low-cost entry into data, AI and the Nordics, though its energy and maritime focus sits far from Meridian's customer base.",oneLine:"A cheap niche option on data, AI and the Nordics.",risks:["Sector focus has little overlap with Meridian's customers","Small scale and remote management"]},
{id:"hydra",name:"Project Hydra",co:"Castellan SOC Services",sub:"Cybersecurity",hq:"Reading, UK",st:"Screening",own:"Private equity-backed",model:"Managed services",desc:"24/7 SOC-as-a-service and incident-response retainers for 140 mid-market clients.",rev:11,ebitda:1.9,growth:15,rec:85,ev:21,cs:0.7,rs:1.4,integ:0.9,cx:"Low–Medium",dir:"Security services at scale",segs:{security:11},geo:{uk:10,benelux:1},sec:{fin:3,prof:3,retail:2,pub:3},caps:{cyber:4,msp:3,cloud:2},thesis:"A larger alternative to Nova with higher recurring revenue, at a higher price and with a less specialist capability set.",oneLine:"A bigger, pricier route to cyber scale.",risks:["Price (11x) is above Nova for similar capability","Overlaps with Meridian's NOC operations"]},
{id:"pavo",name:"Project Pavo",co:"Northgate Automation",sub:"Data & analytics",hq:"Birmingham, UK",st:"Screening",own:"Founder-owned",model:"Project / consulting",desc:"Intelligent process automation and AI-agent deployment consultancy with reusable workflow IP.",rev:3.5,ebitda:0.4,growth:42,rec:45,multOnly:20,e:["rev","ebitdaR","growth","mult"],u:["ebitdaN"],cs:0.1,rs:0.6,integ:0.4,cx:"Medium",dir:"AI capability tuck-in",segs:{data:2,prof:1.5},geo:{uk:3.5},sec:{fin:1.5,prof:1,pub:1},caps:{ai:4.5,data:2.5,software:2},thesis:"A fast-growing AI automation tuck-in that strengthens Meridian's automation proposition, but it is mostly project revenue.",oneLine:"An AI talent acqui-hire.",risks:["Only 45% recurring, so it dilutes the recurring revenue mix","Value sits with a small team of specialists"]},
{id:"tucana",name:"Project Tucana",co:"Ostra Cloud Services SL",sub:"Cloud infrastructure",hq:"Madrid, ES",st:"Screening",own:"Private equity-backed",model:"Managed services",desc:"Managed cloud and hybrid-infrastructure provider for Iberian mid-market enterprises.",rev:7,ebitda:1.1,growth:10,rec:68,ev:10,u:["ev","ebitdaN","rs","integ"],e:["rec"],cs:0.4,rs:0.3,integ:1,cx:"High",dir:"Southern Europe entry",segs:{cloud:5,msp:2},geo:{iberia:7},sec:{retail:3,prof:2,mfg:2},caps:{cloud:3.5,msp:3,europe:3},thesis:"A low-cost route into Iberia, replicating Meridian's existing model in a new market, with limited capability uplift. Valuation guidance has not been received.",oneLine:"Geography without new capability.",risks:["High integration complexity for a small asset","Mostly duplicates existing capabilities"]},
{id:"rigel",name:"Project Rigel",co:"Vantage Field Software",sub:"Vertical SaaS",hq:"Cambridge, UK",st:"Monitoring",own:"Founder-owned",model:"Recurring SaaS",desc:"Field-service management SaaS for facilities and building-services contractors.",rev:6.5,ebitda:1.6,growth:18,rec:88,ev:15,cs:0.3,rs:0.6,integ:0.7,cx:"Low–Medium",dir:"UK vertical software",segs:{software:6.5},geo:{uk:5,benelux:1.5},sec:{prof:3.5,house:2,mfg:1},caps:{software:4,europe:1.5,data:1.5},thesis:"A clean, highly recurring software asset that addresses the software gap at a sensible price, with a small Dutch customer base.",oneLine:"Software IP at a fair price, mostly UK.",risks:["Smaller scale than Halden, so less impact on the group profile","Competitive market with US-backed rivals"]}];
const toT=(o,i)=>{const est=o.e||[],unk=o.u||[];const fd=(k,v)=>F(unk.indexOf(k)>=0?null:v,est.indexOf(k)>=0?"e":"c");
return {id:o.id,demo:true,source:"Demo dataset",codename:o.name,name:o.co,desc:o.desc,sub:o.sub,hq:o.hq,presence:o.presence||"",ownership:o.own||"Founder-owned",model:o.model||"Recurring SaaS",status:o.st||"Screening",
fin:{rev:fd("rev",o.rev),ebitdaR:fd("ebitdaR",o.er!=null?o.er:o.ebitda),ebitdaN:fd("ebitdaN",o.ebitda),rec:fd("rec",o.rec),growth:fd("growth",o.growth),ev:o.multOnly?F(null):fd("ev",o.ev),mult:o.multOnly?fd("mult",o.multOnly):F(null),netDebt:fd("netDebt",o.nd)},valBasis:o.multOnly?"mult":"ev",
segs:Object.assign({},o.segs),geos:Object.assign({},o.geo),secs:Object.assign({},o.sec),caps:Object.assign({},o.caps),customers:o.customers||"",expansion:o.expansion||"",ip:o.ip||"",
deal:{cs:fd("cs",o.cs),rs:fd("rs",o.rs),margin:F(40,"e"),integ:fd("integ",o.integ),fee:F(3,"e")},cx:o.cx,risks:(o.risks||[]).slice(),thesis:o.thesis||"",oneLine:o.oneLine||"",synNote:o.synNote||"",integList:(o.il||[]).slice(),dd:(o.dd||[]).slice(),notes:o.notes||"",dir:o.dir||"",created:i}};
const demoWS=()=>({v:2,mode:"demo",group:{name:"Meridian Technology Group",rev:50,ebitda:10,rec:60,budget:50,home:"uk"},
caps:[{id:"msp",name:"Managed IT services",cur:4.5,des:4.5,imp:1},{id:"cloud",name:"Cloud infrastructure",cur:4,des:4,imp:1},{id:"cyber",name:"Cybersecurity",cur:1.5,des:4,imp:5},{id:"software",name:"Proprietary software",cur:1,des:3.5,imp:5},{id:"data",name:"Data & analytics",cur:1.5,des:3,imp:3},{id:"ai",name:"AI & automation",cur:1,des:2.5,imp:3},{id:"europe",name:"European presence",cur:0.5,des:3,imp:5}],
segs:[{id:"msp",name:"Managed IT services",v:30},{id:"cloud",name:"Cloud infrastructure",v:14},{id:"prof",name:"Professional services",v:4},{id:"security",name:"Security services",v:2},{id:"software",name:"Proprietary software",v:0},{id:"data",name:"Data & analytics",v:0}],
geos:[{id:"uk",name:"United Kingdom",v:46},{id:"ie",name:"Ireland",v:3},{id:"benelux",name:"Benelux",v:1},{id:"dach",name:"DACH",v:0},{id:"nordics",name:"Nordics",v:0},{id:"iberia",name:"Iberia",v:0}],
secs:[{id:"pub",name:"Public sector",v:14},{id:"fin",name:"Financial services",v:11},{id:"hlth",name:"Healthcare",v:8},{id:"prof",name:"Professional services",v:9},{id:"retail",name:"Retail & logistics",v:5},{id:"mfg",name:"Manufacturing",v:3},{id:"house",name:"Housing & property",v:0}],
objs:[{id:"o1",text:"Expand cybersecurity capabilities",pr:"High",kind:"caps",caps:["cyber"]},{id:"o2",text:"Increase proprietary software revenue",pr:"High",kind:"caps",caps:["software"]},{id:"o3",text:"Increase recurring revenue to 75%",pr:"High",kind:"rec",target:75},{id:"o4",text:"Establish a stronger European presence",pr:"High",kind:"caps",caps:["europe"]},{id:"o5",text:"Improve group profitability",pr:"Medium",kind:"margin",target:22},{id:"o6",text:"Reduce dependency on traditional IT services",pr:"Medium",kind:"segMax",seg:"msp",target:50},{id:"o7",text:"Build data, analytics and AI differentiation",pr:"Medium",kind:"caps",caps:["data","ai"]}],
targets:DEMO.map(toT),scenarios:[],assump:{},rec:{},notes:{},hurdle:14,discount:0.5,pins:["atlas","nova","orion"],stress:Object.assign({},PRESETS.base),scen:"base",baseline:{locked:true,at:"2 December 2026"}});
const demoCaps=w=>{w.caps=w.caps.map(c=>Object.assign({},c,DEMO_EV[c.id]||{basis:"judgement",why:""}));return w};
const emptyWS=()=>({v:2,mode:"custom",group:{name:"",rev:null,ebitda:null,rec:null,budget:null,home:null},caps:[],segs:[],geos:[],secs:[],objs:[],targets:[],scenarios:[],assump:{},rec:{},notes:{},hurdle:14,discount:0.5,pins:[],stress:Object.assign({},PRESETS.base),scen:"base",baseline:{locked:false}});
const SECS0=["Public sector","Financial services","Healthcare","Professional services","Retail & logistics","Manufacturing"];
const TPLS={tech:{l:"Technology services",d:"Managed IT, cloud, security and software",caps:[["Managed IT services",30],["Cloud infrastructure",35],["Cybersecurity",35],["Proprietary software",75],["Data & analytics",45],["AI & automation",45],["International presence",30]],segs:["Managed services","Cloud","Professional services","Security services"],secs:SECS0},
software:{l:"Software",d:"SaaS, licence and platform businesses",caps:[["Core product platform",75],["Adjacent product modules",75],["Data & AI features",70],["Payments & embedded finance",60],["Go-to-market scale",70],["International presence",70],["Security & compliance",70]],segs:["Subscription","Licence & maintenance","Services","Payments"],secs:SECS0},
services:{l:"Business services",d:"Outsourcing, consulting and specialist services",caps:[["Service delivery scale",25],["Technology enablement",35],["Data & analytics",40],["Specialist expertise",40],["Sector coverage",30],["International presence",30],["Recurring contracts",30]],segs:["Recurring contracts","Project work","Consulting"],secs:SECS0},
blank:{l:"Blank",d:"Add your own capabilities",caps:[],segs:[],secs:[]}};
const STARTER=["Managed IT services","Cloud infrastructure","Cybersecurity","Proprietary software","Data & analytics","AI & automation","International presence"];

class Component extends DCLogic {
constructor(p){super(p);let ws=null,ok=true;
try{const raw=window.localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);if(o&&o.v===2&&Array.isArray(o.targets)&&Array.isArray(o.caps))ws=o}window.localStorage.setItem(KEY+"-probe","1");window.localStorage.removeItem(KEY+"-probe")}catch(e){ok=false}
if(!ws)ws=demoWS();
if(ws.targets.some(x=>x.id==="atlas"&&x.codename==="Project Atlas"))ws=Object.assign({},ws,{targets:ws.targets.map(x=>x.id!=="atlas"?x:JSON.parse(JSON.stringify(x).replace(/\bAtlas\b/g,"Halden"))).map(x=>x.id==="rigel"?Object.assign({},x,{risks:(x.risks||[]).map(r=>r.replace(/\bAtlas\b/,"Halden"))}):x)});
if(!ws.baseline)ws=Object.assign({},ws,{baseline:ws.mode==="demo"?{locked:true,at:"2 December 2026"}:{locked:false}});
if(ws.caps.length&&ws.caps.every(c=>c.impAuto===undefined)){ws=Object.assign({},ws);ws.caps=ws.caps.map(c=>{let m=0;(ws.objs||[]).forEach(o=>{if((o.kind||"caps")==="caps"&&(o.caps||[]).indexOf(c.id)>=0)m=Math.max(m,W[o.pr]||0)});return Object.assign({},c,{impAuto:(c.imp==null||c.imp===(m||1))})})}
if(ws.caps.length&&!ws.caps.some(c=>c.basis)){ws=Object.assign({},ws);if(ws.mode==="demo")demoCaps(ws);else ws.caps=ws.caps.map(c=>Object.assign({basis:"judgement",why:""},c))}
this._saved=ws;this.state={ws,storageOk:ok,screen:null,sel:(ws.targets[0]||{}).id||null,cmp:null,compare:false,uView:"table",filter:"all",statusF:"all",search:"",sort:"gap",gapSel:null,wiz:null,draft:null,confirm:null,csv:null,wsOpen:false,editPanel:null,newCat:{},scenName:"",activeScen:null,toast:"",capP:null,quick:false,ic:false,qErr:"",undo:null,tabs:{},moreOpen:false,assumOpen:false,qs:null,about:false,pasteKey:null,pasteTxt:"",hideSetup:false};}
componentDidUpdate(){const w=this.state&&this.state.ws;if(w&&w!==this._saved){this._saved=w;try{window.localStorage.setItem(KEY,JSON.stringify(w))}catch(e){}}}
renderVals(){
const self=this,S=this.state,ws=S.ws,G=ws.group,TT=ws.targets;
const lineOf=c=>{const L=[];(c.segs||[]).forEach(id=>{const x=ws.segs.find(s=>s.id===id);if(x)L.push({id,kind:"segs",name:x.name,v:+x.v||0})});(c.geos||[]).forEach(id=>{const x=ws.geos.find(s=>s.id===id);if(x)L.push({id,kind:"geos",name:x.name,v:+x.v||0})});return L};
const capEv=c=>{const basis=c.basis==="evidence"?"evidence":"judgement";if(basis!=="evidence"){const sc=r05(+c.cur||0);return {basis,score:sc,raw:sc,anchor:0,ov:0,why:c.why||""}}
const lines=lineOf(c);const rev=lines.reduce((a,l)=>a+l.v,0);const rs=revScore(rev);const gm=nz(c.gm)?null:+c.gm,bench=nz(c.bench)||+c.bench<=0?35:+c.bench;const mOn=gm!=null&&rev>=1;const ms=mOn?Math.min(5,Math.max(0,5*gm/(1.5*bench))):null;
const anchor=mOn?0.7*rs+0.3*ms:rs;const ov=+c.overlay||0;const raw=Math.min(5,Math.max(0,anchor+ov));return {basis,lines,rev,rs,gm,bench,mOn,ms,anchor,ov,raw,score:r05(raw),why:c.why||""}};
const impObj=c=>{let m=0,src=null;ws.objs.forEach(o=>{if((o.kind||"caps")==="caps"&&(o.caps||[]).indexOf(c.id)>=0&&W[o.pr]>m){m=W[o.pr];src=o}});return {v:m||1,src}};
const caps=ws.caps.map(c=>{const e=capEv(c);const io=impObj(c);const auto=c.impAuto!==false;return Object.assign({},c,{cur:e.score,ev:e,imp:auto?io.v:(+c.imp||1),impAuto:auto,impSrc:io.src})});
const screen=S.screen||this.props.startScreen||"profile";
const set=o=>()=>self.setState(o);
const setWS=fn=>self.setState(st=>({ws:fn(st.ws),undo:null}));
const askDel=(title,body,ok,fn)=>{const prev=S.ws;fn();const lbl=title.replace(/^Delete /,"Deleted ").replace(/^Remove /,"Removed ").replace(/\?$/,"").replace("this objective","objective");self.setState({undo:prev,toast:lbl})};
const updWS=patch=>setWS(w=>Object.assign({},w,patch));
const updG=patch=>setWS(w=>Object.assign({},w,{group:Object.assign({},w.group,patch)}));
const updT=(id,fn)=>setWS(w=>Object.assign({},w,{targets:w.targets.map(t=>t.id===id?fn(t):t)}));
const ask=(title,body,ok,fn)=>self.setState({confirm:{title,body,ok,fn}});
const dn=t=>t?(t.codename||t.name||"Untitled target"):"";
const tById=id=>TT.find(t=>t.id===id)||null;
const gRev=nz(G.rev)?null:+G.rev,gE=nz(G.ebitda)?null:+G.ebitda,gRec=nz(G.rec)?null:+G.rec,gBud=nz(G.budget)?null:+G.budget;
const gName=G.name||"Your acquiring group";
const homeGeo=ws.geos.find(x=>x.id===G.home)||null;
const homeName=homeGeo?homeGeo.name:"home market";
const gap=c=>Math.max(0,c.des-c.cur);
const totW=caps.reduce((a,c)=>a+c.imp*gap(c),0);
const disc=ws.discount==null?0.5:ws.discount;
const tCap=(t,c)=>(t.caps&&!nz(t.caps[c.id]))?+t.caps[c.id]:0;
const after=(t,c)=>Math.min(5,Math.max(c.cur,tCap(t,c)-disc));
const afterL=(l,c)=>l.reduce((m,t)=>Math.max(m,after(t,c)),c.cur);
const closedL=(l,c)=>Math.max(0,Math.min(gap(c),afterL(l,c)-c.cur));
const closure=l=>totW>0?caps.reduce((a,c)=>a+c.imp*closedL(l,c),0)/totW:null;
const tv=(t,k)=>fv(t.fin[k]);
const tNormE=t=>tv(t,"ebitdaN")!=null?tv(t,"ebitdaN"):tv(t,"ebitdaR");
const tEV=t=>{if(t.valBasis==="mult"){const m=tv(t,"mult"),e=tNormE(t);return m!=null&&e!=null&&e>0?m*e:null}return tv(t,"ev")};
const tMult=t=>{const ev=tEV(t),e=tNormE(t);return ev!=null&&e!=null&&e>0?ev/e:null};
const dvl=(t,k)=>t.deal?fv(t.deal[k]):null;
const def=t=>{const e=tNormE(t),m=tMult(t);return {mult:m,normE:e,evFixed:m==null?tEV(t):null,cs:dvl(t,"cs"),rs:dvl(t,"rs"),margin:dvl(t,"margin")!=null?dvl(t,"margin"):40,integ:dvl(t,"integ"),fee:dvl(t,"fee")!=null?dvl(t,"fee"):3,years:2}};
const A=id=>{const t=tById(id);return t?Object.assign(def(t),(ws.assump||{})[id]||{}):null};
const evOf=a=>a.mult!=null&&a.normE!=null&&a.normE>0?a.mult*a.normE:a.evFixed;
const setA=(id,k,v)=>setWS(w=>{const as=Object.assign({},w.assump);as[id]=Object.assign({},as[id]||{});as[id][k]=v;return Object.assign({},w,{assump:as})});
const missFor=t=>{const m=[];if(tv(t,"rev")==null)m.push("revenue");if(tNormE(t)==null)m.push("EBITDA");if(tEV(t)==null)m.push(t.valBasis==="mult"?"acquisition multiple":"enterprise value");if(tv(t,"rec")==null)m.push("recurring revenue %");return m};
const KEYF=[["rev","fin"],["ebitdaR","fin"],["ebitdaN","fin"],["rec","fin"],["growth","fin"],["netDebt","fin"],["cs","deal"],["rs","deal"],["integ","deal"]];
const complete=t=>{let n=KEYF.filter(k=>fv((t[k[1]]||{})[k[0]])!=null).length;n+=tEV(t)!=null?1:0;n+=caps.some(c=>tCap(t,c)>0)?1:0;n+=t.desc?1:0;return n/12};
const estCount=t=>KEYF.filter(k=>{const f=(t[k[1]]||{})[k[0]];return fv(f)!=null&&f.s==="e"}).length+((t.valBasis==="mult"?t.fin.mult:t.fin.ev)&&(t.valBasis==="mult"?t.fin.mult:t.fin.ev).s==="e"&&tEV(t)!=null?1:0);
const fig=(f,fmt)=>{const v=fv(f);return {t:v==null?"Unknown":fmt(v),tag:v!=null&&f.s==="e"?"est.":"",c:v==null?"#6B7787":"#17212F",fs:v==null?"italic":"normal"}};
const segVal=(t,field,id)=>+((t[field]||{})[id])||0;
const simL=(list,ovr)=>{ovr=ovr||{};const r={okRev:gRev!=null,okE:gE!=null,okEV:true,okRecT:true,miss:[],na:[],trev:0,tE:0,syn:0,rs:0,cs:0,ev:0,fees:0,integ:0,tRec:0,y1:0,netDebt:0,ndKnown:true,usedReported:[]};
list.forEach(t=>{const a=ovr[t.id]||A(t.id);const rev=tv(t,"rev");const nm=dn(t);
if(rev==null){r.okRev=false;r.miss.push(nm+": revenue")}else r.trev+=rev;
if(a.normE==null){r.okE=false;r.miss.push(nm+": EBITDA")}else{r.tE+=a.normE;if(tv(t,"ebitdaN")==null&&!(ws.assump[t.id]||{}).normE)r.usedReported.push(nm)}
const ev=evOf(a);if(ev==null){r.okEV=false;r.miss.push(nm+": valuation")}else{r.ev+=ev;r.fees+=ev*a.fee/100}
if(a.cs==null)r.na.push(nm+" cost synergies");if(a.rs==null)r.na.push(nm+" revenue synergies");if(a.integ==null)r.na.push(nm+" integration costs");
const cs=a.cs||0,rs=a.rs||0,se=cs+rs*a.margin/100;r.syn+=se;r.cs+=cs;r.rs+=rs;r.integ+=a.integ||0;r.y1+=se/Math.max(1,a.years);
const rec=tv(t,"rec");if(rec==null||rev==null){r.okRecT=false;if(rec==null)r.miss.push(nm+": recurring %")}else r.tRec+=rev*rec/100;
const nd=tv(t,"netDebt");if(nd==null)r.ndKnown=false;else r.netDebt+=nd});
r.revPF=r.okRev?gRev+r.trev:null;r.eStand=r.okE?gE+r.tE:null;r.ePost=r.eStand!=null?r.eStand+r.syn:null;r.revPost=r.revPF!=null?r.revPF+r.rs:null;
r.rec0=gRec!=null&&gRev!=null?gRev*gRec/100:null;r.rec0P=gRec!=null?gRec/100:null;r.recPF=r.rec0!=null&&r.okRecT&&r.okRev?r.rec0+r.tRec:null;r.recPct=div(r.recPF,r.revPF);
r.m0=div(gE,gRev);r.mPF=div(r.eStand,r.revPF);r.mPost=div(r.ePost,r.revPost);
r.evK=r.okEV?r.ev:null;r.head=r.okEV&&r.okE&&r.tE>0?r.ev/r.tE:null;r.synAdj=r.okEV&&r.okE&&r.tE+r.syn>0?r.ev/(r.tE+r.syn):null;
r.inv=r.okEV?r.ev+r.fees+r.integ:null;r.equity=r.okEV&&r.ndKnown?r.ev-r.netDebt:null;r.budUse=div(r.inv,gBud);r.left=r.inv!=null&&gBud!=null?gBud-r.inv:null;
r.contrib=r.okE?r.tE+r.syn:null;r.yld=div(r.contrib,r.inv);r.y1E=r.eStand!=null?r.eStand+r.y1:null;
const shareOf=(field,defs,pred)=>{if(r.revPF==null)return null;const gv=defs.filter(pred).reduce((s,d)=>s+(+d.v||0),0);const tvv=list.reduce((s,t)=>s+defs.filter(pred).reduce((x,d)=>x+segVal(t,field,d.id),0),0);return (gv+tvv)/r.revPF};
const share0=(defs,pred)=>gRev?defs.filter(pred).reduce((s,d)=>s+(+d.v||0),0)/gRev:null;
r.intl0=G.home?share0(ws.geos,d=>d.id!==G.home):null;r.intl=G.home?shareOf("geos",ws.geos,d=>d.id!==G.home):null;
r.segShare0=id=>share0(ws.segs,d=>d.id===id);r.segShare=id=>shareOf("segs",ws.segs,d=>d.id===id);
r.close=closure(list);return r};
const mix=(defs,field,list,pal)=>{const b=defs.map(d=>+d.v||0);const gAlloc=b.reduce((x,y)=>x+y,0);const gTot=gRev!=null?Math.max(gRev,gAlloc):gAlloc;const gUn=Math.max(0,gTot-gAlloc);
const a=defs.map((d,i)=>b[i]+list.reduce((s,t)=>s+segVal(t,field,d.id),0));let tUn=0;list.forEach(t=>{const rv=tv(t,"rev");if(rv!=null){const al=defs.reduce((s,d)=>s+segVal(t,field,d.id),0);tUn+=Math.max(0,rv-al)}});
const aTot=a.reduce((x,y)=>x+y,0)+gUn+tUn;const rows=defs.map((d,i)=>({name:d.name,c:pal[i%pal.length],bv:b[i],av:a[i]}));if(gUn+tUn>0.05)rows.push({name:"Unallocated",c:"#E3E7ED",bv:gUn,av:gUn+tUn,un:true});
return rows.filter(x=>x.av>0.0001||x.bv>0.0001).map(x=>{const bP=gTot?x.bv/gTot:0,aP=aTot?x.av/aTot:0,dd=aP-bP;return {name:x.name,c:x.c,bw:(bP*100).toFixed(2),aw:(aP*100).toFixed(2),b:pc0(bP),a:pc0(aP),bv:m1(x.bv),d:x.un?"":(bP===0&&aP>0?"New":dpt(dd)),dc:x.un?"#7A8797":(bP===0?"#0F766E":(dd>0.0005?"#0F766E":(dd<-0.0005?"#8A4B0F":"#7A8797")))}})};
const objCard=(list,r)=>ws.objs.map(o=>{let st,det="";const kind=o.kind||"caps";
if(kind==="caps"){const cl=(o.caps||[]).map(id=>caps.find(c=>c.id===id)).filter(Boolean);const gs=cl.filter(c=>gap(c)>0);if(!cl.length){st="No capability linked"}else if(!gs.length)st="No gap";else if(gs.every(c=>afterL(list,c)>=c.des))st="Addressed";else if(gs.some(c=>afterL(list,c)>c.cur))st="Partly addressed";else st="Not addressed";det=cl.map(c=>c.name+" "+c.cur.toFixed(1)+" → "+afterL(list,c).toFixed(1)).join(" · ")}
else{let b,a,lbl,good;if(kind==="rec"){b=r.rec0P;a=r.recPct;lbl="Recurring"}else if(kind==="margin"){b=r.m0;a=r.mPost;lbl="Post-synergy margin"}else if(kind==="segMax"){b=r.segShare0(o.seg);a=r.segShare(o.seg);const sg=ws.segs.find(x=>x.id===o.seg);lbl=(sg?sg.name:"Segment")+" share"}else{b=r.intl0;a=r.intl;lbl="Outside "+homeName}
const tg=(+o.target||0)/100;if(a==null||b==null){st="Insufficient data";det=lbl+": needs "+(list.length?"complete financials":"group data")}else{const up=kind!=="segMax";if(up?a>=tg:a<=tg)st="Met";else if(up?a>b+0.0005:a<b-0.0005)st="Improved";else if(Math.abs(a-b)<0.0005)st="Unchanged";else st="Worse";det=lbl+" "+pc(b)+" → "+pc(a)+" ("+(up?"target ":"max ")+(+o.target||0)+"%)"}}
const good=st==="Addressed"||st==="Met",mid=st==="Partly addressed"||st==="Improved",na=st==="No gap"||st==="Insufficient data"||st==="No capability linked";
return {text:o.text||"Untitled objective",st,det,bg:good?"#DDF1EC":(mid?"#E6EDF5":(na?"#F1F3F6":"#FBEBDA")),fg:good?"#0B5A54":(mid?"#1E3A5F":(na?"#5B6778":"#8A4B0F"))}});
const ladderOf=list=>caps.map(c=>{const open=set({capP:{id:c.id,tid:list.length===1?list[0].id:null}});const cu=c.cur,af=list.length?afterL(list,c):cu,de=c.des,gp=gap(c);const ov=list.some(t=>tCap(t,c)>=2.5)&&cu>=3;
let status,stc;if(gp===0){status=ov?"Overlap · not double-counted":"At desired level";stc=ov?"#3E5C7C":"#5B6778"}else if(af>=de){status="Gap closed";stc="#0F766E"}else if(af>cu){status="Partly closed";stc="#1E3A5F"}else{status="Gap remains";stc="#8A4B0F"}
const rem=Math.max(0,de-af);return {name:c.name,nums:(af>cu?cu.toFixed(1)+" → "+af.toFixed(1):cu.toFixed(1))+" · desired "+de.toFixed(1),curW:(cu/5*100).toFixed(1),addW:((af-cu)/5*100).toFixed(1),remL:(af/5*100).toFixed(1),remW:(rem/5*100).toFixed(1),remBd:rem>0?"#C2793A":"transparent",remBg:rem>0?"#FBF1E6":"transparent",desL:(Math.min(de,4.96)/5*100).toFixed(1),status,stc,open}});
const names=arr=>arr.length?arr.join(", "):"None";
const dk=(v,good)=>v==null?"#7A8797":(v>0.0005?(good?"#0F766E":"#8A4B0F"):(v<-0.0005?(good?"#8A4B0F":"#0F766E"):"#7A8797"));
const sub2=(a,b)=>a==null||b==null?null:a-b;

let t=tById(S.sel)||TT[0]||null;
const pins=(ws.pins||[]).map(tById).filter(Boolean);
const cmpCand=TT.filter(x=>t&&x.id!==t.id);
let tc=tById(S.cmp);if(!tc||(t&&tc.id===t.id))tc=cmpCand[0]||null;
const pickSel=id=>()=>self.setState({sel:id,activeScen:null});
const simulate=id=>()=>self.setState({sel:id,screen:"sim",compare:false,activeScen:null});

const SCR=[["profile","Group Profile"],["gap","Strategic Gap Analysis"],["universe","Target Universe"],["sim","Acquisition Simulator"],["invest","Investment Assessment"]];
const navItems=SCR.map((s,i)=>{const on=screen===s[0];return {num:"0"+(i+1),label:s[1],go:set({screen:s[0],wsOpen:false}),bar:on?"#2FA394":"transparent",bg:on?"#16283E":"transparent",fg:on?"#FFFFFF":"#A9B6C6",numc:on?"#7FD1C3":"#5E7189"}});
const si=Math.max(0,SCR.findIndex(s=>s[0]===screen));

// workspace
const hasDemo=TT.some(x=>x.demo)||ws.mode==="demo";
const resetDemo=()=>ask(ws.mode==="demo"?"Reset demo data?":"Load demo data?",ws.mode==="demo"?"This restores the original fictional Meridian dataset and removes any changes, added targets and saved scenarios in this workspace.":"This replaces your current workspace (group, capabilities, "+TT.length+" targets and saved scenarios) with the fictional Meridian demo dataset. It can't be undone.",ws.mode==="demo"?"Reset demo data":"Replace with demo data",()=>{const w=demoCaps(demoWS());self.setState({ws:w,sel:"atlas",cmp:null,compare:false,activeScen:null,wsOpen:false,screen:"profile",toast:"Demo dataset loaded"})});
const wsx={open:S.wsOpen,toggle:set({wsOpen:!S.wsOpen}),close:set({wsOpen:false}),mode:ws.mode==="demo"?"Demo dataset":"Your workspace",modeBg:ws.mode==="demo"?"#FBF1E6":"#E3F3F0",modeFg:ws.mode==="demo"?"#8A5A1E":"#0B5A54",modeBd:ws.mode==="demo"?"#F0D9BF":"#CFE8E2",
counts:TT.length+" targets · "+caps.length+" capabilities · "+ws.scenarios.length+" saved scenarios",storage:S.storageOk?"Saved automatically in this browser. Data stays on this device and isn't shared with others who open the design.":"This view can't store data, so changes are lost when you refresh. Open the prototype in full-window Play mode to keep your work.",storageC:S.storageOk?"#0B5A54":"#8A4B0F",
loadDemo:ws.mode==="demo"?()=>{}:resetDemo,loadDis:ws.mode==="demo",loadOp:ws.mode==="demo"?0.45:1,resetDemo:ws.mode==="demo"?resetDemo:()=>{},resetDis:ws.mode!=="demo",resetOp:ws.mode!=="demo"?0.45:1,
clear:()=>ask("Clear workspace and start from scratch?","This removes the acquiring group, capabilities, objectives, all "+TT.length+" targets and saved scenarios. You can load the demo dataset again at any time.","Clear workspace",()=>{self.setState({ws:emptyWS(),sel:null,cmp:null,compare:false,activeScen:null,wsOpen:false,screen:"profile",toast:"Workspace cleared"});openQS()})};
const cf=S.confirm?{title:S.confirm.title,body:S.confirm.body,ok:S.confirm.ok,yes:()=>{const fn=S.confirm.fn;self.setState({confirm:null});fn()},no:set({confirm:null})}:{};

// ---------- profile ----------
const numG=k=>e=>{const s=e.target.value;const v=parseFloat(s);updG({[k]:s===""||isNaN(v)?null:v})};
const capTiles=caps.map(c=>{const v=c.cur,gp=gap(c);const bg=v>=4?"#0B1A2C":(v>=3?"#1E3A5F":(v>=2?"#E6EBF1":"#F6F7F9"));const dark=v>=3;
return {name:c.name,score:v.toFixed(1),des:c.des.toFixed(1),bg,bd:dark?bg:"#E3E7ED",fg:dark?"#FFFFFF":"#17212F",status:gp>0?"Gap "+gp.toFixed(1):(v>=4?"Core strength":"At desired level"),stc:gp>0?(dark?"#F4C79A":"#8A4B0F"):(dark?"#7FD1C3":"#0F766E"),
segs:[1,2,3,4,5].map(i=>({c:v>=i?(dark?"#2FA394":"#1E3A5F"):(v>=i-0.5?(dark?"#5C8E88":"#7A93AD"):(dark?"#2A3F58":"#DCE3EB"))})),go:set({capP:{id:c.id,tid:null}}),basisLbl:c.ev.basis==="evidence"?"Evidence-based":"Judgement-led"}});
const cyc={High:"Medium",Medium:"Low",Low:"High"};
const updO=(id,patch)=>setWS(w=>Object.assign({},w,{objs:w.objs.map(x=>x.id===id?Object.assign({},x,typeof patch==="function"?patch(x):patch):x)}));
const objRows=ws.objs.map((o,i)=>{const kind=o.kind||"caps";return {n:i+1,text:o.text,pr:o.pr,kind,kindOpts:OKINDS,isCaps:kind==="caps",isSeg:kind==="segMax",hasTarget:kind!=="caps",target:o.target==null?"":o.target,seg:o.seg||"",segOpts:[{v:"",l:"Choose segment"}].concat(ws.segs.map(s=>({v:s.id,l:s.name}))),
capChips:caps.filter(c=>(o.caps||[]).indexOf(c.id)>=0).map(c=>({name:c.name+" ×",bg:"#1E3A5F",fg:"#FFFFFF",bd:"#1E3A5F",toggle:()=>updO(o.id,x=>({caps:(x.caps||[]).filter(y=>y!==c.id)}))})),linkOpts:[{v:"",l:(o.caps||[]).length?"+ Link another":"+ Link capability"}].concat(caps.filter(c=>(o.caps||[]).indexOf(c.id)<0).map(c=>({v:c.id,l:c.name}))),onLink:e=>{const v=e.target.value;if(v)updO(o.id,x=>({caps:(x.caps||[]).concat([v])}))},noCaps:!caps.length,
prc:o.pr==="High"?"#FFFFFF":(o.pr==="Medium"?"#1E3A5F":"#5B6778"),prbg:o.pr==="High"?"#1E3A5F":"#FFFFFF",prb:o.pr==="High"?"#1E3A5F":(o.pr==="Medium"?"#7A93AD":"#D5DBE3"),
cycle:()=>updO(o.id,x=>({pr:cyc[x.pr]||"High"})),onText:e=>updO(o.id,{text:e.target.value}),onKind:e=>updO(o.id,{kind:e.target.value}),onSeg:e=>updO(o.id,{seg:e.target.value}),
onTarget:e=>{const v=parseFloat(e.target.value);updO(o.id,{target:isNaN(v)?null:v})},del:()=>askDel("Delete this objective?","“"+(o.text||"Untitled objective")+"” will be removed from the scorecards.","Delete objective",()=>setWS(w=>Object.assign({},w,{objs:w.objs.filter(x=>x.id!==o.id)})))}});
const addObj=()=>setWS(w=>Object.assign({},w,{objs:w.objs.concat([{id:uid(),text:"",pr:"Medium",kind:"caps",caps:[]}])}));
const panel=(key,title,pal,unit)=>{const defs=ws[key];const editing=S.editPanel===key;const alloc=defs.reduce((s,d)=>s+(+d.v||0),0);
const warn=gRev==null?"":(Math.abs(alloc-gRev)<0.05?"":(alloc<gRev?m1(gRev-alloc)+" of revenue unallocated":"Allocated "+m1(alloc)+" exceeds revenue of "+m1(gRev)));
return {title,key,editing,note:editing?"Editing · £m":m1(alloc),segs:mix(defs,key,[],pal),empty:!defs.length,warn,hasWarn:!!warn,toggle:set({editPanel:editing?null:key}),editLbl:editing?"Done":"Edit",editable:true,
rows:defs.map((d,i)=>({c:pal[i%pal.length],name:d.name,val:d.v==null?"":d.v,onName:e=>{const v=e.target.value;setWS(w=>Object.assign({},w,{[key]:w[key].map(x=>x.id===d.id?Object.assign({},x,{name:v}):x)}))},onVal:e=>{const v=parseFloat(e.target.value);setWS(w=>Object.assign({},w,{[key]:w[key].map(x=>x.id===d.id?Object.assign({},x,{v:isNaN(v)?0:Math.max(0,v)}):x)}))},
del:()=>{const used=TT.filter(t=>segVal(t,key,d.id)>0).length;askDel("Remove “"+d.name+"”?",used?"It is used in "+used+" target breakdown(s); those amounts become unallocated.":"This category will be removed.","Remove",()=>setWS(w=>{const o={};o[key]=w[key].filter(x=>x.id!==d.id);if(key==="geos"&&w.group.home===d.id)o.group=Object.assign({},w.group,{home:null});return Object.assign({},w,o)}))}})),
add:()=>setWS(w=>Object.assign({},w,{[key]:w[key].concat([{id:uid(),name:"New "+(key==="segs"?"segment":(key==="geos"?"market":"sector")),v:0}])}))}};
const profPanels=[panel("segs","Revenue by segment",PAL),panel("geos","Revenue by geography",PAL),panel("secs","Customer sector exposure",SECPAL)];
const recObj=ws.objs.find(o=>o.kind==="rec");
const recPanel={note:recObj?"Target "+recObj.target+"%":"",segs:gRev!=null&&gRec!=null?mix([{id:"r",name:"Recurring",v:gRev*gRec/100},{id:"n",name:"Non-recurring",v:gRev*(1-gRec/100)}],"x",[],["#1E3A5F","#C3CEDB"]):[],empty:gRev==null||gRec==null};
const setupNeeded=gRev==null||gE==null;

// ---------- gap ----------
const updC=(id,fn)=>setWS(w=>Object.assign({},w,{caps:w.caps.map(c=>c.id===id?Object.assign({},c,fn(c)):c)}));
const stepC=(id,k,d,min,max,st)=>()=>updC(id,c=>({[k]:Math.min(max,Math.max(min,Math.round((c[k]+d)/st)*st))}));
const objFor=c=>{const o=ws.objs.find(o=>(o.kind||"caps")==="caps"&&(o.caps||[]).indexOf(c.id)>=0);return o?o.text:"No linked objective"};
const gapSelC=caps.find(c=>c.id===S.gapSel)||caps.find(c=>gap(c)>0)||caps[0]||null;
const gapRows=caps.map(c=>{const gp=gap(c),on=gapSelC&&gapSelC.id===c.id;return {name:c.name,obj:objFor(c),cur:c.cur.toFixed(1),des:c.des.toFixed(1),imp:c.imp,impLbl:c.imp>=5?"Critical":(c.imp>=4?"High":(c.imp>=3?"Medium":(c.imp>=2?"Low":"Minimal"))),impSrc:c.impAuto?(c.impSrc?"from objective priority":"default: no linked objective"):"set manually",curW:(Math.min(c.cur,c.des)/5*100).toFixed(1),gapW:(gp/5*100).toFixed(1),gapTxt:gp>0?"Gap "+gp.toFixed(1)+" pts":"No gap",gapc:gp>0?"#8A4B0F":"#5B6778",w:(gp*c.imp).toFixed(1),bg:on?"#F0F8F6":"#FFFFFF",
pick:set({gapSel:c.id}),onName:e=>{const v=e.target.value;updC(c.id,()=>({name:v}))},open:set({capP:{id:c.id,tid:null},gapSel:c.id}),basisLbl:c.ev.basis==="evidence"?"Evidence-based":"Judgement-led",basisC:c.ev.basis==="evidence"?"#0F766E":"#8A5A1E",curDn:stepC(c.id,"cur",-0.5,0,5,0.5),curUp:stepC(c.id,"cur",0.5,0,5,0.5),desDn:stepC(c.id,"des",-0.5,0,5,0.5),desUp:stepC(c.id,"des",0.5,0,5,0.5),impDn:stepC(c.id,"imp",-1,1,5,1),impUp:stepC(c.id,"imp",1,1,5,1),
del:()=>{const used=TT.filter(t=>tCap(t,c)>0).length;askDel("Remove capability “"+c.name+"”?","It will be removed from the gap analysis, objectives and simulations."+(used?" "+used+" target(s) have a contribution score for it, which will be discarded.":""),"Remove capability",()=>setWS(w=>Object.assign({},w,{caps:w.caps.filter(x=>x.id!==c.id),objs:w.objs.map(o=>Object.assign({},o,{caps:(o.caps||[]).filter(x=>x!==c.id)})),targets:w.targets.map(t=>{const cc=Object.assign({},t.caps);delete cc[c.id];return Object.assign({},t,{caps:cc})})})))}}});
const addCap=()=>{if((ws.baseline||{}).locked){self.setState({toast:"Strategy baseline is locked. Unlock it in Gap Analysis to add capabilities."});return}const id=uid();setWS(w=>Object.assign({},w,{caps:w.caps.concat([{id,name:"New capability",cur:2,des:3,imp:3,impAuto:true,basis:"judgement",why:""}])}));self.setState(st=>({gapSel:id,capP:{id,tid:null,edit:true},screen:"gap",tabs:Object.assign({},st.tabs||{},{gap:"manage"})}))};
const starterCaps=()=>setWS(w=>Object.assign({},w,{caps:STARTER.map(n=>({id:uid(),name:n,cur:2.5,des:2.5,imp:3,basis:"judgement",why:""}))}));
const ggp=gapSelC?gap(gapSelC):0;
const gsTargets=gapSelC?TT.map(x=>({x,cl:closedL([x],gapSelC)})).filter(o=>o.cl>0).sort((p,q)=>q.cl-p.cl||((tEV(p.x)==null?1e9:tEV(p.x))-(tEV(q.x)==null?1e9:tEV(q.x)))).slice(0,5).map(o=>({name:dn(o.x),sub:o.x.sub,ev:m1(tEV(o.x)),w:(ggp?o.cl/ggp*100:0).toFixed(0),txt:"closes "+o.cl.toFixed(1)+" of "+ggp.toFixed(1),view:set({sel:o.x.id,screen:"universe"}),sim:simulate(o.x.id)})):[];
const gs=gapSelC?{name:gapSelC.name,line:"Current "+gapSelC.cur.toFixed(1)+" → desired "+gapSelC.des.toFixed(1)+" · gap "+ggp.toFixed(1)+" · importance "+gapSelC.imp,obj:objFor(gapSelC),none:ggp===0,noT:ggp>0&&!gsTargets.length,targets:ggp>0?gsTargets:[],toUniverse:set({screen:"universe",filter:gapSelC.id,uView:"table"})}:{targets:[]};
const heatT=TT.slice(0,40);
const heatGrid="170px repeat("+Math.max(1,heatT.length)+",minmax(58px,1fr))";
const heatCols=heatT.map(x=>({short:dn(x).replace(/^Project /,""),sub:(x.sub||"").split(" ")[0],pick:set({sel:x.id,screen:"universe"}),bg:t&&x.id===t.id?"#E6EBF1":"transparent",fg:"#17212F"}));
const heatRows=caps.map(c=>{const gp=gap(c);return {name:c.name,gapTxt:gp>0?"gap "+gp.toFixed(1)+" · w"+c.imp:"no gap",pick:set({gapSel:c.id}),bg:gapSelC&&gapSelC.id===c.id?"#F0F8F6":"transparent",fg:gp>0?"#17212F":"#7A8797",
cells:heatT.map(x=>{const cl=closedL([x],c),f=gp?cl/gp:0;const ov=gp===0&&tCap(x,c)>=2.5&&c.cur>=3;const bg=gp===0?(ov?"#EEF1F4":"#FAFBFC"):(f>=0.999?"#0F766E":(f>=0.5?"#6EC1B2":(f>0?"#CDEAE4":"#F4F6F8")));
return {txt:gp===0?(ov?"overlap":""):(cl>0?"+"+cl.toFixed(1):"·"),bg,fg:f>=0.5?"#FFFFFF":(gp===0?"#7A8797":"#17212F"),bd:(gapSelC&&gapSelC.id===c.id&&t&&t.id===x.id)?"#0B1A2C":"transparent",aria:dn(x)+", "+c.name+": closes "+cl.toFixed(1)+" points",pick:set({gapSel:c.id,sel:x.id})}})}});
const addrCount=TT.filter(x=>caps.some(c=>c.imp>=3&&closedL([x],c)>0)).length;

// ---------- universe ----------
const capFilters=caps.filter(c=>gap(c)>0).slice(0,6).map(c=>({id:c.id,label:c.name}));
const FIL=[{id:"all",label:"All"}].concat(capFilters,[{id:"rec",label:"Recurring ≥ 80%"},{id:"inc",label:"Incomplete data"}]);
const match=(x,f)=>{if(f==="all")return true;if(f==="rec")return (tv(x,"rec")||0)>=80;if(f==="inc")return missFor(x).length>0;const c=caps.find(c=>c.id===f);return c?closedL([x],c)>0:true};
const q=(S.search||"").trim().toLowerCase();
const passes=x=>match(x,S.filter)&&(S.statusF==="all"||x.status===S.statusF)&&(!q||[x.codename,x.name,x.sub,x.hq,x.desc,x.presence].join(" ").toLowerCase().indexOf(q)>=0);
const filters=FIL.map(f=>{const on=S.filter===f.id;return {label:f.label,count:TT.filter(x=>match(x,f.id)).length,pick:set({filter:f.id}),bg:on?"#0B1A2C":"#FFFFFF",fg:on?"#FFFFFF":"#17212F",bd:on?"#0B1A2C":"#D5DBE3"}});
const SORTS=[{v:"gap",l:"Gap closed (high → low)"},{v:"ev",l:"Enterprise value (low → high)"},{v:"rev",l:"Revenue (high → low)"},{v:"name",l:"Name (A → Z)"},{v:"status",l:"Opportunity status"},{v:"data",l:"Data completeness"},{v:"recent",l:"Recently added"}];
const nl=(v,dir)=>v==null?(dir>0?1e12:-1e12):v;
const sorter={gap:(a,b)=>nl(closure([b]),-1)-nl(closure([a]),-1),ev:(a,b)=>nl(tEV(a),1)-nl(tEV(b),1),rev:(a,b)=>nl(tv(b,"rev"),-1)-nl(tv(a,"rev"),-1),name:(a,b)=>dn(a).localeCompare(dn(b)),status:(a,b)=>STATUSES.indexOf(a.status)-STATUSES.indexOf(b.status),data:(a,b)=>complete(b)-complete(a),recent:(a,b)=>(b.created||0)-(a.created||0)};
const shown=TT.filter(passes).slice().sort(sorter[S.sort]||sorter.gap);
const statusOpts=STATUSES.map(s=>({v:s,l:s}));
const openWizard=(tg,step)=>self.setState({wiz:{step:step||0,mode:tg?"edit":"add",id:tg?tg.id:null,err:""},draft:tg?JSON.parse(JSON.stringify(tg)):blankTarget()});
const dupT=x=>()=>{const c=JSON.parse(JSON.stringify(x));c.id=uid();c.demo=false;c.created=Date.now();c.source="Copy of "+dn(x);c.updated=null;if(c.codename)c.codename+=" (copy)";else c.name=(c.name||"Untitled target")+" (copy)";setWS(w=>Object.assign({},w,{targets:w.targets.concat([c]),assump:Object.assign({},w.assump,w.assump[x.id]?{[c.id]:Object.assign({},w.assump[x.id])}:{})}));self.setState({sel:c.id,toast:"Duplicated as "+dn(c)})};
const delT=x=>()=>askDel("Delete "+dn(x)+"?","This permanently removes the target"+(ws.scenarios.filter(s=>s.tid===x.id).length?", its "+ws.scenarios.filter(s=>s.tid===x.id).length+" saved scenario(s)":"")+" and its recommendation notes from this workspace.","Delete target",()=>{setWS(w=>{const as=Object.assign({},w.assump),rc=Object.assign({},w.rec),nt=Object.assign({},w.notes);delete as[x.id];delete rc[x.id];delete nt[x.id];return Object.assign({},w,{targets:w.targets.filter(y=>y.id!==x.id),scenarios:w.scenarios.filter(s=>s.tid!==x.id),assump:as,rec:rc,notes:nt,pins:(w.pins||[]).filter(p=>p!==x.id)})});self.setState(st=>({sel:st.sel===x.id?null:st.sel,cmp:st.cmp===x.id?null:st.cmp,toast:dn(x)+" deleted"}))});
const setStatus=x=>e=>{const v=e.target.value;updT(x.id,y=>Object.assign({},y,{status:v}))};
const togglePin=x=>()=>setWS(w=>{const p=(w.pins||[]).slice();const k=p.indexOf(x.id);if(k>=0)p.splice(k,1);else{p.push(x.id);if(p.length>4)p.shift()}return Object.assign({},w,{pins:p})});
const uRows=shown.map(x=>{const cl=closure([x]);const ad=caps.filter(c=>closedL([x],c)>0).map(c=>c.name);const ne=tNormE(x),rv=tv(x,"rev"),ev=tEV(x);const miss=missFor(x);const cp=complete(x);
const evF=x.valBasis==="mult"?(ev==null?{t:"Unknown",tag:"",c:"#6B7787",fs:"italic"}:{t:m1(ev),tag:"derived",c:"#17212F",fs:"normal"}):fig(x.fin.ev,m1);
return {name:dn(x),co:x.codename?x.name:"",sub:x.sub||"—",hq:x.hq||"Location unknown",addr:ad.length?"Addresses: "+ad.join(", "):(caps.length?"Adds scale only":"No capabilities defined"),status:x.status,statusOpts,onStatus:setStatus(x),
rev:fig(x.fin.rev,m1),eb:tv(x,"ebitdaN")!=null?fig(x.fin.ebitdaN,m1):fig(x.fin.ebitdaR,m1),ebNote:tv(x,"ebitdaN")==null&&tv(x,"ebitdaR")!=null?"· reported":"",mg:div(ne,rv)==null?"":pc0(div(ne,rv))+" margin",rc:fig(x.fin.rec,v=>Math.round(v)+"%"),ev:evF,mult:tMult(x)==null?"":xx(tMult(x))+" EBITDA",cl:cl==null?"—":pc0(cl),cw:cl==null?0:(cl*100).toFixed(0),
data:Math.round(cp*100)+"%",dataC:cp>=0.8?"#0F766E":(cp>=0.5?"#3E5C7C":"#8A4B0F"),dataTip:miss.length?"Missing: "+miss.join(", "):"Core figures complete",bg:t&&x.id===t.id?"#F0F8F6":"#FFFFFF",pick:set({sel:x.id}),edit:()=>openWizard(x,0),dup:dupT(x),del:delT(x),sim:simulate(x.id)}});
const evs=TT.map(tEV).filter(v=>v!=null);const evMax=Math.max(10,Math.ceil((evs.length?Math.max.apply(null,evs):30)*1.15/5)*5);
const cls=TT.map(x=>closure([x])).filter(v=>v!=null);const clMax=Math.max(0.4,Math.ceil((cls.length?Math.max.apply(null,cls):0.6)*1.15*10)/10);
const plotted=TT.filter(x=>tEV(x)!=null&&closure([x])!=null);
const dots=plotted.map(x=>{const cl=closure([x]);const rv=tv(x,"rev");const s=rv==null?14:Math.min(40,12+rv*1.1);const on=t&&x.id===t.id;const ev=tEV(x);const px=Math.min(97,Math.max(2,ev/evMax*100));
return {x:px.toFixed(2),y:Math.min(97,Math.max(2,cl/clMax*100)).toFixed(2),s:s.toFixed(0),c:SUBC[x.sub]||"#8A6D3B",op:passes(x)?1:0.22,ring:on?"#0B1A2C":"#FFFFFF",fw:on?700:500,short:dn(x).replace(/^Project /,""),cl:pc0(cl),est:estCount(x)?" est.":"",tx:px>80?"calc(-100% - "+(s/2+6).toFixed(0)+"px)":(s/2+6).toFixed(0)+"px",aria:dn(x)+": EV "+m1(ev)+", gap closed "+pc0(cl),pick:set({sel:x.id})}});
const xTicks=[0.25,0.5,0.75].map(f=>({l:"£"+Math.round(evMax*f)+"m",x:(f*100)+"%"}));
const yTicks=[{l:pc0(clMax),y:"0"},{l:pc0(clMax/2),y:"50%"}];
const unplotted=TT.filter(x=>tEV(x)==null||closure([x])==null).map(dn);
const subLegend=Object.keys(SUBC).map(k=>({name:k,c:SUBC[k]})).concat([{name:"Other",c:"#8A6D3B"}]);
let d={};
if(t){const cl=closure([t]);const miss=missFor(t);const ne=tNormE(t);const pinned=(ws.pins||[]).indexOf(t.id)>=0;
d={name:dn(t),co:t.codename?t.name:"",sub:t.sub||"—",hq:t.hq||"Location unknown",desc:t.desc||"No description yet.",thesis:t.thesis||"No acquisition thesis recorded yet. Add one in the target profile.",cx:t.cx||"Not assessed",cxc:cxCol(t.cx),status:t.status,statusOpts,onStatus:setStatus(t),
cmpWith:tc?dn(tc)+" side by side":"another target",canCmp:!!tc,miss:miss.length?"Missing for full simulation: "+miss.join(", ")+". Unknown figures are excluded, never treated as zero.":"",hasMiss:miss.length>0,
completeness:Math.round(complete(t)*100)+"% complete",estTxt:estCount(t)?estCount(t)+" estimated figure(s)":"",
fin:[{l:"Revenue",v:fig(t.fin.rev,m1)},{l:tv(t,"ebitdaN")!=null?"Normalised EBITDA":"EBITDA (reported)",v:tv(t,"ebitdaN")!=null?fig(t.fin.ebitdaN,m1):fig(t.fin.ebitdaR,m1)},{l:"EBITDA margin",v:{t:pc(div(ne,tv(t,"rev"))),tag:"",c:"#17212F",fs:"normal"}},{l:"Revenue growth",v:fig(t.fin.growth,v=>v+"%")},{l:"Recurring revenue",v:fig(t.fin.rec,v=>v+"%")},{l:"Enterprise value",v:t.valBasis==="mult"?(tEV(t)==null?{t:"Unknown",tag:"",c:"#6B7787",fs:"italic"}:{t:m1(tEV(t)),tag:"derived",c:"#17212F",fs:"normal"}):fig(t.fin.ev,m1)},{l:"EV / EBITDA",v:t.valBasis==="mult"?fig(t.fin.mult,xx):{t:xx(tMult(t)),tag:"",c:"#17212F",fs:"normal"}},{l:"Net debt",v:fig(t.fin.netDebt,m1)}],
caps:caps.filter(c=>tCap(t,c)>=1).map(c=>{const af=after(t,c);return {open:set({capP:{id:c.id,tid:t.id}}),name:c.name,curW:(c.cur/5*100).toFixed(1),addW:((af-c.cur)/5*100).toFixed(1),desL:(Math.min(c.des,4.96)/5*100).toFixed(1),txt:af>c.cur?"+"+(af-c.cur).toFixed(1):"overlap",fc:af>c.cur?"#0F766E":"#7A8797"}}),noCaps:!caps.some(c=>tCap(t,c)>=1),
gaps:caps.filter(c=>closedL([t],c)>0).map(c=>({t:c.name+" +"+closedL([t],c).toFixed(1)})),noGaps:!caps.some(c=>closedL([t],c)>0),gapTxt:cl==null?"—":pc0(cl),
risks:(t.risks||[]).map(x=>({t:x})),noRisks:!(t.risks||[]).length,ip:t.ip||"",hasIp:!!t.ip,
sim:simulate(t.id),addCmp:()=>self.setState({screen:"sim",compare:true,cmp:tc?tc.id:null}),edit:()=>openWizard(t,0),dup:dupT(t),del:delT(t),pin:togglePin(t),pinTxt:pinned?"Unpin from simulator":"Pin to simulator",pinOn:pinned}}

// ---------- simulator ----------
const quickList=(pins.length?pins:TT.slice(0,3));
const quickT=quickList.map(x=>{const on=t&&x.id===t.id;return {name:dn(x).replace(/^Project /,""),sub:x.sub,pick:pickSel(x.id),bg:on?"#0F766E":"#FFFFFF",fg:on?"#FFFFFF":"#17212F",bd:on?"#0F766E":"#D5DBE3"}});
const optAll=TT.map(x=>({id:x.id,label:dn(x)+" · "+(x.sub||"—")+" · "+(tEV(x)==null?"EV unknown":m1(tEV(x)))}));
const optCmp=cmpCand.map(x=>({id:x.id,label:dn(x)+" · "+(x.sub||"—")}));
let s={},kBefore=[],kAfter=[],ladder=[],mixes=[],f={},valK=[],b={},sliders=[],cmpCols=[],both={kpis:[]},scenList=[],scenHead=[],scenTable=[],R=null,a=null;
const intlLbl="Revenue outside "+homeName;
if(t){a=A(t.id);R=simL([t]);
kBefore=[{l:"Revenue",v:m1(gRev)},{l:"EBITDA margin",v:pc(R.m0)},{l:"Recurring revenue",v:pc(R.rec0P)},{l:intlLbl,v:pc(R.intl0)}];
kAfter=[{l:"Revenue",v:m1(R.revPF),d:dm(sub2(R.revPF,gRev)),dc:"#0F766E"},{l:"EBITDA margin · standalone",v:pc(R.mPF),d:dpt(sub2(R.mPF,R.m0)),dc:dk(sub2(R.mPF,R.m0),true)},{l:"Recurring revenue",v:pc(R.recPct),d:dpt(sub2(R.recPct,R.rec0P)),dc:dk(sub2(R.recPct,R.rec0P),true)},{l:intlLbl,v:pc(R.intl),d:dpt(sub2(R.intl,R.intl0)),dc:dk(sub2(R.intl,R.intl0),true)}];
ladder=ladderOf([t]);
const capsAdded=caps.filter(c=>closedL([t],c)>0).map(c=>c.name+" +"+closedL([t],c).toFixed(1));
const capsRem=caps.filter(c=>gap(c)>0&&after(t,c)<c.des).map(c=>c.name);
const newCaps=caps.filter(c=>c.cur<2&&after(t,c)>=3).map(c=>c.name);
const overlap=caps.filter(c=>tCap(t,c)>=2.5&&c.cur>=3).map(c=>c.name);
const miss=missFor(t);
s={name:dn(t).replace(/^Project /,""),full:dn(t),dir:t.dir||t.sub||"",sub:t.sub||"—",hq:t.hq||"—",closeTxt:R.close==null?"—":pc0(R.close),closeW:R.close==null?0:(R.close*100).toFixed(0),addressed:names(capsAdded),remaining:names(capsRem),newCaps:names(newCaps),overlap:overlap.length?names(overlap)+" (counted once)":"None",
synNote:t.synNote||"Synergy assumptions are set in the panel. Record the rationale in the target profile.",hasMiss:miss.length>0||setupNeeded,
missTxt:(setupNeeded?"Acquiring group revenue and EBITDA aren't set, so pro forma figures can't be calculated. ":"")+(miss.length?dn(t)+" is missing "+miss.join(", ")+". Affected outputs show “—”; unknown values are never treated as zero.":""),
naTxt:R.na.length?"Not yet assessed (excluded, shown as zero synergy/cost): "+R.na.join(", ")+".":"",hasNa:R.na.length>0,
repTxt:R.usedReported.length?"Using reported EBITDA because normalised EBITDA is unknown.":"",hasRep:R.usedReported.length>0,
fixMissing:()=>openWizard(t,1),fixGroup:set({screen:"profile"}),showGroupFix:setupNeeded};
const newGeo=ws.geos.filter(x=>!(+x.v)&&segVal(t,"geos",x.id)>0).map(x=>x.name);
const newSec=ws.secs.filter(x=>!(+x.v)&&segVal(t,"secs",x.id)>0).map(x=>x.name);
const revOK=tv(t,"rev")!=null&&gRev!=null;
const segObj=ws.objs.find(o=>o.kind==="segMax");const segNm=segObj?(ws.segs.find(x=>x.id===segObj.seg)||{}).name:null;
mixes=[{title:"Revenue mix by segment",note:segNm&&R.segShare0(segObj.seg)!=null?segNm+" "+pc0(R.segShare0(segObj.seg))+" → "+pc0(R.segShare(segObj.seg)):"",rows:mix(ws.segs,"segs",[t],PAL)},
{title:"Geographic footprint",note:newGeo.length?"New markets: "+newGeo.join(", "):"No new markets",rows:mix(ws.geos,"geos",[t],PAL)},
{title:"Recurring vs non-recurring",note:recObj?"Target "+recObj.target+"% · after "+pc(R.recPct):"After "+pc(R.recPct),rows:gRev!=null&&gRec!=null&&tv(t,"rec")!=null?mix([{id:"r",name:"Recurring",v:gRev*gRec/100},{id:"n",name:"Non-recurring",v:gRev*(1-gRec/100)}],"rx",[{rx:{r:tv(t,"rev")*tv(t,"rec")/100,n:tv(t,"rev")*(1-tv(t,"rec")/100)},fin:t.fin}],["#1E3A5F","#C3CEDB"]):[]},
{title:"Customer sector exposure",note:newSec.length?"New sector: "+newSec.join(", "):"No new sectors",rows:mix(ws.secs,"secs",[t],SECPAL)}].map(m=>Object.assign(m,{ok:revOK&&m.rows.length>0,notOk:!(revOK&&m.rows.length>0),why:!gRev?"Set group revenue in Group Profile":(tv(t,"rev")==null?"Needs "+dn(t)+" revenue":"Needs recurring % for group and target")}));
const tE=a.normE;
f={rev0:m1(gRev),trev:fig(t.fin.rev,m1).t,revPF:m1(R.revPF),rs:dm(R.rs),revPost:m1(R.revPost),e0:m1(gE),tE:tE==null?"Unknown":m1(tE),eStand:m1(R.eStand),syn:dm(R.syn),ePost:m1(R.ePost),m0:pc(R.m0),tm:pc(div(tE,tv(t,"rev"))),mPF:pc(R.mPF),mD:dpt(sub2(R.mPost,R.mPF)),mPost:pc(R.mPost),rec0:m1(R.rec0),tRec:tv(t,"rec")!=null&&tv(t,"rev")!=null?m1(R.tRec):"Unknown",recPF:m1(R.recPF),recP0:pc(R.rec0P),tRecP:fig(t.fin.rec,v=>v.toFixed(1)+"%").t,recP:pc(R.recPct),y1s:dm(R.y1),y1E:m1(R.y1E)};
valK=[{l:"Enterprise value (EV)",v:m1(R.evK),n:a.mult!=null?a.mult.toFixed(2)+"x × normalised EBITDA":(R.evK!=null?"Entered EV (EBITDA ≤ 0 or unknown)":"Needs EV or multiple"),bg:"#FFFFFF",fc:"#17212F"},
{l:"Equity purchase price",v:R.equity==null?(R.evK==null?"—":"Unknown"):m1(R.equity),n:R.equity!=null?"EV − net debt "+m1(R.netDebt):"Needs net debt / cash position",bg:"#FFFFFF",fc:R.equity==null?"#6B7787":"#17212F"},
{l:"Total acquisition investment",v:m1(R.inv),n:"EV + fees + integration costs",bg:"#FFFFFF",fc:"#17212F"},
{l:"Headline multiple",v:xx(R.head),n:"EV ÷ standalone EBITDA",bg:"#FFFFFF",fc:"#17212F"},{l:"Synergy-adjusted multiple",v:xx(R.synAdj),n:"EV ÷ (EBITDA + run-rate synergies)",bg:"#F3FAF8",fc:"#0F766E"},{l:"Run-rate EBITDA yield",v:pc(R.yld),n:"(EBITDA + synergies) ÷ total investment",bg:"#FFFFFF",fc:"#17212F"},
{l:"Transaction fees",v:R.evK==null?"—":m1(R.fees),n:a.fee.toFixed(2)+"% of EV",bg:"#FFFFFF",fc:"#17212F"},{l:"Integration costs",v:a.integ==null?"Not assessed":m1(R.integ),n:"One-off, years 1–2",bg:"#FFFFFF",fc:a.integ==null?"#8A4B0F":"#17212F"},{l:"Net debt / (cash)",v:R.ndKnown?m1(R.netDebt):"Unknown",n:"Settled from EV at completion",bg:"#FFFFFF",fc:R.ndKnown?"#17212F":"#6B7787"}];
const over=R.inv!=null&&gBud!=null&&R.inv>gBud;const bt=Math.max(gBud||0,R.inv||0)||1;
b={ok:R.inv!=null&&gBud!=null,notOk:!(R.inv!=null&&gBud!=null),why:gBud==null?"Set an acquisition budget in Group Profile":"Needs a valuation (EV or multiple) for "+dn(t),pct:pc0(R.budUse),of:"of "+m1(gBud)+" budget · all-in "+m1(R.inv),fc:over?"#8A4B0F":"#17212F",evW:R.evK==null?0:(R.ev/bt*100).toFixed(1),feeW:(R.fees/bt*100).toFixed(1),intW:(R.integ/bt*100).toFixed(1),ev:m1(R.evK),fees:m1(R.fees),integ:m1(R.integ),left:over?"Exceeds the budget by "+m1(-R.left):m1(R.left)+" left for further acquisitions",lc:over?"#8A4B0F":"#0F766E"};
const rptE=tv(t,"ebitdaR")!=null?tv(t,"ebitdaR"):(tNormE(t)||1);
const SL=[{h:"Valuation",k:"mult",label:"Acquisition valuation multiple",min:1,max:40,step:0.25,fmt:v=>v.toFixed(2)+"x",note:tMult(t)!=null?"From target profile: "+xx(tMult(t))+" → EV "+m1(tEV(t)):"",show:a.normE!=null&&a.normE>0&&a.mult!=null},
{k:"normE",label:"Target normalised EBITDA",min:+(rptE*0.5).toFixed(2),max:+(Math.max(rptE*1.2,rptE+0.5)).toFixed(2),step:0.05,fmt:m1,note:"Reported "+m1(tv(t,"ebitdaR"))+(tv(t,"ebitdaN")!=null?" · normalised "+m1(tv(t,"ebitdaN")):" · normalised unknown"),show:a.normE!=null&&rptE>0},
{k:"fee",label:"Transaction fees",min:0.5,max:8,step:0.25,fmt:v=>v.toFixed(2)+"% of EV",note:"Advisory, legal, diligence and financing",show:true},
{h:"Synergies · management assumptions",hc:"#0F766E",k:"cs",label:"Annual cost synergies",min:0,max:Math.max(2.5,Math.ceil(((dvl(t,"cs")||0)*2.5)*2)/2),step:0.05,fmt:v=>v==null?"Not assessed":m1(v),note:dvl(t,"cs")!=null?"Target profile: "+m1(dvl(t,"cs"))+(t.deal.cs.s==="e"?" (estimate)":""):"Not yet assessed: move to set an assumption",show:true},
{k:"rs",label:"Annual revenue synergies",min:0,max:Math.max(4,Math.ceil((dvl(t,"rs")||0)*2.5)),step:0.1,fmt:v=>v==null?"Not assessed":m1(v),note:dvl(t,"rs")!=null?"Run-rate cross-sell revenue":"Not yet assessed: move to set an assumption",show:true},
{k:"margin",label:"Incremental margin on revenue synergies",min:0,max:90,step:5,fmt:v=>v+"%",note:"Adds "+m1((a.rs||0)*a.margin/100)+" EBITDA at run-rate",show:true},
{k:"years",label:"Synergy realisation timing",min:1,max:4,step:1,fmt:v=>v+(v===1?" year":" years")+" to run-rate",note:"Year-1 realisation "+pc0(1/a.years)+" of run-rate",show:true},
{h:"One-off costs",k:"integ",label:"Integration costs",min:0,max:Math.max(4,Math.ceil((dvl(t,"integ")||0)*2.5)),step:0.1,fmt:v=>v==null?"Not assessed":m1(v),note:dvl(t,"integ")!=null?"Systems, restructuring, rebranding":"Not yet assessed: move to set an assumption",show:true}];
sliders=SL.filter(x=>x.show).map(x=>({hasSlider:true,noSlider:false,hasHead:!!x.h,head:x.h||"",hc:x.hc||"#5B6778",label:x.label,min:x.min,max:x.max,step:x.step,val:a[x.k]==null?0:a[x.k],txt:x.fmt(a[x.k]),note:x.note,on:e=>{setA(t.id,x.k,parseFloat(e.target.value));self.setState({activeScen:null})}}));
if(!(a.normE!=null&&a.normE>0&&a.mult!=null))sliders.unshift({hasHead:true,head:"Valuation",hc:"#8A4B0F",label:"Valuation inputs incomplete",min:0,max:1,step:1,val:0,txt:"",note:"Enter EV or a multiple and EBITDA in the target profile to unlock valuation sliders.",on:()=>{},noSlider:true,hasSlider:false});
const colOf=(x,accent)=>{const r=simL([x]);return {name:dn(x),co:x.codename?x.name:"",sub:x.sub||"—",hq:x.hq||"—",dir:x.dir||x.sub||"",oneLine:x.oneLine||x.thesis||"No thesis recorded yet.",close:r.close==null?"—":pc0(r.close),accent,ladder:ladderOf([x]),miss:missFor(x).length?"Missing: "+missFor(x).join(", "):"",hasMiss:missFor(x).length>0,
kpis:[{l:"Pro forma revenue",v:m1(r.revPF),d:dm(sub2(r.revPF,gRev)),dc:"#0F766E"},{l:"Recurring revenue",v:pc(r.recPct),d:dpt(sub2(r.recPct,r.rec0P)),dc:dk(sub2(r.recPct,r.rec0P),true)},{l:"Post-synergy margin",v:pc(r.mPost),d:dpt(sub2(r.mPost,r.m0)),dc:dk(sub2(r.mPost,r.m0),true)},{l:intlLbl,v:pc(r.intl),d:dpt(sub2(r.intl,r.intl0)),dc:dk(sub2(r.intl,r.intl0),true)},{l:"Enterprise value",v:m1(r.evK),d:r.equity!=null?"equity "+m1(r.equity):"",dc:"#5B6778"},{l:"All-in investment",v:m1(r.inv),d:r.budUse!=null?pc0(r.budUse)+" of budget":"",dc:r.budUse>1?"#8A4B0F":"#5B6778"},{l:"Synergy-adj. multiple",v:xx(r.synAdj),d:"headline "+xx(r.head),dc:"#5B6778"},{l:"Run-rate EBITDA yield",v:pc(r.yld),d:"hurdle "+ws.hurdle+"%",dc:r.yld==null?"#7A8797":(r.yld*100>=ws.hurdle?"#0F766E":"#8A4B0F")}],
seg:mix(ws.segs,"segs",[x],PAL),geo:mix(ws.geos,"geos",[x],PAL),objs:objCard([x],r).map(o=>({text:o.text,st:o.st,bg:o.bg,fg:o.fg})),noObjs:!ws.objs.length,
focus:()=>self.setState({sel:x.id,compare:false,cmp:x.id===t.id?S.cmp:t.id}),assess:()=>self.setState({sel:x.id,screen:"invest",cmp:x.id===t.id?S.cmp:t.id})}};
if(tc){cmpCols=[colOf(t,"#0F766E"),colOf(tc,"#1E3A5F")];const RB=simL([t,tc]);
both={title:s.name+" + "+dn(tc).replace(/^Project /,"")+": "+(RB.close==null?"—":pc0(RB.close))+" of the weighted gap closed",note:RB.inv==null?"Combined valuation can't be calculated until both targets have a valuation.":(gBud==null?"Set a budget to test whether both fit.":(RB.inv>gBud?"The combined all-in cost of "+m1(RB.inv)+" is more than the "+m1(gBud)+" budget. Sequencing or extra financing would be needed.":"Together they fit within the budget, with "+m1(RB.left)+" headroom. A sequenced buy-and-build is an option.")),
kpis:[{l:"Revenue",v:m1(RB.revPF),fc:"#FFFFFF"},{l:"Recurring",v:pc(RB.recPct),fc:recObj&&RB.recPct!=null&&RB.recPct*100>=recObj.target?"#7FD1C3":"#FFFFFF"},{l:"Post-synergy margin",v:pc(RB.mPost),fc:"#FFFFFF"},{l:"Budget used",v:pc0(RB.budUse),fc:RB.budUse!=null&&RB.budUse>1?"#F4C79A":"#7FD1C3"}]}}
// scenarios
const scs=ws.scenarios.filter(x=>x.tid===t.id);
scenList=scs.map(sc=>{const on=S.activeScen===sc.id;return {name:sc.name,when:new Date(sc.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" · "+sc.stressLabel,bg:on?"#F0F8F6":"#FFFFFF",bd:on?"#0F766E":"#E3E7ED",active:on,
open:()=>{setWS(w=>{const as=Object.assign({},w.assump);as[t.id]=Object.assign({},sc.assump);return Object.assign({},w,{assump:as,stress:Object.assign({},sc.stress),scen:sc.scen||"custom",hurdle:sc.hurdle})});self.setState({activeScen:sc.id,toast:"Opened “"+sc.name+"”"})},
dup:()=>{const c=JSON.parse(JSON.stringify(sc));c.id=uid();c.name=sc.name+" (copy)";c.at=Date.now();setWS(w=>Object.assign({},w,{scenarios:w.scenarios.concat([c])}))},
del:()=>askDel("Delete scenario “"+sc.name+"”?","The saved assumptions for this scenario will be removed. Your current working assumptions are not affected.","Delete scenario",()=>{setWS(w=>Object.assign({},w,{scenarios:w.scenarios.filter(y=>y.id!==sc.id)}));if(S.activeScen===sc.id)self.setState({activeScen:null})})}});
const scCols=[{name:"Current (unsaved)",assump:a,stress:ws.stress,hurdle:ws.hurdle,cur:true}].concat(scs.map(sc=>({name:sc.name,assump:Object.assign(def(t),sc.assump),stress:sc.stress,hurdle:sc.hurdle})));
const stressOfA=(aa,st,hh)=>{const h=hh/100;if(aa.normE==null||evOf(aa)==null)return null;const normE=aa.normE*(1+st.norm/100);const rv=tv(t,"rev");const lostE=rv==null?0:rv*st.attr/100*0.45;const syn=((aa.cs||0)+(aa.rs||0)*aa.margin/100)*st.syn/100;const ev=evOf(aa)*(1+st.val/100);const integ=(aa.integ||0)*(1+st.integ/100);const contrib=normE-lostE+syn;const inv=ev*(1+aa.fee/100)+integ;const maxEV=Math.max(0,(contrib/h-integ)/(1+aa.fee/100));return {yld:div(contrib,inv),maxEV,head:maxEV-ev}};
const scR=scCols.map(c=>({c,r:simL([t],{[t.id]:c.assump}),st:stressOfA(c.assump,c.stress,c.hurdle)}));
scenHead=scR.map(x=>({name:x.c.name,bg:x.c.cur?"#FAFBFC":(S.activeScen&&scs.find(y=>y.id===S.activeScen&&y.name===x.c.name)?"#E8F5F2":"#FAFBFC")}));
const row=(l,fn)=>({l,cells:scR.map(x=>({v:fn(x)}))});
scenTable=[row("Valuation multiple",x=>x.c.assump.mult!=null?x.c.assump.mult.toFixed(2)+"x":"—"),row("Normalised EBITDA",x=>m1(x.c.assump.normE)),row("Enterprise value",x=>m1(x.r.evK)),row("Equity purchase price",x=>x.r.equity==null?"Unknown":m1(x.r.equity)),row("Total investment",x=>m1(x.r.inv)),row("Run-rate synergies (EBITDA)",x=>m1(x.r.syn)),row("Post-synergy EBITDA",x=>m1(x.r.ePost)),row("Synergy-adjusted multiple",x=>xx(x.r.synAdj)),row("Budget used",x=>pc0(x.r.budUse)),row("Stress case yield",x=>x.st?pc(x.st.yld)+" vs "+x.c.hurdle+"%":"—"),row("Max acceptable EV (stress case)",x=>x.st?m1(x.st.maxEV):"—")];
}
const scenName=S.scenName;
const saveScen=()=>{if(!t||!a)return;const nm=(S.scenName||"").trim()||("Scenario "+(ws.scenarios.filter(x=>x.tid===t.id).length+1));const id=uid();const keep={};["mult","normE","cs","rs","margin","integ","fee","years"].forEach(k=>keep[k]=a[k]);const lab=ws.scen==="custom"?"custom stress":(ws.scen==="down"?"downside stress":(ws.scen==="up"?"upside stress":"base stress"));
setWS(w=>Object.assign({},w,{scenarios:w.scenarios.concat([{id,tid:t.id,name:nm,assump:keep,stress:Object.assign({},w.stress),scen:w.scen,hurdle:w.hurdle,stressLabel:lab,at:Date.now()}])}));self.setState({scenName:"",activeScen:id,toast:"Scenario “"+nm+"” saved"})};
const resetA=()=>{if(!t)return;setWS(w=>{const as=Object.assign({},w.assump);delete as[t.id];return Object.assign({},w,{assump:as})});self.setState({activeScen:null})};

// ---------- investment ----------
const sx=ws.stress||PRESETS.base;const h=(ws.hurdle||14)/100;
let iv={objs:[],fin:[],syn:[],integ:[],risks:[],dd:[]},va={},st={},stressSl=[],scenRows=[],rc={},recBtns=[],invOK=false;
const scenBtns=[["down","Downside"],["base","Base"],["up","Upside"]].map((x,i)=>{const on=ws.scen===x[0];return {label:x[1],bl:i?"#D5DBE3":"transparent",bg:on?"#0B1A2C":"#FFFFFF",fg:on?"#FFFFFF":"#17212F",pick:()=>{updWS({scen:x[0],stress:Object.assign({},PRESETS[x[0]])});self.setState({activeScen:null})}}});
if(t){const stressOf=(st0)=>{const aa=a;if(aa.normE==null||evOf(aa)==null)return null;const normE=aa.normE*(1+st0.norm/100);const rv=tv(t,"rev");const lostE=rv==null?0:rv*st0.attr/100*0.45;const syn=((aa.cs||0)+(aa.rs||0)*aa.margin/100)*st0.syn/100;const ev=evOf(aa)*(1+st0.val/100);const integ=(aa.integ||0)*(1+st0.integ/100);const contrib=normE-lostE+syn;const inv=ev*(1+aa.fee/100)+integ;const maxEV=Math.max(0,(contrib/h-integ)/(1+aa.fee/100));return {normE,lostE,syn,ev,integ,contrib,inv,yld:div(contrib,inv),maxEV,head:maxEV-ev,eff:normE-lostE>0?ev/(normE-lostE):null}};
const ST=stressOf(sx);invOK=!!ST;
const fmtH=v=>(v>=0?"+":"−")+"£"+Math.abs(v).toFixed(1)+"m";
if(ST){const yc=ST.yld>=h?"#0F766E":(ST.yld>=h*0.85?"#C2793A":"#A3480F");const scale=Math.max(h,ST.yld||0)*1.35||1;
st={contrib:m1(ST.contrib),inv:m1(ST.inv),yld:pc(ST.yld),hurdle:ws.hurdle+"%",yc,yW:Math.max(0,Math.min(100,(ST.yld||0)/scale*100)).toFixed(1),hW:Math.min(99,h/scale*100).toFixed(1),maxEV:m1(ST.maxEV),head:fmtH(ST.head),hc:ST.head>=0?"#0F766E":"#A3480F"};
const vscale=Math.max(ST.maxEV,ST.ev)*1.15||1;
va={ev:m1(ST.ev),max:m1(ST.maxEV),evW:(ST.ev/vscale*100).toFixed(1),maxW:(ST.maxEV/vscale*100).toFixed(1),headTxt:ST.head>=0?"Price sits "+m1(ST.head)+" below the illustrative maximum":"Price exceeds the illustrative maximum by "+m1(-ST.head),hc:ST.head>=0?"#0F766E":"#A3480F",head:xx(R.head),synAdj:xx(R.synAdj),eff:xx(ST.eff),equity:R.equity==null?"Unknown (net debt not provided)":m1(R.equity*(1+0)+(ST.ev-R.ev)),inv:m1(ST.inv)};
const SS=[{k:"syn",label:"Synergy realisation",min:0,max:150,step:5,fmt:v=>v+"% of plan",note:"Applies to cost and revenue synergies"},{k:"attr",label:"Customer attrition (target revenue)",min:0,max:30,step:1,fmt:v=>v+"%",note:tv(t,"rev")==null?"Needs target revenue to apply":"Lost EBITDA at a 45% contribution margin: "+m1(ST.lostE)},{k:"norm",label:"EBITDA normalisation adjustment",min:-30,max:0,step:1,fmt:v=>v+"%",note:"Diligence finds lower EBITDA, but price stays on vendor figure"},{k:"integ",label:"Integration cost overrun",min:0,max:100,step:5,fmt:v=>"+"+v+"%",note:"Integration costs "+m1(ST.integ)},{k:"val",label:"Acquisition valuation change",min:-10,max:30,step:1,fmt:v=>(v>0?"+":"")+v+"%",note:"Competitive auction or price chip · EV "+m1(ST.ev)}];
stressSl=SS.map(x=>({label:x.label,min:x.min,max:x.max,step:x.step,val:sx[x.k],txt:x.fmt(sx[x.k]),note:x.note,on:e=>{const v=parseFloat(e.target.value);setWS(w=>{const n=Object.assign({},w.stress);n[x.k]=v;return Object.assign({},w,{stress:n,scen:"custom"})});self.setState({activeScen:null})}}));
scenRows=[["down","Downside"],["base","Base"],["up","Upside"]].map(x=>{const r=stressOf(PRESETS[x[0]]);const on=ws.scen===x[0];return {label:x[1],yld:pc(r.yld),yc:r.yld>=h?"#0F766E":"#A3480F",max:m1(r.maxEV),head:fmtH(r.head),hc:r.head>=0?"#0F766E":"#A3480F",bg:on?"#F0F8F6":"#FFFFFF"}});}
const strat=R.close==null?0:R.close;let signal,why;
if(!ST){signal="Insufficient data";why="A valuation and EBITDA are needed before an investment signal can be given. Missing: "+missFor(t).join(", ")+"."}
else if(ST.yld>=h&&strat>=0.45){signal="Proceed";why="Clears the "+ws.hurdle+"% hurdle and closes "+pc0(strat)+" of the weighted strategic gap."}
else if(ST.yld>=h&&strat>=0.25){signal="Proceed subject to conditions";why="Financially attractive ("+pc(ST.yld)+" yield) but closes only "+pc0(strat)+" of the strategic gap. Needs a clear role in a wider plan."}
else if(ST.yld>=h){signal="Defer";why="Meets the hurdle but adds little strategically ("+pc0(strat)+" of the gap)."}
else if(ST.yld>=h*0.8||strat>=0.45){signal="Defer";why="Yield of "+pc(ST.yld)+" is below the "+ws.hurdle+"% hurdle in this case"+(strat>=0.45?", though it is strategically important. Renegotiate price or structure.":".")}
else{signal="Reject";why="Below the hurdle ("+pc(ST.yld)+") with limited strategic contribution in this case."}
if(ST&&estCount(t))why+=" Based partly on "+estCount(t)+" estimated figure(s).";
const choice=ws.rec[t.id]||(signal==="Insufficient data"?"Not yet decided":signal);
const REC=["Proceed","Proceed subject to conditions","Defer","Reject"];
const recCol=c=>c==="Proceed"?["#0F766E","#FFFFFF"]:(c==="Proceed subject to conditions"?["#DDF1EC","#0B5A54"]:(c==="Defer"?["#FBEBDA","#8A4B0F"]:(c==="Reject"?["#F6E0DA","#8F2F14"]:["#EEF1F4","#3E5C7C"])));
recBtns=REC.map(r=>{const on=choice===r;const cc=recCol(r);return {label:r,bg:on?cc[0]:"#FFFFFF",fg:on?cc[1]:"#17212F",bd:on?cc[0]:"#D5DBE3",pick:()=>setWS(w=>{const n=Object.assign({},w.rec);n[t.id]=r;return Object.assign({},w,{rec:n})})}});
const rcc=recCol(choice);
rc={choice,bg:rcc[0],fg:rcc[1],signal,why,sfg:signal==="Proceed"?"#0F766E":(recCol(signal)[1]==="#3E5C7C"?"#3E5C7C":recCol(signal)[1]),override:!!ws.rec[t.id]&&ws.rec[t.id]!==signal&&signal!=="Insufficient data",notes:ws.notes[t.id]!==undefined?ws.notes[t.id]:(t.notes||""),onNotes:e=>{const v=e.target.value;setWS(w=>{const n=Object.assign({},w.notes);n[t.id]=v;return Object.assign({},w,{notes:n})})}};
iv={name:dn(t),dir:t.dir||t.sub||"",thesis:t.thesis||"No acquisition thesis recorded yet. Edit the target to add one.",cx:t.cx||"Not assessed",cxc:cxCol(t.cx),synNote:s.synNote,objs:objCard([t],R),noObjs:!ws.objs.length,
fin:[{l:"Group revenue",b:m1(gRev),a:m1(R.revPF)},{l:"Post-synergy EBITDA",b:m1(gE),a:m1(R.ePost)},{l:"EBITDA margin (post-synergy)",b:pc(R.m0),a:pc(R.mPost)},{l:"Recurring revenue",b:pc(R.rec0P),a:pc(R.recPct)},{l:intlLbl,b:pc(R.intl0),a:pc(R.intl)},{l:"Enterprise value → equity price",b:m1(R.evK),a:R.equity==null?"equity unknown":m1(R.equity)},{l:"Total investment · budget used",b:m1(R.inv),a:pc0(R.budUse)}],
syn:[{l:"Cost synergies (run-rate)",v:a.cs==null?"Not assessed":m1(a.cs)},{l:"Revenue synergies × "+a.margin+"% margin",v:a.rs==null?"Not assessed":m1(a.rs)+" → "+m1(a.rs*a.margin/100)},{l:"Total EBITDA synergies",v:m1(R.syn)},{l:"Time to run-rate",v:a.years+(a.years===1?" year":" years")}],
integ:((t.integList&&t.integList.length)?t.integList:["Integration complexity assessed as "+(t.cx||"not assessed").toLowerCase(),"Integration costs "+(a.integ==null?"not yet assessed":"estimated at "+m1(a.integ)+", mostly in years 1–2"),"Detailed integration plan to be developed in confirmatory diligence"]).map(x=>({t:x})),
risks:(t.risks&&t.risks.length?t.risks:["No transaction risks recorded yet. Edit the target to add them."]).map(x=>({t:x})),
dd:((t.dd&&t.dd.length)?t.dd:["Quality of earnings: confirm normalised EBITDA and the recurring revenue definition","Customer contracts: churn by cohort, concentration and change-of-control clauses","Management retention and incentive alignment after completion"].concat(missFor(t).map(m=>"Obtain "+m+" (currently unknown)"))).map(x=>({t:x}))};}

// ---------- wizard ----------
let wz={open:false};
if(S.wiz&&S.draft){const dr=S.draft,step=S.wiz.step;
const updD=fn=>self.setState(st0=>({draft:fn(st0.draft)}));
const fText=(label,key,ph,col)=>({isText:true,label,val:dr[key]||"",ph:ph||"",col:col||"auto",on:e=>{const v=e.target.value;updD(x=>Object.assign({},x,{[key]:v}))}});
const fArea=(label,key,ph,isList)=>({isArea:true,label,val:isList?(dr[key]||[]).join("\n"):(dr[key]||""),ph:ph||"",col:"1 / -1",on:e=>{const v=e.target.value;updD(x=>Object.assign({},x,{[key]:isList?v.split("\n"):v}))}});
const fSel=(label,key,opts,col)=>({isSelect:true,label,val:dr[key]||"",opts:opts.map(o=>typeof o==="string"?{v:o,l:o}:o),col:col||"auto",on:e=>{const v=e.target.value;updD(x=>Object.assign({},x,{[key]:v}))}});
const fHead=(label,hint)=>({isHead:true,label,hint:hint||"",col:"1 / -1"});
const fInfo=(label,text,col)=>({isInfo:true,label,text,col:col||"1 / -1"});
const fNum=(label,grp,key,unit,hint,chk)=>{const fo=dr[grp][key]||F(null);const v=fv(fo);const err=chk?chk(v):"";const conf=v!=null&&fo.s!=="e",est=v!=null&&fo.s==="e";
const setS=sv=>()=>updD(x=>{const g=Object.assign({},x[grp]);g[key]=Object.assign({},g[key]||F(null),{s:sv});return Object.assign({},x,{[grp]:g})});
return {isNum:true,label,unit:unit||"",col:"auto",val:fo.v==null?"":String(fo.v),stTxt:v==null?"Unknown":(est?"Estimate":"Confirmed"),stC:v==null?"#6B7787":(est?"#8A5A1E":"#0F766E"),bd:err?"#C2793A":"#D5DBE3",
msg:err||(v==null?(hint?hint+" · ":"")+"Leave blank if unknown. Never treated as zero.":(hint||"")),hc:err?"#A3480F":"#5B6778",
cBg:conf?"#0F766E":"#FFFFFF",cFg:conf?"#FFFFFF":(v==null?"#9AA7B6":"#17212F"),eBg:est?"#C2793A":"#FFFFFF",eFg:est?"#FFFFFF":(v==null?"#9AA7B6":"#17212F"),
on:e=>{const sv=e.target.value;const n=parseFloat(sv);updD(x=>{const g=Object.assign({},x[grp]);g[key]={v:sv===""||isNaN(n)?null:n,s:(g[key]||{}).s||"c"};return Object.assign({},x,{[grp]:g})})},setC:setS("c"),setE:setS("e")}};
const fAlloc=(label,field,listKey,pal)=>{const defs=ws[listKey];const rv=fv(dr.fin.rev);const al=defs.reduce((s0,dd0)=>s0+(+((dr[field]||{})[dd0.id])||0),0);const nk="new_"+field;
return {isAlloc:true,label,col:"auto",rows:defs.map((dd0,i)=>({name:dd0.name,c:pal[i%pal.length],val:(dr[field]||{})[dd0.id]==null?"":(dr[field]||{})[dd0.id],on:e=>{const n=parseFloat(e.target.value);updD(x=>{const o=Object.assign({},x[field]);if(isNaN(n)||n<=0)delete o[dd0.id];else o[dd0.id]=n;return Object.assign({},x,{[field]:o})})}})),
sum:"Allocated "+m1(al)+(rv!=null?" of "+m1(rv)+(Math.abs(al-rv)<0.05?"":(al<rv?" · "+m1(rv-al)+" unallocated":" · exceeds revenue")):" · revenue unknown"),sumC:rv!=null&&al>rv+0.05?"#A3480F":"#5B6778",empty:!defs.length,
newVal:S.newCat[nk]||"",onNew:e=>{const v=e.target.value;self.setState(st0=>({newCat:Object.assign({},st0.newCat,{[nk]:v})}))},addNew:()=>{const nm=(S.newCat[nk]||"").trim();if(!nm)return;setWS(w=>Object.assign({},w,{[listKey]:w[listKey].concat([{id:uid(),name:nm,v:0}])}));self.setState(st0=>({newCat:Object.assign({},st0.newCat,{[nk]:""})}))},addPh:listKey==="geos"?"Add a new market, e.g. France":(listKey==="segs"?"Add a new segment":"Add a new customer sector")}};
const capRows=caps.map(c=>{const v=tCap(dr,c);const tl=c.ev.basis==="evidence"?lineOf(c).reduce((a,l)=>a+(+((dr[l.kind]||{})[l.id])||0),0):0;const sug=tl>0?r05(revScore(tl)):null;const af=Math.min(5,Math.max(c.cur,v-disc));const cl=Math.max(0,Math.min(gap(c),af-c.cur));const ov=v>=2.5&&c.cur>=3;
return {hasSug:sug!=null,sug:sug!=null?"Revenue evidence: "+m1(tl)+" in mapped lines suggests "+sug.toFixed(1):"",sugTxt:sug!=null?sug.toFixed(1):"",useSug:()=>updD(x=>{const o=Object.assign({},x.caps);o[c.id]=sug;return Object.assign({},x,{caps:o})}),name:c.name,val:v,txt:v?v.toFixed(1):"None",cur:"Group today "+c.cur.toFixed(1)+" · desired "+c.des.toFixed(1),effect:cl>0?"Closes "+cl.toFixed(1)+" of "+gap(c).toFixed(1)+" gap":(ov?"Overlap: counted once, not added":(v>0?"No uplift: group already at or above":"No contribution")),ec:cl>0?"#0F766E":(ov?"#3E5C7C":"#5B6778"),
on:e=>{const n=parseFloat(e.target.value);updD(x=>{const o=Object.assign({},x.caps);if(!n)delete o[c.id];else o[c.id]=n;return Object.assign({},x,{caps:o})})}}});
const pos=v=>v!=null&&v<0?"Must be zero or more":"";
const steps=["Company overview","Financial profile","Strategic contribution","Acquisition assumptions","Review"];
let fields=[];
if(step===0)fields=[fText("Company name","name","e.g. Halden Software BV"),fText("Project codename (optional)","codename","e.g. Project Halden"),fArea("Business description","desc","What the company does, for whom, and how it makes money"),fSel("Technology subsector","sub",SUBS),fSel("Opportunity status","status",STATUSES),fText("Headquarters","hq","City, country"),fText("Geographic presence","presence","Countries or regions where it operates"),fSel("Ownership structure","ownership",OWN),fSel("Business model","model",MODELS)];
if(step===1){const evRow=dr.valBasis==="mult"?fNum("EV / EBITDA multiple","fin","mult","x","EV is derived from the multiple × normalised EBITDA",v=>v!=null&&v<=0?"Must be above zero":""):fNum("Indicative enterprise value","fin","ev","£m","",pos);
fields=[fHead("Headline financials","Mark each figure as confirmed (e.g. audited accounts) or an estimate (e.g. broker guidance). Leave blank when unknown."),fNum("Revenue","fin","rev","£m","Last full year",v=>v!=null&&v<=0?"Revenue must be above zero":""),fNum("Revenue growth","fin","growth","%","Year on year"),fNum("Reported EBITDA","fin","ebitdaR","£m","As reported",v=>v!=null&&fv(dr.fin.rev)!=null&&v>fv(dr.fin.rev)?"EBITDA can't exceed revenue":""),fNum("Normalised EBITDA","fin","ebitdaN","£m","After one-offs and adjustments. If blank, reported EBITDA is used",v=>v!=null&&fv(dr.fin.rev)!=null&&v>fv(dr.fin.rev)?"EBITDA can't exceed revenue":""),fNum("Recurring revenue","fin","rec","%","Share of revenue under contract",v=>v!=null&&(v<0||v>100)?"Must be between 0 and 100":""),fNum("Net debt / (net cash)","fin","netDebt","£m","Negative for net cash. Needed for equity price"),
fHead("Valuation","Enter either an enterprise value or an EV/EBITDA multiple."),{isToggle:true,col:"1 / -1",label:"Valuation basis",opts:[{l:"Enterprise value",on:dr.valBasis!=="mult",pick:()=>updD(x=>Object.assign({},x,{valBasis:"ev"}))},{l:"EV / EBITDA multiple",on:dr.valBasis==="mult",pick:()=>updD(x=>Object.assign({},x,{valBasis:"mult"}))}].map(o=>Object.assign(o,{bg:o.on?"#0B1A2C":"#FFFFFF",fg:o.on?"#FFFFFF":"#17212F"}))},evRow,fInfo("Implied",(()=>{const e=dr.valBasis==="mult"?(fv(dr.fin.mult)!=null&&(fv(dr.fin.ebitdaN)!=null?fv(dr.fin.ebitdaN):fv(dr.fin.ebitdaR))>0?fv(dr.fin.mult)*(fv(dr.fin.ebitdaN)!=null?fv(dr.fin.ebitdaN):fv(dr.fin.ebitdaR)):null):fv(dr.fin.ev);const ne=fv(dr.fin.ebitdaN)!=null?fv(dr.fin.ebitdaN):fv(dr.fin.ebitdaR);const nd=fv(dr.fin.netDebt);return "EV "+m1(e)+" · EV/EBITDA "+xx(e!=null&&ne>0?e/ne:null)+" · equity price "+(e!=null&&nd!=null?m1(e-nd):"needs EV and net debt")})(),"auto"),
fHead("Revenue breakdown","Optional. Amounts in £m. Any revenue not allocated is shown as “Unallocated”, not dropped."),fAlloc("By business segment","segs","segs",PAL),fAlloc("By geography","geos","geos",PAL)];}
if(step===2){const gapsA=caps.filter(c=>{const v=tCap(dr,c);return Math.max(0,Math.min(gap(c),Math.min(5,Math.max(c.cur,v-disc))-c.cur))>0}).map(c=>c.name);const ovA=caps.filter(c=>tCap(dr,c)>=2.5&&c.cur>=3).map(c=>c.name);
fields=[fHead("Capabilities contributed","Score the target's own strength in each capability (0–5, management assessment). After a deal, each capability counts as the higher of the group's score and the target's score minus a "+disc.toFixed(1)+"-point integration discount. Scores are never added together, so overlapping capabilities aren't double-counted."),{isCap:true,col:"1 / -1",rows:capRows,empty:!caps.length},
fInfo("Strategic gaps addressed",gapsA.length?gapsA.join(", "):"None yet","auto"),fInfo("Capability overlap with the group",ovA.length?ovA.join(", "):"None","auto"),
fHead("Market and IP"),fAlloc("Customer segments served · £m","secs","secs",SECPAL),fArea("Customer segments (notes)","customers","Who the target sells to"),fArea("Geographic expansion opportunities","expansion","New markets this would open for the group"),fArea("Proprietary technology and intellectual property","ip","Owned platforms, patents, data assets, licences relied on")];}
if(step===3)fields=[fHead("Synergy assumptions","Unknown synergies are shown as “not assessed” in simulations rather than silently set to zero."),fNum("Potential cost synergies","deal","cs","£m / yr","Run-rate",pos),fNum("Potential revenue synergies","deal","rs","£m / yr","Run-rate cross-sell",pos),fNum("Incremental margin on revenue synergies","deal","margin","%","EBITDA conversion",v=>v!=null&&(v<0||v>100)?"Must be between 0 and 100":""),fNum("Integration costs","deal","integ","£m","One-off",pos),fNum("Transaction fees","deal","fee","% of EV","Advisory, legal, diligence",v=>v!=null&&(v<0||v>20)?"Expected between 0 and 20%":""),fSel("Integration complexity","cx",CX),
fHead("Thesis and risks"),fText("Strategic direction (short label)","dir","e.g. Platform pivot: software and Europe","1 / -1"),fArea("Acquisition thesis","thesis","Why this acquisition, and how it changes the group"),fArea("Key transaction risks (one per line)","risks","",true),fArea("Integration considerations (one per line)","integList","",true),fArea("Outstanding diligence questions (one per line)","dd","",true)];
const miss=missFor(dr);const cp=complete(dr);
if(step===4){const rr=simL([dr],{[dr.id]:Object.assign(def(dr),ws.assump[dr.id]||{})});
fields=[fHead("Review",miss.length?"You can save now and complete the rest later. Missing figures are excluded from calculations and flagged wherever they're needed.":"Core figures are complete."),fInfo("Company",(dr.codename?dr.codename+" · ":"")+(dr.name||"Unnamed")+" · "+(dr.sub||"—")+" · "+(dr.hq||"HQ unknown")+" · "+dr.status,"1 / -1"),fInfo("Data completeness",Math.round(cp*100)+"% · "+estCount(dr)+" estimate(s) · "+(miss.length?"missing "+miss.join(", "):"no core gaps"),"1 / -1"),
fInfo("Weighted strategic gap closed",closure([dr])==null?"No capability gaps defined":pc0(closure([dr])),"auto"),fInfo("Pro forma revenue",m1(rr.revPF),"auto"),fInfo("Enterprise value · equity price",m1(rr.evK)+" · "+(rr.equity==null?"equity unknown":m1(rr.equity)),"auto"),fInfo("Total investment · budget used",m1(rr.inv)+" · "+pc0(rr.budUse),"auto")]}
const errs=[];if(!(dr.name||"").trim()&&!(dr.codename||"").trim())errs.push("Give the target a company name or codename");
[["fin","rev"],["fin","ebitdaR"],["fin","ebitdaN"],["fin","rec"],["fin","ev"],["fin","mult"],["deal","cs"],["deal","rs"],["deal","integ"],["deal","margin"],["deal","fee"]].forEach(k=>{const v=fv(dr[k[0]][k[1]]);if(v==null)return;if(v<0&&k[1]!=="netDebt")errs.push(k[1]+" can't be negative");if((k[1]==="rec"||k[1]==="margin")&&v>100)errs.push(k[1]+" over 100%");if(k[1]==="rev"&&v===0)errs.push("Revenue can't be zero")});
const save=goSim=>()=>{if(errs.length){self.setState(st0=>({wiz:Object.assign({},st0.wiz,{err:errs[0]})}));return}const clean=Object.assign({},dr,{source:dr.source||"Manual entry",updated:S.wiz.mode==="edit"?Date.now():null,risks:(dr.risks||[]).map(x=>x.trim()).filter(Boolean),integList:(dr.integList||[]).map(x=>x.trim()).filter(Boolean),dd:(dr.dd||[]).map(x=>x.trim()).filter(Boolean)});
setWS(w=>{const exists=w.targets.some(x=>x.id===clean.id);return Object.assign({},w,{targets:exists?w.targets.map(x=>x.id===clean.id?clean:x):w.targets.concat([clean])})});self.setState({wiz:null,draft:null,sel:clean.id,screen:goSim?"sim":S.screen,compare:false,toast:dn(clean)+(S.wiz.mode==="add"?" added":" saved")+(miss.length?" · incomplete":"")})};
wz={open:true,title:S.wiz.mode==="add"?"Add acquisition target":"Edit "+dn(dr),sub:"Step "+(step+1)+" of 5 · "+steps[step],fields,steps:steps.map((l,i)=>({n:i+1,l,bg:i===step?"#0B1A2C":(i<step?"#E3F3F0":"#FFFFFF"),fg:i===step?"#FFFFFF":(i<step?"#0B5A54":"#5B6778"),bd:i===step?"#0B1A2C":"#D5DBE3",go:()=>self.setState(st0=>({wiz:Object.assign({},st0.wiz,{step:i,err:""})}))})),
stat:Math.round(cp*100)+"% complete · "+estCount(dr)+" estimate(s)"+(miss.length?" · unknown: "+miss.join(", "):""),err:S.wiz.err||"",hasErr:!!S.wiz.err,isFirst:step===0,notFirst:step>0,isLast:step===4,notLast:step<4,draftLbl:step===4?(S.wiz.mode==='add'?'Save target':'Save changes'):(S.wiz.mode==='add'?'Save draft':'Save changes'),
back:()=>self.setState(st0=>({wiz:Object.assign({},st0.wiz,{step:Math.max(0,step-1),err:""})})),next:()=>self.setState(st0=>({wiz:Object.assign({},st0.wiz,{step:Math.min(4,step+1),err:""})})),saveDraft:save(false),saveSim:save(true),saveLbl:S.wiz.mode==="add"?"Save target":"Save changes",
cancel:()=>ask("Discard "+(S.wiz.mode==="add"?"this new target":"your changes")+"?","Anything you've entered in this form will be lost. Use “Save draft” to keep an incomplete target.","Discard",()=>self.setState({wiz:null,draft:null}))};}

// ---------- CSV import ----------
const IMPF=[{k:"name",l:"Company name",req:true,al:["company_name","company","name","target","target_name"]},{k:"codename",l:"Project codename",al:["project_name","project","codename","project_codename"]},{k:"desc",l:"Description",al:["description","business_description","desc","overview"]},{k:"sub",l:"Subsector",al:["subsector","sector","technology_subsector","segment"]},{k:"hq",l:"Headquarters",al:["headquarters","hq","location","city","country"]},{k:"presence",l:"Geographic presence",al:["geographic_presence","presence","geographies","regions"]},{k:"ownership",l:"Ownership",al:["ownership","ownership_structure","owner","owners"]},{k:"model",l:"Business model",al:["business_model","model"]},{k:"status",l:"Opportunity status",al:["status","opportunity_status","stage"]},
{k:"f.rev",l:"Revenue (£m)",n:true,al:["revenue_gbp_m","revenue","sales","turnover","revenue_m"]},{k:"f.ebitdaR",l:"Reported EBITDA (£m)",n:true,al:["reported_ebitda_gbp_m","reported_ebitda","ebitda","ebitda_m"]},{k:"f.ebitdaN",l:"Normalised EBITDA (£m)",n:true,al:["normalised_ebitda_gbp_m","normalised_ebitda","normalized_ebitda","adjusted_ebitda"]},{k:"f.rec",l:"Recurring revenue (%)",n:true,pct:true,al:["recurring_revenue_pct","recurring_pct","recurring","recurring_revenue","recurring_revenue_percent"]},{k:"f.growth",l:"Revenue growth (%)",n:true,al:["revenue_growth_pct","growth","revenue_growth","growth_pct"]},{k:"f.ev",l:"Enterprise value (£m)",n:true,al:["enterprise_value_gbp_m","enterprise_value","ev","valuation","ev_m"]},{k:"f.mult",l:"EV/EBITDA multiple",n:true,al:["ev_ebitda_multiple","multiple","ev_ebitda","ev_to_ebitda"]},{k:"f.netDebt",l:"Net debt (£m)",n:true,al:["net_debt_gbp_m","net_debt"]},{k:"d.cs",l:"Cost synergies (£m)",n:true,al:["cost_synergies_gbp_m","cost_synergies"]},{k:"d.rs",l:"Revenue synergies (£m)",n:true,al:["revenue_synergies_gbp_m","revenue_synergies"]},{k:"d.integ",l:"Integration costs (£m)",n:true,al:["integration_costs_gbp_m","integration_costs","integration_cost"]},{k:"cx",l:"Integration complexity",al:["integration_complexity","complexity"]},{k:"risks",l:"Key risks (separate with ;)",al:["key_risks","risks"]}].concat(caps.map(c=>({k:"c."+c.id,l:"Capability score: "+c.name,n:true,cap:true,al:["capability_"+normH(c.name),normH(c.name),"cap_"+normH(c.name)]})));
const tplCols=["company_name","project_name","description","subsector","headquarters","geographic_presence","ownership","business_model","status","revenue_gbp_m","reported_ebitda_gbp_m","normalised_ebitda_gbp_m","recurring_revenue_pct","revenue_growth_pct","enterprise_value_gbp_m","ev_ebitda_multiple","net_debt_gbp_m","cost_synergies_gbp_m","revenue_synergies_gbp_m","integration_costs_gbp_m","integration_complexity","key_risks"].concat(caps.map(c=>"capability_"+normH(c.name)));
const tplEx=["Example Software Ltd","Project Example","Vertical SaaS for UK logistics operators","Vertical SaaS","Leeds, UK","UK, Ireland","Founder-owned","Recurring SaaS","Screening","8.5","2.1","1.9","82","15","","","","0.4","","0.8","Medium","Customer concentration; key-person risk"].concat(caps.map(()=>""));
const tplHref="data:text/csv;charset=utf-8,"+encodeURIComponent(tplCols.map(csvEsc).join(",")+"\n"+tplEx.map(csvEsc).join(",")+"\n");
let cv={open:false};
if(S.csv){const C=S.csv;const updCsv=patch=>self.setState(st0=>({csv:Object.assign({},st0.csv,patch)}));
const load=txt=>{const rows=parseCSV(txt||"");if(rows.length<2){updCsv({text:txt,err:"Couldn't find a header row and at least one data row."});return}const hd=rows[0].map(x=>String(x).trim());const map={};hd.forEach((hh,i)=>{const n=normH(hh);const m=IMPF.find(fd=>fd.al.indexOf(n)>=0);if(m&&Object.keys(map).map(k=>map[k]).indexOf(m.k)<0)map[i]=m.k});updCsv({text:txt,headers:hd,rows:rows.slice(1),map,step:1,err:""})};
const build=()=>{const out=[];(C.rows||[]).forEach((row,ri)=>{const tg=blankTarget();tg.created=Date.now()+ri;tg.source="CSV import";const errs=[],warns=[];
Object.keys(C.map||{}).forEach(ci=>{const k=C.map[ci];if(!k)return;const raw=row[ci]==null?"":String(row[ci]).trim();const fd=IMPF.find(x=>x.k===k);if(!fd)return;
if(fd.n){const p=parseNum(raw);if(p.bad){errs.push(fd.l+": “"+raw+"” is not a number");return}if(p.v==null)return;let v=p.v;if(fd.pct&&v>0&&v<=1&&raw.indexOf("%")<0){v=v*100;warns.push(fd.l+" read as "+v+"%")}if(fd.pct&&(v<0||v>100)){errs.push(fd.l+" must be 0–100");return}
if(fd.cap){tg.caps[k.slice(2)]=Math.max(0,Math.min(5,v));return}const parts=k.split(".");if(parts[0]==="f"){if(parts[1]!=="netDebt"&&v<0){errs.push(fd.l+" can't be negative");return}tg.fin[parts[1]]=F(v,"e")}else tg.deal[parts[1]]=F(v,"e");return}
if(k==="status"){const m=STATUSES.find(x=>x.toLowerCase()===raw.toLowerCase());if(raw&&!m)warns.push("Status “"+raw+"” not recognised; set to Screening");tg.status=m||"Screening";return}
if(k==="cx"){const m=CX.find(x=>x.toLowerCase().replace("–","-")===raw.toLowerCase().replace("–","-"));tg.cx=m||(raw?"Medium":tg.cx);return}
if(k==="risks"){tg.risks=raw.split(";").map(x=>x.trim()).filter(Boolean);return}
if(k==="sub"){tg.sub=raw||tg.sub;return}tg[k]=raw});
if(fv(tg.fin.ev)==null&&fv(tg.fin.mult)!=null)tg.valBasis="mult";
if(!tg.name&&!tg.codename)errs.push("Company name is required");
if(fv(tg.fin.rev)==null)warns.push("Revenue unknown");if(fv(tg.fin.ev)==null&&fv(tg.fin.mult)==null)warns.push("Valuation unknown");
out.push({tg,errs,warns})});return out};
const built=C.step>=2?build():[];const valid=built.filter(x=>!x.errs.length);
const fieldOpts=[{v:"",l:"Don't import"}].concat(IMPF.map(fd=>({v:fd.k,l:fd.l+(fd.req?" *":"")})));
const mapped=Object.keys(C.map||{}).map(k=>C.map[k]).filter(Boolean);
cv={open:true,step:C.step||0,isSource:!C.step,isMap:C.step===1,isPreview:C.step===2,isDone:C.step===3,err:C.err||"",hasErr:!!C.err,tplHref,text:C.text||"",
steps:["Upload","Map columns","Preview & validate","Done"].map((l,i)=>({n:i+1,l,bg:i===(C.step||0)?"#0B1A2C":(i<(C.step||0)?"#E3F3F0":"#FFFFFF"),fg:i===(C.step||0)?"#FFFFFF":(i<(C.step||0)?"#0B5A54":"#5B6778")})),
onFile:e=>{const fl=e.target.files&&e.target.files[0];if(!fl)return;if(fl.size>2000000){updCsv({err:"That file is over 2 MB. Split it into smaller files."});return}const rd=new FileReader();rd.onload=()=>load(String(rd.result||""));rd.onerror=()=>updCsv({err:"Couldn't read that file. Try pasting the CSV text instead."});rd.readAsText(fl)},
onText:e=>updCsv({text:e.target.value}),usePaste:()=>load(C.text||""),
mapRows:(C.headers||[]).map((hh,i)=>({h:hh||"(blank header)",sample:(C.rows||[]).slice(0,3).map(r=>r[i]).filter(x=>x!=null&&String(x).trim()!=="").join(" · ").slice(0,60)||"—",val:(C.map||{})[i]||"",opts:fieldOpts,on:e=>{const v=e.target.value;self.setState(st0=>{const m=Object.assign({},st0.csv.map);Object.keys(m).forEach(k=>{if(v&&m[k]===v)delete m[k]});if(v)m[i]=v;else delete m[i];return {csv:Object.assign({},st0.csv,{map:m})}})}})),
mapOk:mapped.indexOf("name")>=0||mapped.indexOf("codename")>=0,mapMsg:mapped.indexOf("name")>=0||mapped.indexOf("codename")>=0?mapped.length+" columns mapped":"Map a column to Company name (or Project codename) to continue",
toPreview:()=>updCsv({step:2}),backMap:()=>updCsv({step:1}),backSrc:()=>updCsv({step:0}),
prev:built.slice(0,50).map(x=>({name:dn(x.tg),rev:fig(x.tg.fin.rev,m1).t,eb:fig(x.tg.fin.ebitdaN.v!=null?x.tg.fin.ebitdaN:x.tg.fin.ebitdaR,m1).t,ev:x.tg.valBasis==="mult"?xx(fv(x.tg.fin.mult))+" multiple":fig(x.tg.fin.ev,m1).t,status:x.tg.status,msg:x.errs.length?x.errs.join("; "):(x.warns.length?x.warns.join("; "):"Ready"),mc:x.errs.length?"#A3480F":(x.warns.length?"#8A5A1E":"#0F766E"),bg:x.errs.length?"#FDF3EE":"#FFFFFF",ok:x.errs.length?"Skip":"Import"})),
summary:valid.length+" of "+built.length+" rows ready to import"+(built.length-valid.length?" · "+(built.length-valid.length)+" will be skipped (errors)":"")+(built.length>50?" · showing first 50":""),canImport:valid.length>0,impBlocked:!valid.length,impOp:valid.length?1:0.45,impLbl:'Import '+valid.length+' target'+(valid.length===1?'':'s'),mapBlocked:!(mapped.indexOf('name')>=0||mapped.indexOf('codename')>=0),mapOp:(mapped.indexOf('name')>=0||mapped.indexOf('codename')>=0)?1:0.45,foot:C.step===1?(mapped.indexOf('name')>=0||mapped.indexOf('codename')>=0?mapped.length+' columns mapped':'Map a column to Company name (or Project codename) to continue'):(C.step===2?'Nothing is imported until you confirm':(C.step===3?'':'Files stay in your browser; nothing is uploaded to a server')),
doImport:()=>{const n=valid.length;setWS(w=>Object.assign({},w,{mode:w.mode,targets:w.targets.concat(valid.map(x=>x.tg))}));updCsv({step:3,imported:n})},
done:(C.imported||0)+" target"+((C.imported||0)===1?"":"s")+" imported. Imported figures are marked as estimates until you confirm them in each target profile.",
close:set({csv:null}),closeView:set({csv:null,screen:"universe",sort:"recent",filter:"all",statusF:"all",search:""})};}

// ---------- capability breakdown panel ----------
let cp={};
if(S.capP){const c=caps.find(x=>x.id===S.capP.id);const raw=ws.caps.find(x=>x.id===S.capP.id);if(c&&raw){const e=c.ev;const isEv=e.basis==="evidence";const tg=S.capP.tid?tById(S.capP.tid):null;
const chips=k=>ws[k].map(l=>{const on=(raw[k]||[]).indexOf(l.id)>=0;return {cls:on?"":"chip-off",name:l.name+" · "+m1(+l.v||0),bg:on?"#0F766E":"#FFFFFF",fg:on?"#FFFFFF":"#3E5C7C",bd:on?"#0F766E":"#D5DBE3",toggle:()=>updC(c.id,x=>{const a=(x[k]||[]).slice();const i=a.indexOf(l.id);if(i>=0)a.splice(i,1);else a.push(l.id);return {[k]:a}})}});
const numIn=k=>ev=>{const v=parseFloat(ev.target.value);updC(c.id,()=>({[k]:isNaN(v)?null:v}))};
const f2=v=>v==null?"—":v.toFixed(2);
const evPart=isEv?Math.min(e.anchor,e.raw):0;const jPart=isEv?Math.max(0,e.ov):e.score;const negPart=isEv&&e.ov<0?Math.min(-e.ov,e.anchor):0;
cp={name:c.name,score:c.cur.toFixed(1),des:c.des.toFixed(1),isEv,isJudge:!isEv,basisLbl:isEv?"Evidence-based":"Judgement-led",
evBg:isEv?"#0B1A2C":"#FFFFFF",evFg:isEv?"#FFFFFF":"#17212F",jBg:!isEv?"#0B1A2C":"#FFFFFF",jFg:!isEv?"#FFFFFF":"#17212F",
setEv:()=>updC(c.id,x=>({basis:"evidence",overlay:x.overlay||0,bench:x.bench||35})),setJudge:()=>updC(c.id,()=>({basis:"judgement"})),
segChips:chips("segs"),geoChips:chips("geos"),noLines:isEv&&!e.lines.length,
revTxt:isEv?m1(e.rev)+(e.lines.length?" from "+e.lines.map(l=>l.name).join(", "):" (no revenue lines selected)"):"",rsTxt:isEv?f2(e.rs):"",bands:BANDTXT,
gm:raw.gm==null?"":raw.gm,bench:raw.bench==null?35:raw.bench,onGm:numIn("gm"),onBench:numIn("bench"),
msTxt:isEv?(e.mOn?f2(e.ms):"Not applied"):"",msNote:isEv?(e.mOn?e.gm+"% vs "+e.bench+"% benchmark. At benchmark scores 3.3; 1.5× benchmark or more scores 5.":(e.gm==null?"Add the gross margin to include it. Revenue only until then.":"Revenue under £1m, so margin is left out (too small to be meaningful).")):"",
anchorTxt:isEv?(e.mOn?"0.7 × "+f2(e.rs)+" + 0.3 × "+f2(e.ms)+" = "+f2(e.anchor):"Revenue only = "+f2(e.anchor)):"",
ovTxt:(e.ov>0?"+":(e.ov<0?"−":"±"))+Math.abs(e.ov).toFixed(1),ovDn:()=>updC(c.id,x=>({overlay:Math.max(-1.5,(+x.overlay||0)-0.5)})),ovUp:()=>updC(c.id,x=>({overlay:Math.min(1.5,(+x.overlay||0)+0.5)})),
finalTxt:isEv?f2(e.anchor)+(e.ov<0?" − ":" + ")+Math.abs(e.ov).toFixed(1)+" = "+f2(e.raw)+" → "+e.score.toFixed(1)+" (nearest 0.5)":"",
curDn:()=>updC(c.id,x=>({cur:r05((+x.cur||0)-0.5)})),curUp:()=>updC(c.id,x=>({cur:r05((+x.cur||0)+0.5)})),
why:raw.why||"",onWhy:ev=>{const v=ev.target.value;updC(c.id,()=>({why:v}))},whyLbl:isEv?"Reason for the management adjustment":"What the judgement is based on",whyPh:isEv?"e.g. Premier partner status not reflected in revenue":"e.g. Pilot projects only; no dedicated team",needWhy:(!isEv||e.ov!==0)&&!(raw.why||"").trim(),needWhyEd:!!S.capP.edit&&(!isEv||e.ov!==0)&&!(raw.why||"").trim(),
evW:(evPart/5*100).toFixed(1),jL:(evPart/5*100).toFixed(1),jW:(jPart/5*100).toFixed(1),negL:(Math.max(0,e.raw)/5*100).toFixed(1),negW:(negPart/5*100).toFixed(1),negBd:negPart>0?"#C2793A":"transparent",
split:isEv?(e.ov>0?Math.round(evPart/Math.max(e.raw,0.01)*100)+"% evidence · "+Math.round(e.ov/Math.max(e.raw,0.01)*100)+"% judgement":(e.ov<0?"Evidence, reduced by judgement":"100% evidence")):"100% judgement",
close:set({capP:null}),toGap:()=>self.setState(st=>({capP:null,screen:"gap",gapSel:c.id,tabs:Object.assign({},st.tabs||{},{gap:"gaps"})})),hasT:!!tg,notGap:screen!=="gap",ro:!S.capP.edit,rw:!!S.capP.edit,edit:()=>self.setState(st=>({capP:Object.assign({},st.capP,{edit:true})})),
nameVal:raw.name||"",onName:ev=>{const v=ev.target.value;updC(c.id,()=>({name:v}))},
desDn:()=>updC(c.id,x=>({des:r05((+x.des||0)-0.5)})),desUp:()=>updC(c.id,x=>({des:r05((+x.des||0)+0.5)})),gapTxt:gap(c)>0?"Gap "+gap(c).toFixed(1)+" pts":"No gap",
imp:c.imp,impLbl:c.imp>=5?"Critical":(c.imp>=4?"High":(c.imp>=3?"Medium":(c.imp>=2?"Low":"Minimal"))),impNote:c.impAuto?(c.impSrc?"Set by objective “"+c.impSrc.text+"” ("+c.impSrc.pr+" priority)":"No linked objective, so it defaults to 1. Link it to an objective in Group Profile."):"Set manually, overriding objective priority",
impDn:()=>updC(c.id,()=>({impAuto:false,imp:Math.max(1,c.imp-1)})),impUp:()=>updC(c.id,()=>({impAuto:false,imp:Math.min(5,c.imp+1)})),impManual:!c.impAuto,impReset:()=>updC(c.id,()=>({impAuto:true})),
remove:()=>{self.setState({capP:null});askDel("Remove capability “"+c.name+"”?","","",()=>setWS(w=>Object.assign({},w,{caps:w.caps.filter(x=>x.id!==c.id),objs:w.objs.map(o=>Object.assign({},o,{caps:(o.caps||[]).filter(x=>x!==c.id)})),targets:w.targets.map(t=>{const cc=Object.assign({},t.caps);delete cc[c.id];return Object.assign({},t,{caps:cc})})})))}};
if(tg){const ts=tCap(tg,c);const tl=isEv?e.lines.reduce((a,l)=>a+(+((tg[l.kind]||{})[l.id])||0),0):0;const sug=tl>0?r05(revScore(tl)):null;const af=after(tg,c);const cl=closedL([tg],c);
const setTS=v=>updT(tg.id,x=>{const o=Object.assign({},x.caps);if(v>0)o[c.id]=v;else delete o[c.id];return Object.assign({},x,{caps:o})});
Object.assign(cp,{tName:dn(tg),tScore:ts.toFixed(1),tDn:()=>setTS(r05(ts-0.5)),tUp:()=>setTS(r05(ts+0.5)),
tSug:sug!=null?"Revenue evidence: "+m1(tl)+" in "+e.lines.map(l=>l.name).join(", ")+" suggests "+sug.toFixed(1)+" (revenue only, as targets have no capability margin data)":(isEv?"No target revenue in the mapped lines, so this score is judgement-led.":"Judgement-led capability: no revenue evidence used."),
hasUse:sug!=null&&sug!==ts,useSug:()=>setTS(sug),sugTxt:sug!=null?sug.toFixed(1):"",
postTxt:"Higher of group "+c.cur.toFixed(1)+" and target "+ts.toFixed(1)+" − "+disc.toFixed(1)+" integration discount = "+af.toFixed(1),postNote:cl>0?"Closes "+cl.toFixed(1)+" of the "+gap(c).toFixed(1)+"-point gap. Scores are never added, so an overlap is counted once.":"No uplift. Scores are never added, so an overlap is counted once.",after:af.toFixed(1)})}}}

// ---------- tabs & simplified views ----------
const TABDEF={profile:[["overview","Overview"],["edit","Edit group"],["objectives","Objectives"]],gap:[["gaps","Gaps"],["heatmap","Heatmap"],["manage","Manage capabilities"]],universe:[["table","Table"],["matrix","Opportunity matrix"]],sim:[["overview","Overview"],["financials","Financials"],["mix","Revenue mix"],["scenarios","Scenarios"]],invest:[["summary","Summary"],["stress","Stress test"],["risks","Risks and diligence"]]};
const tabsSt=S.tabs||{};
const tabObj=(scr,label)=>{const cur=tabsSt[scr]||TABDEF[scr][0][0];const o={label,items:TABDEF[scr].map(x=>{const on=x[0]===cur;return {l:x[1],on,pick:()=>self.setState(st=>({tabs:Object.assign({},st.tabs||{},{[scr]:x[0]})})),fw:on?600:500,fg:on?"#0B1A2C":"#5B6778",bd:on?"#0F766E":"transparent"}})};TABDEF[scr].forEach(x=>o[x[0]]=x[0]===cur);return o};
const goTab=(scr,id)=>()=>self.setState(st=>({screen:scr,tabs:Object.assign({},st.tabs||{},{[scr]:id})}));
const ptab=tabObj("profile","Group profile views"),gtab=tabObj("gap","Gap analysis views"),utab=tabObj("universe","Target views"),stab=tabObj("sim","Simulator views"),itab=tabObj("invest","Assessment views");
const kpiView=[{l:"Revenue",v:m1(gRev),n:"Last full year"},{l:"EBITDA",v:m1(gE),n:pc(div(gE,gRev))+" margin"},{l:"Recurring revenue",v:gRec==null?"—":pc(gRec/100),n:recObj?"Target "+recObj.target+"%":"No target set"},{l:"Home market",v:homeGeo?homeGeo.name:"—",n:homeGeo&&gRev?pc0((+homeGeo.v||0)/gRev)+" of revenue":""},{l:"Acquisition budget",v:m1(gBud),n:"Total investment envelope",bg:"#F3FAF8",lc:"#0F766E",fc:"#0B5A54"}].map(k=>Object.assign({bg:"#FFFFFF",lc:"#5B6778",fc:"#17212F"},k));
const okL=Object.fromEntries?Object.fromEntries(OKINDS.map(k=>[k.v,k.l])):{};
const objView=ws.objs.map((o,i)=>{const kind=o.kind||"caps";let detail;if(kind==="caps"){const nm=(o.caps||[]).map(id=>(caps.find(c=>c.id===id)||{}).name).filter(Boolean);detail=nm.length?"Capability gap: "+nm.join(", "):"No capability linked yet"}else if(kind==="segMax"){const sg=ws.segs.find(x=>x.id===o.seg);detail=(sg?sg.name:"Segment")+" share at most "+(o.target==null?"—":o.target)+"%"}else detail=okL[kind]+" "+(o.target==null?"—":o.target)+"%";
return {n:i+1,text:o.text||"Untitled objective",detail,pr:o.pr,bg:o.pr==="High"?"#1E3A5F":(o.pr==="Medium"?"#E6EDF5":"#F1F3F6"),fg:o.pr==="High"?"#FFFFFF":(o.pr==="Medium"?"#1E3A5F":"#5B6778")}});
profPanels.forEach(pp=>{pp.total=m1(ws[pp.key].reduce((x,y)=>x+(+y.v||0),0));const key=pp.key;pp.pasteOpen=S.pasteKey===key;pp.pasteTxt=S.pasteKey===key?S.pasteTxt:"";pp.togglePaste=set({pasteKey:S.pasteKey===key?null:key,pasteTxt:""});pp.onPaste=e=>self.setState({pasteTxt:e.target.value});
pp.applyPaste=()=>{const rows=(S.pasteTxt||"").split(/\r?\n/).map(l=>l.split(/\t|,(?=[^,]*$)/)).filter(x=>x.length>=2&&x[0].trim());let n=0;const parsed=rows.map(x=>({name:x[0].trim(),v:parseNum(x[x.length-1]).v})).filter(x=>x.v!=null&&x.v>=0);
if(!parsed.length){self.setState({toast:"Nothing to paste: expected rows of name and £m value"});return}
setWS(w=>{const list=w[key].slice();parsed.forEach(pr=>{const i=list.findIndex(z=>z.name.toLowerCase()===pr.name.toLowerCase());if(i>=0)list[i]=Object.assign({},list[i],{v:pr.v});else list.push({id:uid(),name:pr.name,v:pr.v});n++});return Object.assign({},w,{[key]:list})});self.setState({pasteKey:null,pasteTxt:"",toast:"Pasted "+parsed.length+" row(s) into "+pp.title.toLowerCase()})}});
gapRows.forEach((r,i)=>{const c=caps[i];r.open=set({capP:{id:c.id,tid:null,edit:false},gapSel:c.id});r.edit=set({capP:{id:c.id,tid:null,edit:true}})});
const fLabel=(FIL.find(x=>x.id===S.filter)||{}).label;
const activeBits=[S.filter!=="all"?fLabel:null,S.statusF!=="all"?S.statusF:null,(S.search||"").trim()?"“"+S.search.trim()+"”":null].filter(Boolean);

// ---------- quick start ----------
let qs={open:false};
const openQS=()=>self.setState({qs:{step:0,name:"",rev:null,ebitda:null,rec:null,budget:null,home:"United Kingdom",tpl:"tech",caps:null,objs:null,err:""},wsOpen:false});
if(S.qs){const Q=S.qs;const upd=patch=>self.setState(st0=>({qs:Object.assign({},st0.qs,typeof patch==="function"?patch(st0.qs):patch)}));
const numQ=k=>e=>{const v=parseFloat(e.target.value);upd({[k]:isNaN(v)?null:v,err:""})};
const tplCaps=k=>TPLS[k].caps.map(x=>({k:uid(),name:x[0],bench:x[1],cur:null,des:null}));
const capsQ=Q.caps||tplCaps(Q.tpl);
const genObjs=cs=>{const prev=Q.objs||[];const out=cs.filter(c=>c.name.trim()&&c.cur!=null&&c.des!=null&&c.des>c.cur).sort((a1,b1)=>(b1.des-b1.cur)-(a1.des-a1.cur)).map(c=>{const old=prev.find(o=>o.capK===c.k);return old||{k:uid(),capK:c.k,kind:"caps",text:"Close the gap in "+c.name.trim(),pr:c.des-c.cur>=2?"High":"Medium",on:true}});
if(Q.rec!=null){const old=prev.find(o=>o.kind==="rec");out.push(old||{k:uid(),kind:"rec",target:Math.min(95,Math.round((Q.rec+15)/5)*5),text:"Increase recurring revenue to "+Math.min(95,Math.round((Q.rec+15)/5)*5)+"%",pr:"Medium",on:true})}
const oldM=prev.find(o=>o.kind==="margin");if(Q.rev&&Q.ebitda!=null){const tg=Math.round(Q.ebitda/Q.rev*100)+2;out.push(oldM||{k:uid(),kind:"margin",target:tg,text:"Improve EBITDA margin to "+tg+"%",pr:"Medium",on:false})}return out};
const s1err=!(Q.name||"").trim()?"Enter the group name":(Q.rev==null||Q.rev<=0?"Enter revenue above zero":(Q.ebitda==null?"Enter EBITDA":(Q.ebitda>Q.rev?"EBITDA can't exceed revenue":"")));
const next=()=>{if(Q.step===0){if(s1err){upd({err:s1err});return}upd({step:1,caps:capsQ,err:""});return}if(Q.step===1){if(!capsQ.some(c=>c.name.trim())){upd({err:"Add at least one capability"});return}upd({step:2,objs:genObjs(capsQ),err:""})}};
const finish=()=>{const cs=capsQ.filter(c=>c.name.trim()&&c.cur!=null);if(!cs.length){upd({step:1,err:"Score at least one capability for today"});return}const ids={};cs.forEach(c=>ids[c.k]=uid());const homeId=uid();const t0=TPLS[Q.tpl]||TPLS.blank;const today=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
const w={v:2,mode:"custom",group:{name:Q.name.trim(),rev:Q.rev,ebitda:Q.ebitda,rec:Q.rec,budget:Q.budget,home:(Q.home||"").trim()?homeId:null},
caps:cs.map(c=>{const cur=c.cur==null?0:c.cur;return {id:ids[c.k],name:c.name.trim(),cur,des:c.des==null?Math.min(5,cur+1):c.des,imp:3,impAuto:true,basis:"judgement",why:"Initial management view (Quick start)",bench:c.bench||35,segs:[],geos:[],gm:null,overlay:0}}),
segs:t0.segs.map(n=>({id:uid(),name:n,v:0})),geos:(Q.home||"").trim()?[{id:homeId,name:Q.home.trim(),v:Q.rev||0}]:[],secs:t0.secs.map(n=>({id:uid(),name:n,v:0})),
objs:(Q.objs||[]).filter(o=>o.on&&(o.text||"").trim()).map(o=>o.kind==="caps"?{id:uid(),text:o.text,pr:o.pr,kind:"caps",caps:ids[o.capK]?[ids[o.capK]]:[]}:{id:uid(),text:o.text,pr:o.pr,kind:o.kind,target:o.target}),
targets:[],scenarios:[],assump:{},rec:{},notes:{},hurdle:14,discount:0.5,pins:[],stress:Object.assign({},PRESETS.base),scen:"base",baseline:{locked:false,at:null,draft:today}};
self.setState({ws:w,undo:S.ws,qs:null,screen:"gap",tabs:{},sel:null,cmp:null,compare:false,capP:null,toast:"“"+w.group.name+"” set up. Next: add your first target."})};
const scoreBtns=(c,key)=>[0,1,2,3,4,5].map(n=>{const on=c[key]===n;return {l:String(n),bg:on?(key==="cur"?"#1E3A5F":"#0F766E"):"#FFFFFF",fg:on?"#FFFFFF":"#17212F",lbl:c.name+" "+(key==="cur"?"today":"target")+" "+n,pick:()=>upd(q0=>{const cs=(q0.caps||capsQ).map(x=>{if(x.k!==c.k)return x;const o=Object.assign({},x,{[key]:n});if(key==="cur"&&(x.des==null||x.des<n))o.des=Math.min(5,n+1);return o});return {caps:cs,err:""}})}});
qs={open:true,step:Q.step,s0:Q.step===0,s1:Q.step===1,s2:Q.step===2,err:Q.err||"",hasErr:!!Q.err,
steps:["Group basics","Capabilities","Objectives"].map((l,i)=>({n:i+1,l,bg:i===Q.step?"#0B1A2C":(i<Q.step?"#E3F3F0":"#FFFFFF"),fg:i===Q.step?"#FFFFFF":(i<Q.step?"#0B5A54":"#5B6778")})),
name:Q.name||"",onName:e=>upd({name:e.target.value,err:""}),rev:Q.rev==null?"":Q.rev,ebitda:Q.ebitda==null?"":Q.ebitda,rec:Q.rec==null?"":Q.rec,budget:Q.budget==null?"":Q.budget,onRev:numQ("rev"),onEb:numQ("ebitda"),onRec:numQ("rec"),onBud:numQ("budget"),home:Q.home||"",onHome:e=>upd({home:e.target.value}),
tpls:Object.keys(TPLS).map(k=>{const on=Q.tpl===k;return {l:TPLS[k].l,d:TPLS[k].d,n:TPLS[k].caps.length?TPLS[k].caps.length+" capabilities":"Start empty",bg:on?"#F3FAF8":"#FFFFFF",bd:on?"#0F766E":"#D5DBE3",pick:()=>upd({tpl:k,caps:tplCaps(k)})}}),
caps:capsQ.map(c=>({k:c.k,name:c.name,onName:e=>{const v=e.target.value;upd(q0=>({caps:(q0.caps||capsQ).map(x=>x.k===c.k?Object.assign({},x,{name:v}):x)}))},cur:scoreBtns(c,"cur"),des:scoreBtns(c,"des"),gap:c.cur!=null&&c.des!=null?(c.des>c.cur?"gap "+(c.des-c.cur):"no gap"):"",gc:c.des>c.cur?"#8A4B0F":"#5B6778",del:()=>upd(q0=>({caps:(q0.caps||capsQ).filter(x=>x.k!==c.k)}))})),
addCap:()=>upd(q0=>({caps:(q0.caps||capsQ).concat([{k:uid(),name:"",bench:35,cur:null,des:null}])})),
objs:(Q.objs||[]).map(o=>({text:o.text,on:o.on,mark:o.on?"✓":"",bg:o.on?"#0F766E":"#FFFFFF",pr:o.pr,toggle:()=>upd(q0=>({objs:q0.objs.map(x=>x.k===o.k?Object.assign({},x,{on:!x.on}):x)})),onText:e=>{const v=e.target.value;upd(q0=>({objs:q0.objs.map(x=>x.k===o.k?Object.assign({},x,{text:v}):x)}))},cycle:()=>upd(q0=>({objs:q0.objs.map(x=>x.k===o.k?Object.assign({},x,{pr:{High:"Medium",Medium:"Low",Low:"High"}[x.pr]}):x)})),op:o.on?1:0.55})),noObjs:!(Q.objs||[]).length,
summary:(()=>{const cs=capsQ.filter(c=>c.name.trim()&&c.cur!=null);const un=capsQ.filter(c=>c.name.trim()&&c.cur==null).length;const g=cs.filter(c=>c.des!=null&&c.des>c.cur).length;return cs.length+" capabilities · "+g+" gaps · "+(Q.objs||[]).filter(o=>o.on).length+" objectives"+(un?" · "+un+" unscored row(s) left out":"")+". You can refine everything later."})(),
next,back:()=>upd({step:Math.max(0,Q.step-1),err:""}),finish,notFirst:Q.step>0,notLast:Q.step<2,isLast:Q.step===2,cancel:set({qs:null}),
replaces:TT.length||caps.length?"Finishing replaces the current workspace ("+TT.length+" targets). You can undo straight after.":""}}

// ---------- quick add ----------
let qa={open:false};
if(S.quick&&S.draft){const dr=S.draft;const updD=fn=>self.setState(st0=>({draft:fn(st0.draft)}));
const qNum=(label,key,hint)=>{const fo=dr.fin[key];const v=fv(fo);return {label,hint,val:fo.v==null?"":String(fo.v),bad:v!=null&&v<0,on:e=>{const sv=e.target.value;const n=parseFloat(sv);updD(x=>{const g=Object.assign({},x.fin);g[key]={v:sv===""||isNaN(n)?null:n,s:"e"};return Object.assign({},x,{fin:g})})}}};
const gcs=caps.filter(c=>gap(c)>0).sort((p1,p2)=>p2.imp*gap(p2)-p1.imp*gap(p1));
const capQ=gcs.map(c=>{const v=tCap(dr,c);const cl=closedL([dr],c);return {name:c.name,gapTxt:"Group "+c.cur.toFixed(1)+" · desired "+c.des.toFixed(1),eff:cl>0?"closes "+cl.toFixed(1):"",opts:[0,1,2,3,4,5].map(n=>({l:n?String(n):"–",bg:v===n?"#0B1A2C":"#FFFFFF",fg:v===n?"#FFFFFF":"#17212F",lbl:c.name+" score "+n,pick:()=>updD(x=>{const o=Object.assign({},x.caps);if(n)o[c.id]=n;else delete o[c.id];return Object.assign({},x,{caps:o})})}))}});
const rv=fv(dr.fin.rev),eb=fv(dr.fin.ebitdaR),ev=fv(dr.fin.ev);const cl=closure([dr]);
const qErr=(rv!=null&&rv<=0)?"Revenue must be above zero":((ev!=null&&ev<0)?"Enterprise value can't be negative":((eb!=null&&rv!=null&&eb>rv)?"EBITDA can't exceed revenue":""));
const qsave=goSim=>()=>{if(!(dr.name||"").trim()){self.setState({qErr:"Enter a company name to save"});return}if(qErr){self.setState({qErr});return}const nt=Object.assign({},dr,{created:Date.now(),source:"Quick add"});setWS(w=>Object.assign({},w,{targets:w.targets.concat([nt])}));self.setState({quick:false,draft:null,qErr:"",sel:nt.id,screen:goSim?"sim":"universe",compare:false,toast:dn(nt)+" added · figures saved as estimates"})};
qa={open:true,name:dr.name||"",onName:e=>{const v=e.target.value;updD(x=>Object.assign({},x,{name:v}))},sub:dr.sub,subOpts:SUBS.map(x=>({v:x,l:x})),onSub:e=>{const v=e.target.value;updD(x=>Object.assign({},x,{sub:v}))},status:dr.status,statusOpts:STATUSES.map(x=>({v:x,l:x})),onStatus:e=>{const v=e.target.value;updD(x=>Object.assign({},x,{status:v}))},
nums:[qNum("Revenue","rev","Last full year"),qNum("EBITDA","ebitdaR","As reported"),qNum("Enterprise value","ev","Indicative price")],capQ,noGaps:!gcs.length,
preview:"Gap closed "+(cl==null?"—":pc0(cl))+" · EV/EBITDA "+xx(ev!=null&&eb>0?ev/eb:null)+" · EBITDA margin "+pc(div(eb,rv)),
err:S.qErr||qErr,hasErr:!!(S.qErr||qErr),save:qsave(false),saveSim:qsave(true),full:()=>self.setState({quick:false,qErr:"",wiz:{step:0,mode:"add",id:null,err:""}}),cancel:set({quick:false,draft:null,qErr:""})}}

// ---------- committee summary ----------
let ic={};
if(t&&S.ic){const ob=objCard([t],R);const est=estCount(t),miss=missFor(t);const evCaps=caps.filter(c=>c.ev.basis==="evidence").length;
ic={title:dn(t),co:t.codename?t.name:"",sub:(t.sub||"—")+" · "+(t.hq||"—")+" · "+t.status,date:new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}),group:gName,
choice:rc.choice,cbg:rc.bg,cfg:rc.fg,signal:rc.signal,why:rc.why,notes:rc.notes||"No conditions recorded.",thesis:iv.thesis,dir:iv.dir,gapClosed:R.close==null?"—":pc0(R.close),
objs:ob.map(o=>({text:o.text,st:o.st,bg:o.bg,fg:o.fg})),
fin:[["Pro forma revenue",m1(R.revPF)],["Post-synergy EBITDA",m1(R.ePost)+" · "+pc(R.mPost)+" margin"],["Recurring revenue",pc(R.rec0P)+" → "+pc(R.recPct)],["Enterprise value",m1(R.evK)],["Equity purchase price",R.equity==null?"Unknown (net debt)":m1(R.equity)],["Total investment",m1(R.inv)+(R.budUse!=null?" · "+pc0(R.budUse)+" of budget":"")],["Headline / synergy-adjusted multiple",xx(R.head)+" / "+xx(R.synAdj)],["Run-rate EBITDA yield",pc(R.yld)+" vs "+ws.hurdle+"% hurdle"]].map(x=>({l:x[0],v:x[1]})),
scen:scenRows,hasScen:invOK,risks:(t.risks||[]).slice(0,4).map(x=>({t:x})),noRisks:!(t.risks||[]).length,dd:iv.dd.slice(0,5),
quality:(est?est+" estimated figure(s). ":"All core figures confirmed. ")+(miss.length?"Unknown: "+miss.join(", ")+". ":"")+evCaps+" of "+caps.length+" capability scores evidence-based; the rest are management judgement.",
demo:!!t.demo,print:()=>{try{window.print()}catch(e){self.setState({toast:"Printing isn't available in this view. Open the prototype full-window, or use Share › Export."})}},close:set({ic:false})}}

// ---------- baseline, sources, about ----------
const todayTxt=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
const fmtD=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const srcOf=x=>(x.source||"Manual entry")+(x.created>1e12?" · added "+fmtD(x.created):"")+(x.updated?" · updated "+fmtD(x.updated):"");
const bl=ws.baseline||{locked:false};const baseLocked=!!bl.locked;
const lk={locked:baseLocked,txt:baseLocked?"Strategy baseline locked · agreed "+(bl.at||"—"):(bl.unlockedAt?"Baseline unlocked "+bl.unlockedAt+" · changes not yet re-agreed":"Strategy baseline not yet agreed"),btn:baseLocked?"Unlock":"Lock baseline",bg:baseLocked?"#F3FAF8":"#FFFBF6",bd:baseLocked?"#CFE8E2":"#F0D9BF",fg:baseLocked?"#0B5A54":"#7A4510",
toggle:baseLocked?()=>ask("Unlock the strategy baseline?","Capabilities, desired levels, importance and objectives become editable again. Lock it once changes are agreed, so scores aren't adjusted to suit a particular deal.","Unlock baseline",()=>{updWS({baseline:{locked:false,at:bl.at,unlockedAt:todayTxt}});self.setState({toast:"Strategy baseline unlocked"})}):()=>{updWS({baseline:{locked:true,at:todayTxt}});self.setState({toast:"Strategy baseline locked · agreed "+todayTxt,capP:S.capP?Object.assign({},S.capP,{edit:false}):null})}};
if(cp.name){cp.locked=baseLocked;cp.canEdit=!baseLocked;if(baseLocked){cp.edit=()=>{}}}
gapRows.forEach(r=>{r.editLbl=baseLocked?"View":"Edit";if(baseLocked)r.edit=r.open});
uRows.forEach((r,i)=>{r.srcShort=(shown[i].source||"Manual entry")});
if(t&&d.name){d.srcTxt="Source: "+srcOf(t)}
if(ic.title&&t){ic.quality="Source: "+srcOf(t)+". "+ic.quality}
const aboutX={open:!!S.about,close:set({about:false}),hurdle:ws.hurdle+"%",disc:disc.toFixed(1),bands:BANDTXT};

// ---------- setup progress ----------
const segAlloc=ws.segs.reduce((x,y)=>x+(+y.v||0),0),geoAlloc=ws.geos.reduce((x,y)=>x+(+y.v||0),0);
const SET=[{l:"Group financials",ok:gRev!=null&&gE!=null&&gBud!=null,go:goTab("profile","edit"),hint:"Enter revenue, EBITDA and budget"},
{l:"Revenue breakdown",ok:segAlloc>0&&geoAlloc>0&&!!G.home,go:goTab("profile","edit"),hint:"Add segments and markets, and choose a home market"},
{l:"Capabilities",ok:caps.length>0&&caps.some(c=>gap(c)>0),go:goTab("gap","manage"),hint:"Define capabilities with a desired level above today"},
{l:"Objectives",ok:ws.objs.length>0,go:goTab("profile","objectives"),hint:"Add at least one strategic objective"},
{l:"First target",ok:TT.length>0,go:()=>self.setState({screen:"universe",quick:true,draft:blankTarget()}),hint:"Quick-add your first acquisition target"}];
SET[1].opt=true;SET[3].opt=true;
const ready=gRev!=null&&gE!=null&&caps.some(c=>gap(c)>0);
const firstOpen=SET.find(x=>!x.ok&&!x.opt)||SET.find(x=>!x.ok);
const setup={show:!!firstOpen&&!S.hideSetup,ready,empty:gRev==null&&!caps.length,hide:set({hideSetup:true}),done:SET.filter(x=>x.ok).length,next:firstOpen?(firstOpen.opt?"Optional: ":"Next: ")+firstOpen.hint:"",steps:SET.map(x=>{const nx=x===firstOpen;return {l:x.l+(x.opt&&!x.ok?" (optional)":""),go:x.go,icon:x.ok?"✓":(nx?"→":"○"),bg:x.ok?"#E3F3F0":(nx?"#0B1A2C":"#FFFFFF"),fg:x.ok?"#0B5A54":(nx?"#FFFFFF":"#5B6778"),bd:x.ok?"#CFE8E2":(nx?"#0B1A2C":"#D5DBE3"),fw:nx?600:500}})};

const toast=S.toast;
return {
navItems,scrNum:si+1,scrTitle:SCR[si][1],selName:t?dn(t):"No target selected",selEvTxt:t?(tEV(t)==null?"EV unknown":m1(evOf(A(t.id)))+" EV"):"",hasSelT:!!t,
gName,gRevTxt:m1(gRev),gEbTxt:m1(gE),gBudTxt:m1(gBud),hasDemo,wsx,hasConfirm:!!S.confirm,cf,toast,hasToast:!!toast,clearToast:set({toast:"",undo:null}),hasUndo:!!S.undo,doUndo:()=>self.setState(st=>({ws:st.undo,undo:null,toast:"Restored",confirm:null})),
isProfile:screen==="profile",isGap:screen==="gap",isUniverse:screen==="universe",isSim:screen==="sim",isInvest:screen==="invest",
goGap:set({screen:"gap"}),goInvest:set({screen:"invest"}),goProfile:set({screen:"profile"}),goUniverse:set({screen:"universe"}),
gIn:{name:G.name||"",rev:gRev==null?"":gRev,ebitda:gE==null?"":gE,rec:gRec==null?"":gRec,budget:gBud==null?"":gBud},onGName:e=>updG({name:e.target.value}),onRev:numG("rev"),onEb:numG("ebitda"),onRec:numG("rec"),onBud:numG("budget"),
gMarginTxt:pc(div(gE,gRev)),recTargetTxt:recObj?"Target "+recObj.target+"%":"No recurring target set",homeOpts:[{v:"",l:"Select home market"}].concat(ws.geos.map(x=>({v:x.id,l:x.name}))),home:G.home||"",onHome:e=>updG({home:e.target.value||null}),homeShareTxt:homeGeo&&gRev?pc0((+homeGeo.v||0)/gRev)+" of revenue":"Choose from your geographies",
setupNeeded,gErr:gE!=null&&gRev!=null&&gE>gRev?"EBITDA is higher than revenue. Check the figures.":"",hasGErr:gE!=null&&gRev!=null&&gE>gRev,
capTiles,noCaps:!caps.length,objRows,addObj,noObjs:!ws.objs.length,profPanels,recPanel,
objCount:ws.objs.length,highCount:ws.objs.filter(o=>o.pr==="High").length,gapCount:caps.filter(c=>gap(c)>0).length,wGapTxt:totW.toFixed(1),addrCount,nT:TT.length,
gapRows,addCap,starterCaps,gs,hasGs:!!gapSelC,heatCols,heatRows,heatGrid,discTxt:disc.toFixed(1),discDn:()=>updWS({discount:Math.max(0,Math.round((disc-0.5)*2)/2)}),discUp:()=>updWS({discount:Math.min(2,Math.round((disc+0.5)*2)/2)}),noTargets:!TT.length,hasTargets:TT.length>0,
filters,uRows,uCount:uRows.length,dots,xTicks,yTicks,unplotted:unplotted.length?"Not plotted (valuation or capability data missing): "+unplotted.join(", "):"",hasUnplotted:unplotted.length>0,subLegend,d,hasD:!!t,
search:S.search,onSearch:e=>self.setState({search:e.target.value}),sortOpts:SORTS,sort:S.sort,onSort:e=>self.setState({sort:e.target.value}),statusFOpts:[{v:"all",l:"All statuses"}].concat(statusOpts),statusF:S.statusF,onStatusF:e=>self.setState({statusF:e.target.value}),
addTarget:()=>self.setState({quick:true,draft:blankTarget(),qErr:""}),addFull:()=>openWizard(null,0),openImport:set({csv:{step:0,text:"",map:{}}}),loadDemo:resetDemo,
isTable:S.uView==="table",isMatrix:S.uView==="matrix",setTable:set({uView:"table"}),setMatrix:set({uView:"matrix"}),
tvBg:S.uView==="table"?"#0B1A2C":"#FFFFFF",tvFg:S.uView==="table"?"#FFFFFF":"#17212F",mvBg:S.uView==="matrix"?"#0B1A2C":"#FFFFFF",mvFg:S.uView==="matrix"?"#FFFFFF":"#17212F",noMatch:TT.length>0&&!uRows.length,clearFilters:set({filter:"all",statusF:"all",search:""}),
quickT,optAll,optCmp,sel:t?t.id:"",cmp:tc?tc.id:"",onSel:e=>self.setState({sel:e.target.value,activeScen:null}),onCmp:e=>self.setState({cmp:e.target.value}),
compare:S.compare&&!!t&&!!tc,single:!S.compare||!t||!tc,canCompare:!!tc,toggleCmp:()=>self.setState(st0=>({compare:!st0.compare})),
cmpLabel:S.compare?"Exit comparison":"Compare side by side",cmpBg:S.compare?"#0B1A2C":"#FFFFFF",cmpFg:S.compare?"#FFFFFF":"#17212F",cmpBd:S.compare?"#0B1A2C":"#D5DBE3",
simReady:!!t,s,kBefore,kAfter,ladder,mixes,f,valK,b,sliders,resetA,cmpCols,both,
scenName,onScenName:e=>self.setState({scenName:e.target.value}),saveScen,scenList,noScen:!scenList.length,hasScenCmp:scenList.length>0,scenHead,scenTable,
invOK,invNo:!!t&&!invOK,iv,va,st,scenBtns,stressSl,scenRows,scenLabel:ws.scen==="custom"?"Custom case":(ws.scen==="down"?"Downside case":(ws.scen==="up"?"Upside case":"Base case")),
hurdle:ws.hurdle,onHurdle:e=>{const v=parseFloat(e.target.value);updWS({hurdle:isNaN(v)||v<=0?1:Math.min(60,v)})},recBtns,rc,
wz,cv,cp,hasCp:!!cp.name,setup,qa,ic,hasIc:!!ic.title,openIc:set({ic:true}),qs,openQS,lk,baseLocked,aboutX,openAbout:set({about:true,wsOpen:false}),
ptab,gtab,utab,stab,itab,kpiView,objView,goObjTab:goTab("profile","objectives"),goManage:goTab("gap","manage"),
moreOpen:!!S.moreOpen,moreArrow:S.moreOpen?"▴":"▾",toggleMore:set({moreOpen:!S.moreOpen}),hasActiveF:activeBits.length>0,activeF:"Showing: "+activeBits.join(" · "),
assumOpen:!!S.assumOpen&&!!t,openAssum:set({assumOpen:true}),closeAssum:set({assumOpen:false}),assumMod:!!(t&&ws.assump[t.id]&&Object.keys(ws.assump[t.id]).length)
};
}
}

