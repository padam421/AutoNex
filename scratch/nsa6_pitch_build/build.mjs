import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const build = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(build, "..", "..");
const output = path.join(root, "outputs", "NSA6_AutoNex");
const runtime = "C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies";
const skill = "C:/Users/Padam Kishore/.codex/plugins/cache/openai-primary-runtime/presentations/26.1105.12137/skills/presentations";
const { Presentation, PresentationFile } = await import(pathToFileURL(path.join(runtime, "node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs")));
const { finalizePresentation } = await import(pathToFileURL(path.join(skill, "container_tools/artifact_tool_utils.mjs")));
process.env.RUNTIME_NODE_MODULES = path.join(runtime, "node/node_modules");
process.env.RUNTIME_BIN_DIR = path.join(runtime, "bin/override");

const W = 1280;
const H = 720;
const deck = Presentation.create({slideSize:{width:W,height:H}});
const C = {
  dark:"#0B2130", navy:"#112B3A", paper:"#F7F8F4", white:"#FFFFFF",
  ink:"#102A38", body:"#345363", grey:"#52717E", pale:"#B4CDD4",
  green:"#11645C", mint:"#8CE7CB", line:"#CDDAD8", darkLine:"#355364",
  soft:"#E9F1ED", sand:"#F3CA80",
};
const FONT = "Segoe UI";
const cleanLine = {fill:"none",width:0};
const guidelines = "https://www.startupindia.gov.in/content/dam/invest-india/nsa-2026/banner/NSA-6.0-Guidelines-Student.pdf";
const video = "https://www.youtube.com/watch?v=ehh716O_QM8";

function text(slide, name, value, x, y, w, h, o={}) {
  const shape=slide.shapes.add({name,geometry:"textbox",position:{left:x,top:y,width:w,height:h},fill:"none",line:cleanLine});
  shape.text=value;
  shape.text.style={typeface:FONT,fontSize:o.size??24,bold:o.bold??false,color:o.color??C.ink,
    alignment:o.align??"left",verticalAlignment:"middle",autoFit:"none",wrap:o.wrap??"none",insets:0};
  return shape;
}
function block(slide, name, x, y, w, h, fill) {
  return slide.shapes.add({name,geometry:"rect",position:{left:x,top:y,width:w,height:h},fill,line:cleanLine});
}
function line(slide, name, x, y, w, color) { return block(slide,name,x,y,w,1,color); }
function notes(slide, value) { slide.speakerNotes.text=value; }
async function img(slide, file, alt, x,y,w,h) {
  const blob=await fs.readFile(path.join(build,file));
  return slide.images.add({blob,contentType:"image/jpeg",alt,fit:"cover",position:{left:x,top:y,width:w,height:h}});
}
function frame(number, section, title, subtitle, dark=false) {
  const s=deck.slides.add();
  s.background.fill=dark?C.dark:C.paper;
  const heading=dark?C.white:C.ink;
  const supporting=dark?C.pale:C.body;
  const accent=dark?C.mint:C.green;
  const stroke=dark?C.darkLine:C.line;
  text(s,"Section",section.toUpperCase(),64,42,1100,25,{size:15,bold:true,color:accent});
  text(s,"Slide title",title,64,83,1152,67,{size:49,bold:true,color:heading});
  text(s,"Slide introduction",subtitle,64,160,1152,46,{size:23,color:supporting,wrap:"square"});
  line(s,"Footer rule",64,650,1152,stroke);
  text(s,"Footer","AUTONEX    /    NATIONAL STARTUP AWARDS 6.0",64,665,850,24,{size:13,bold:true,color:supporting});
  text(s,"Slide number",String(number).padStart(2,"0"),1156,665,60,24,{size:14,bold:true,color:accent,align:"right"});
  return s;
}

{
  const s=deck.slides.add();
  s.background.fill=C.dark;
  await img(s,"hero.jpg","Illustrative rail corridor image from the AutoNex project assets",610,0,670,720);
  block(s,"Cover accent",64,94,52,4,C.mint);
  text(s,"Award track","NATIONAL STARTUP AWARDS 6.0",64,115,510,26,{size:17,bold:true,color:C.mint});
  text(s,"Project name","AutoNex",60,187,530,127,{size:108,bold:true,color:C.white});
  text(s,"Product description","Railway operations\ndecision support",64,329,520,118,{size:45,bold:true,color:C.white});
  text(s,"Stream","Student Innovator / Aspiring Entrepreneur\nGati Shakti & Connectivity",65,479,510,63,{size:22,color:C.pale});
  line(s,"Cover footer rule",64,609,487,C.darkLine);
  text(s,"University","Sir Padampat Singhania University",64,623,520,34,{size:20,color:C.white});
  block(s,"Image caption background",610,675,670,45,C.dark);
  text(s,"Image caption","ILLUSTRATIVE RAIL CORRIDOR",632,684,610,24,{size:13,bold:true,color:C.pale});
  notes(s,"AutoNex is an independent student prototype for railway decision support. The cover image is illustrative and comes from frontend/src/assets/images/train_hero.jpg. Award category and stream terminology follow the official student guidelines and live form.\n" + guidelines);
}
{
  const s=frame(2,"The problem","Delay and maintenance triage",
    "On a shared rail corridor, one late service can affect the trains behind it.");
  const rows=[
    ["01","Spot the disruption","A late arrival can affect platform availability and following services."],
    ["02","Assess the effect","Controllers need corridor context to judge which trains may be affected."],
    ["03","Prioritise a response","Maintenance staff need clear alerts and recent readings to decide what to inspect."],
  ];
  for(const [i,[num,heading,body]] of rows.entries()){
    const y=231+i*121;
    line(s,"Problem row rule "+num,64,y,750,C.line);
    text(s,"Problem number "+num,num,65,y+20,54,46,{size:24,bold:true,color:C.green});
    text(s,"Problem heading "+num,heading,126,y+13,660,38,{size:29,bold:true});
    text(s,"Problem description "+num,body,126,y+54,672,48,{size:21,color:C.body,wrap:"square"});
  }
  block(s,"User context background",857,230,359,355,C.soft);
  text(s,"Intended users label","INTENDED USERS",885,252,304,26,{size:15,bold:true,color:C.green});
  text(s,"Operations users","Control-room teams",885,299,304,43,{size:27,bold:true});
  text(s,"Maintenance users","Maintenance teams",885,353,304,43,{size:27,bold:true});
  line(s,"Beneficiary separator",885,415,299,C.line);
  text(s,"Potential beneficiary","Passengers and freight customers could benefit from more dependable services.",885,437,292,111,{size:22,color:C.body,wrap:"square"});
  notes(s,"The challenge is the AutoNex design problem and is framed as a prototype use case. It does not claim a measured operational deficit. The operations prototype uses simulated train movement and timetable reference data. Project evidence: docs/PROJECT_REVIEW.md, sections 2 and 4.");
}
{
  const s=frame(3,"The innovation","The AutoNex prototype workflow",
    "The two prototypes explore how an operator could review a disruption and decide what to check next.",true);
  function lane(y,label,a,b,c,kind){
    line(s,"Top rule "+kind,64,y,1152,C.darkLine);
    text(s,"Lane "+kind,label,64,y+11,1140,28,{size:16,bold:true,color:C.mint});
    for(const [i,[h,d]] of [a,b,c].entries()){
      const x=[64,459,857][i];
      text(s,kind+" step "+i,h,x,y+46,335,40,{size:27,bold:true,color:C.white});
      text(s,kind+" detail "+i,d,x,y+89,330,56,{size:21,color:C.pale,wrap:"square"});
      if(i<2) text(s,kind+" connector "+i,"→",x+348,y+50,35,36,{size:26,color:C.mint});
    }
  }
  lane(231,"A   /   RAILWAY OPERATIONS SIMULATION",["Timetable and scenario","Load a corridor and simulate a train delay."],["Map, delay and ETA","Show affected services and estimated arrivals."],["Review options","Compare rescheduling suggestions in the demo."],"Simulation");
  lane(393,"B   /   ESP32 BENCH PROTOTYPE",["Distance and motion","Read proximity and movement at the bench."],["Local alert and readings","Show the alert and the latest available data."],["Inspect the event","Check what changed and whether the reading is current."],"Bench");
  text(s,"Integration boundary","The prototypes run separately today. Linking them through a common data interface is planned.",64,567,1152,50,{size:22,bold:true,color:C.sand,wrap:"square"});
  notes(s,"This native workflow diagram describes two existing prototype paths and the proposed integration. The software suggests options in simulation. The ESP32 bench implementation reports sensor age and handles stale or missing readings. Sources: docs/PROJECT_REVIEW.md and hardware/kavach_live_dashboard/README.md.");
}
{
  const s=frame(4,"Software demonstration","The railway operations dashboard",
    "AutoNex displays train positions, delay severity and corridor search in a browser.");
  await img(s,"map-crop.jpg","Cropped screenshot of the actual AutoNex route map with simulated train positions",64,234,558,252);
  await img(s,"delay-crop.jpg","Cropped screenshot of the actual AutoNex delay analytics and corridor search",658,234,558,252);
  text(s,"Map caption","Corridor map",64,500,558,37,{size:27,bold:true});
  text(s,"Delay caption","Delay analytics",658,500,558,37,{size:27,bold:true});
  text(s,"Map explanation","View train positions within a simulated corridor.",64,541,558,38,{size:21,color:C.body});
  text(s,"Delay explanation","Compare delay severity and search between stations.",658,541,558,38,{size:21,color:C.body});
  text(s,"Simulation disclosure","Actual AutoNex interface with simulated operating data. Displayed figures are demonstration values.",64,596,1152,30,{size:17,bold:true,color:C.green});
  notes(s,"Screenshots captured from the actual AutoNex project dashboard running locally. The map uses Esri satellite imagery as rendered in the application. Interface readings and selected train movements are demonstration data and should not be used as verified operating statistics. Source: frontend/src/pages/dashboard.html, frontend/src/js/pages/dashboard.js and docs/PROJECT_REVIEW.md.");
}
{
  const s=frame(5,"Hardware evidence","The ESP32 bench prototype",
    "Separate bench work explores distance and motion sensing for a tabletop demonstration.");
  await img(s,"esp.jpg","Close-up from the AutoNex project files of the ESP32 development board under inspection",64,237,260,240);
  await img(s,"sensor.jpg","Close-up from the AutoNex project files of a sensor module under inspection",340,237,260,240);
  text(s,"Board caption","ESP32 development board",64,492,260,35,{size:18,bold:true});
  text(s,"Module caption","Bench sensor module",340,492,260,35,{size:18,bold:true});
  text(s,"Photo provenance","Project bench documentation",64,544,536,29,{size:16,color:C.grey});
  const status=[
    ["Firmware","Reads distance and motion and exposes the latest values to a local dashboard."],
    ["Software checks","Firmware compiled. Simulated browser checks covered stale and missing readings."],
    ["Physical validation","Repeatable tests of the combined bench setup are the next milestone."],
  ];
  for(const [i,[h,d]] of status.entries()){
    const y=226+127*i;
    line(s,"Evidence rule "+i,651,y,565,C.line);
    text(s,"Evidence label "+i,h,651,y+12,565,41,{size:27,bold:true});
    text(s,"Evidence detail "+i,d,651,y+56,557,60,{size:22,color:C.body,wrap:"square"});
  }
  notes(s,"Project photos: scratch/hc_new_esp_pins.png and scratch/remaining_sensor_inspect.png. The latter illustrates component work, not a measured sensing result. Compilation on 6 November 2026 and browser test scope are documented in hardware/kavach_live_dashboard/README.md. Bench sensing details are in hardware/kavach_mpu6500_hcsr04_test/README.md.");
}
{
  const s=frame(6,"Market and business model","A route to adoption",
    "Proposed model. The first step is to test whether the workflow helps users make better decisions.");
  const cols=[
    ["01","First users","Railway engineering institutes and training labs.","Run a supervised tabletop exercise and collect feedback on the dashboard."],
    ["02","Route to rail operators","Railway technology partners and systems integrators.","Use the exercise results to scope a review on one authorised corridor dataset."],
    ["03","Revenue hypothesis","Institutional software licence and optional setup.","Test willingness to pay before setting prices or expanding to additional corridors."],
  ];
  for(const [i,[n,h,lead,detail]] of cols.entries()){
    const x=64+392*i;
    block(s,"Adoption top rule "+n,x,244,352,3,C.green);
    text(s,"Adoption number "+n,n,x,267,352,48,{size:30,bold:true,color:C.green});
    text(s,"Adoption heading "+n,h,x,331,352,49,{size:27,bold:true});
    text(s,"Adoption lead "+n,lead,x,397,340,78,{size:23,bold:true,wrap:"square"});
    text(s,"Adoption detail "+n,detail,x,497,340,105,{size:22,color:C.body,wrap:"square"});
  }
  notes(s,"The buyer segments, route to adoption and revenue model are hypotheses. The linked Startup India video asks applicants to explain who will use the solution, how they will reach users and how it could earn revenue. No commercial traction is claimed.\n"+video);
}
{
  const s=frame(7,"Validation and impact","What the team will measure",
    "The next phase will test whether AutoNex improves visibility and reduces time spent reviewing disruptions.",true);
  const gates=[
    ["01","Repeatable bench tests","Record alert response time, missed alerts and false alerts across controlled trials."],
    ["02","Arrival estimate benchmark","Compare mean absolute ETA error in minutes against a timetable-only baseline."],
    ["03","Supervised corridor exercise","Measure time to identify an affected service and agree on a response in a scenario."],
  ];
  for(const [i,[n,h,d]] of gates.entries()){
    const y=230+105*i;
    line(s,"Validation gate rule "+n,64,y,1152,C.darkLine);
    text(s,"Validation gate "+n,n,64,y+20,60,48,{size:24,bold:true,color:C.mint});
    text(s,"Validation activity "+n,h,125,y+11,428,68,{size:26,bold:true,color:C.white,wrap:"square"});
    text(s,"Validation measure "+n,d,565,y+10,645,75,{size:22,color:C.pale,wrap:"square"});
  }
  block(s,"Expected impact background",64,564,1152,58,C.navy);
  text(s,"Expected impact","Potential value  /  Earlier triage and more reliable arrival information for passengers and freight customers.",
    82,574,1115,36,{size:20,bold:true,color:C.mint,wrap:"square"});
  notes(s,"All measures are planned. Record the number and conditions of each bench trial, define false and missed alerts, and compare ETA error with the same timetable baseline and scenarios. A supervised exercise with authorised data precedes any scale-up. The official student guidelines emphasise scalability and potential economic impact.\n"+guidelines);
}
{
  const s=frame(8,"Team and next step","Team AutoNex",
    "Sir Padampat Singhania University");
  const people=["Padam Kishore","Jay Joshi","Ahmed","Siddharth Soni"];
  for(const [i,p] of people.entries()){
    const x=64+(i%2)*294, y=254+Math.floor(i/2)*103;
    line(s,"Member divider "+i,x,y,270,C.line);
    text(s,"Team member "+i,p,x,y+13,269,53,{size:28,bold:true});
  }
  text(s,"Team work","Student team with work in software simulation and embedded sensing.",64,474,558,76,{size:23,color:C.body,wrap:"square"});
  block(s,"National alignment background",685,235,531,356,C.soft);
  text(s,"National alignment label","VIKSIT BHARAT @2047",717,260,460,34,{size:17,bold:true,color:C.green});
  text(s,"National alignment theme","Gati Shakti & Connectivity",717,310,463,49,{size:31,bold:true});
  text(s,"National alignment detail","AutoNex explores decision support for more reliable passenger and freight rail connectivity.",717,373,452,82,{size:23,color:C.body,wrap:"square"});
  line(s,"Next step divider",717,473,467,C.line);
  text(s,"Team next step","Next step  /  A supervised evaluation with railway domain mentors.",717,489,453,66,{size:22,bold:true,color:C.green,wrap:"square"});
  notes(s,"Team names and university supplied by the applicant. Individual roles were not supplied. The project fits the Gati Shakti and Connectivity stream in the official student award guidelines.\n"+guidelines);
}

await fs.mkdir(path.join(build,"render"),{recursive:true});
for(const [i,slide] of deck.slides.items.entries()){
  const png=await deck.export({slide,format:"png",scale:1.2});
  await fs.writeFile(path.join(build,"render","slide-"+String(i+1).padStart(2,"0")+".png"),new Uint8Array(await png.arrayBuffer()));
}
const candidate=path.join(build,"AutoNex_NSA6_draft.pptx");
await (await PresentationFile.exportPptx(deck)).save(candidate);
const finalPath=path.join(output,"AutoNex_NSA6_Student_Pitch.pptx");
const result=await finalizePresentation({
  workspaceDir:root,candidatePath:candidate,finalPath,
  pythonExecutable:path.join(runtime,"python/python.exe"),
  integrityValidatorPath:path.join(skill,"container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath:path.join(skill,"container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs:["--expected-slide-size-emu","12192000,6858000","--validate-heading-fit"],
  explicitTotalSlideCount:8,
  fontPolicy:{basis:"design",families:[FONT]},
  verifyArtifactToolImport:true,
  receiptPath:path.join(build,"pptx.validation.json"),
});
console.log(JSON.stringify(result,null,2));
