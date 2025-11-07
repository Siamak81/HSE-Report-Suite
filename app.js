/* HSE Dust Suite v10.2 — default templates per agent + improved UI */
const OELs = { dust_total: 10, oil_mist: 1.0 };
const CONSTS = { speed_ms: 0.05, rh: 34, samplingType: 'فردی', purpose: 'تعیین مواجهه شغلی', method: 'NIOSH 0500',
  device_name: 'پمپ استاندارد', device_model: '224-44XR', sampler_type: 'فیلتر غشایی PVC',
  analysis_device: 'ترازوی A&D GR-202', analysis_org: '' };
const HEADS_BY_AGENT = {
  dust_total: ["نام کارگاه","محل اندازه گیری","واحد سازمانی","بخش","گروه شغلی","موقعیت اندازه گیری","تهویه","منبع تولید الاینده","تاریخ نمونه برداری","زمان شروع","زمان پایان","ساعت شیفت کاری","مدت مواجهه فرد","کد نمونه","وزن اولیه فیلتر","وزن ثانویه فیلتر","دبی","تاریخ آنالیز"],
  oil_mist:   ["نام کارگاه","محل اندازه گیری","واحد سازمانی","بخش","گروه شغلی","موقعیت اندازه گیری","تهویه","منبع تولید الاینده","تاریخ نمونه برداری","زمان شروع","زمان پایان","ساعت شیفت کاری","مدت مواجهه فرد","کد نمونه","مقدار آنالیت (mg)","جرم مولی (g/mol)","دبی","تاریخ آنالیز"]
};

// Theme
const themeSwitch=document.getElementById('themeSwitch'); const rootEl=document.documentElement;
(function(){const s=localStorage.getItem('hse_theme')||'light'; rootEl.setAttribute('data-theme',s); if(themeSwitch) themeSwitch.checked=(s==='dark');})();
if(themeSwitch) themeSwitch.addEventListener('change',()=>{const v=themeSwitch.checked?'dark':'light'; rootEl.setAttribute('data-theme',v); localStorage.setItem('hse_theme',v);});

// State
const state={currentProject:null,projects:{},computed:[]};
const STORAGE_KEY='hse_suite_projects_v10_1'; // reuse same key so users keep data from 10.1
function loadAll(){ try{ const s=localStorage.getItem(STORAGE_KEY); if(s) state.projects=JSON.parse(s); else migrateOld(); }catch{ migrateOld(); } }
function saveAll(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state.projects)); }

// Migration
function migrateOld(){
  try{
    const old=localStorage.getItem('hse_suite_projects_v10');
    if(!old) return;
    const projects=JSON.parse(old);
    const migrated={};
    Object.keys(projects).forEach(name=>{
      const p=projects[name]||{};
      const agent=p.agent||'dust_total';
      const rows=p.rows||[];
      migrated[name]={
        domain:p.domain||'chemical',
        createdAt:p.createdAt||new Date().toISOString().slice(0,10),
        completed:!!p.completed,
        datasets:{
          dust_total:{ rows: agent==='dust_total'? rows : [] },
          oil_mist:{ rows: agent==='oil_mist'? rows : [] }
        }
      };
    });
    state.projects=migrated; saveAll();
  }catch{}
}
function ensureDatasetsFor(p){
  if(!p.datasets) p.datasets={ dust_total:{rows:[]}, oil_mist:{rows:[]}};
  if(!p.datasets.dust_total) p.datasets.dust_total={rows:[]};
  if(!p.datasets.oil_mist) p.datasets.oil_mist={rows:[]};
  return p.datasets;
}

function fa2enDigits(str){ if(str==null) return ''; return String(str).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/،/g,',').replace(/\u066B/g,'.').replace(/\u066C/g,','); }
function toNumberStrict(x){ if(x==null) return null; let s=fa2enDigits(x).trim(); if(!s) return null; s=s.replace(/\s/g,'').replace(/,/g,'').replace(/−/g,'-').replace(/˗/g,'-'); const n=Number(s); return Number.isFinite(n)?n:null; }
function parseTimeToMinutes(s){ s=fa2enDigits(s); const m=String(s||'').match(/(\d{1,2})[:：](\d{2})/); if(!m) return null; const hh=toNumberStrict(m[1]); const mm=toNumberStrict(m[2]); if(hh==null||mm==null) return null; return hh*60+mm; }
function num(x,d){ return (x!=null && isFinite(x))?x.toFixed(d):'-'; }
function numRaw(x,d=0){ return (x!=null && isFinite(x))?x.toFixed(d):''; }
function hrs(x){ return (x!=null && isFinite(x))?x.toFixed(2)+' h':'-'; }

// Layout
const root=document.getElementById('root');
root.innerHTML=`
<section id="viewDashboard" class="view card"><h2>داشبورد</h2>
  <div class="row">
    <input id="newProjName" type="text" placeholder="نام پروژه (مثلاً مگاموتور)" style="flex:1">
    <button id="btnNewProject" class="pill">+ ایجاد پروژه</button>
  </div>
  <div class="mt8 hint">پروژه‌های فعال</div>
  <div id="projectsGrid" class="grid"></div>
</section>

<section id="viewData" class="view card" style="display:none"><h2>داده‌ها</h2>
  <div id="dataChooser">
    <h3>انتخاب پروژه</h3><div id="projectList" class="grid"></div>
    <div class="mt8 hint">پروژه‌های تمام‌شده در «آرشیو» هستند.</div>
  </div>
  <div id="dataEditor" style="display:none">
    <div class="row">
      <div><label>حوزه</label><select id="selDomain"><option value="chemical">عوامل شیمیایی</option></select></div>
      <div><label>عامل</label><select id="selAgent"><option value="dust_total">گرد و غبار کل</option><option value="oil_mist">آب صابون (Oil Mist)</option></select></div>
      <div class="spacer"></div><div class="hint">پروژه: <b id="lblActiveProject"></b></div>
    </div>
    <div class="toolbar mt8">
      <button id="btnAddRow">+ ردیف</button>
      <button id="btnSheetImport">باز کردن اکسل…</button>
      <button id="btnSheetExport">ذخیره به اکسل</button>
      <button id="btnMarkDone" class="ghost">انتقال به آرشیو</button>
    </div>
    <div class="tableWrap mt8"><table id="dataTable"><thead><tr id="theadRow"></tr></thead><tbody id="tbodyRows"></tbody></table></div>
    <div class="row mt8">
      <button id="btnSave" class="pill">ذخیره</button>
      <button id="btnGoResults" class="pill">ذخیره و رفتن به نتایج</button>
    </div>
  </div>
</section>

<section id="viewResults" class="view card" style="display:none"><h2>نتایج و گزارش</h2>
  <div class="toolbar">
    <button id="btnRecompute">محاسبه مجدد</button>
    <button id="btnDocxSingle" class="pill">گزارش تکی (DOCX)</button>
    <button id="btnDocxAll" class="ghost pill">گزارش تجمیعی (DOCX)</button>
  </div>
  <div class="row mt8"><button id="btnDebug" class="ghost">پیش‌نمایش JSON</button></div>
  <div class="tableWrap mt8"><table id="calcTable"><thead><tr id="calcHead"></tr></thead><tbody></tbody></table></div>
</section>

<section id="viewArchive" class="view card" style="display:none"><h2>آرشیو</h2><div id="archiveList" class="grid"></div></section>
`;

const views={dashboard:document.getElementById('viewDashboard'),data:document.getElementById('viewData'),results:document.getElementById('viewResults'),archive:document.getElementById('viewArchive')};
const projectsGrid=document.getElementById('projectsGrid'), projectList=document.getElementById('projectList'), archiveList=document.getElementById('archiveList');
const lblActiveProject=document.getElementById('lblActiveProject'), dataChooser=document.getElementById('dataChooser'), dataEditor=document.getElementById('dataEditor');
const theadRow=document.getElementById('theadRow'), tbodyRows=document.getElementById('tbodyRows'), calcHead=document.getElementById('calcHead');

function navTo(hash){location.hash=hash;}
function showView(name){Object.values(views).forEach(v=>v.style.display='none'); views[name].style.display='block';
  if(name==='dashboard') refreshDashboard();
  if(name==='data') renderProjectChooser();
  if(name==='results'){ saveFromGrid(); recomputeAndRender(); }
  if(name==='archive') refreshArchive();
}
window.addEventListener('hashchange',()=>{const route=location.hash||'#/dashboard';
  if(route.startsWith('#/dashboard')) showView('dashboard'); else if(route.startsWith('#/data')) showView('data');
  else if(route.startsWith('#/results')) showView('results'); else if(route.startsWith('#/archive')) showView('archive'); else showView('dashboard');});

// Dashboard
document.getElementById('btnNewProject').onclick=()=>{
  const name=document.getElementById('newProjName').value.trim();
  if(!name) return alert('نام پروژه را وارد کنید.'); if(state.projects[name]) return alert('این نام استفاده شده است.');
  state.projects[name]={ domain:'chemical', createdAt:new Date().toISOString().slice(0,10), completed:false, datasets:{ dust_total:{rows:[]}, oil_mist:{rows:[]} } };
  saveAll(); refreshDashboard();
};
function refreshDashboard(){
  projectsGrid.innerHTML=''; const names=Object.keys(state.projects).filter(n=>!state.projects[n].completed);
  if(!names.length){projectsGrid.innerHTML='<div class="tile">پروژه‌ای نیست.</div>'; return;}
  names.forEach(name=>{
    const p=state.projects[name]; const ds=ensureDatasetsFor(p);
    const counts=`گرد و غبار: ${ds.dust_total.rows.length} — آب صابون: ${ds.oil_mist.rows.length}`;
    const el=document.createElement('div'); el.className='tile';
    el.innerHTML=`<h3>${name}</h3><div class="hint">${counts}</div><div class="row mt8"><button data-open="${name}" class="pill">باز کردن</button></div>`;
    el.querySelector('button').onclick=()=>{ openProject(name); navTo('#/data'); };
    projectsGrid.appendChild(el);
  });
}

// Data chooser/editor
function renderProjectChooser(){
  dataChooser.style.display='block'; dataEditor.style.display='none'; projectList.innerHTML='';
  const names=Object.keys(state.projects).filter(n=>!state.projects[n].completed);
  if(!names.length){ projectList.innerHTML='<div class="tile">پروژه‌ای نیست.</div>'; return; }
  names.forEach(name=>{
    const p=state.projects[name]; const ds=ensureDatasetsFor(p);
    const counts=`گرد و غبار: ${ds.dust_total.rows.length} — آب صابون: ${ds.oil_mist.rows.length}`;
    const card=document.createElement('div'); card.className='tile';
    card.innerHTML=`<h3>${name}</h3><div class="hint">${counts}</div><div class="row mt8"><button data-open="${name}" class="pill">ورود</button></div>`;
    card.querySelector('button').onclick=()=>{ openProject(name); openEditorForCurrent(); };
    projectList.appendChild(card);
  });
}
function openProject(name){ state.currentProject=name; saveAll(); }
function openEditorForCurrent(){
  const p=state.projects[state.currentProject]; if(!p) return;
  dataChooser.style.display='none'; dataEditor.style.display='block';
  document.getElementById('selDomain').value=p.domain||'chemical';
  document.getElementById('selAgent').value='dust_total'; // default selection per session
  lblActiveProject.textContent=state.currentProject||'—';
  buildGrid();
}

document.getElementById('selDomain').onchange=e=>{ const p=state.projects[state.currentProject]; if(!p) return; p.domain=e.target.value; saveAll(); };
document.getElementById('selAgent').onchange=e=>{ buildGrid(); };

function currentAgent(){ return document.getElementById('selAgent').value; }
function currentHEADS(){ return HEADS_BY_AGENT[currentAgent()]; }
function ensureProject(){ const p=state.projects[state.currentProject]; ensureDatasetsFor(p); return p; }
function currentRowsRef(){
  const p=ensureProject(); return (currentAgent()==='oil_mist') ? p.datasets.oil_mist.rows : p.datasets.dust_total.rows;
}
function setCurrentRows(rows){
  const p=ensureProject(); if(currentAgent()==='oil_mist') p.datasets.oil_mist.rows=rows; else p.datasets.dust_total.rows=rows;
}

function buildGrid(){
  const heads=currentHEADS();
  theadRow.innerHTML=''; heads.forEach(h=>{ const th=document.createElement('th'); th.textContent=h; theadRow.appendChild(th); });
  const thDel=document.createElement('th'); thDel.textContent='حذف'; theadRow.appendChild(thDel);
  const rows=currentRowsRef();
  tbodyRows.innerHTML=''; rows.forEach((r,i)=> appendRow(r,i,heads));
  document.getElementById('btnAddRow').onclick=()=>{
    const obj={}; heads.forEach(h=>obj[h]=''); rows.push(obj); setCurrentRows(rows); saveAll(); appendRow(obj, rows.length-1, heads, true);
  };
  document.getElementById('btnSave').onclick=saveFromGrid;
  document.getElementById('btnGoResults').onclick=()=>{ saveFromGrid(); navTo('#/results'); };
  document.getElementById('btnSheetImport').onclick=()=>importExcel(heads);
  document.getElementById('btnSheetExport').onclick=()=>exportExcel(heads);
}

function appendRow(row, idx, heads, scroll=false){
  const tr=document.createElement('tr');
  heads.forEach(h=>{
    const td=document.createElement('td'); const inp=document.createElement('input');
    inp.className='cell'; inp.value=(row[h]??''); inp.oninput=()=>{ row[h]=inp.value; saveAll(); };
    td.appendChild(inp); tr.appendChild(td);
  });
  const tdDel=document.createElement('td'); const btn=document.createElement('button'); btn.className='ghost'; btn.textContent='×';
  btn.onclick=()=>{ const rows=currentRowsRef(); rows.splice(idx,1); setCurrentRows(rows); saveAll(); buildGrid(); };
  tdDel.appendChild(btn); tr.appendChild(tdDel);
  tbodyRows.appendChild(tr);
  if(scroll) tr.scrollIntoView({behavior:'smooth', block:'center'});
}

function saveFromGrid(){
  const heads=currentHEADS(); const rows=[];
  tbodyRows.querySelectorAll('tr').forEach(tr=>{
    const obj={}; const inputs=tr.querySelectorAll('input.cell');
    heads.forEach((h,i)=> obj[h]=inputs[i]?.value??'' );
    if(heads.some((h,i)=> (inputs[i]?.value??'').trim()!=='0' && (inputs[i]?.value??'').trim()!=='') ) rows.push(obj);
  });
  setCurrentRows(rows); saveAll();
}

async function importExcel(heads){
  const inp=document.createElement('input'); inp.type='file'; inp.accept='.xlsx,.xls';
  inp.onchange=async ()=>{
    const f=inp.files[0]; if(!f) return; const ab=await f.arrayBuffer();
    const wb=XLSX.read(ab,{type:'array'}); const ws=wb.Sheets[wb.SheetNames[0]];
    const rows=XLSX.utils.sheet_to_json(ws,{defval:''}).map(r=>{ const o={}; heads.forEach(h=>o[h]=r[h]??''); return o; });
    setCurrentRows(rows); saveAll(); buildGrid(); alert('اکسل بارگذاری شد.');
  };
  inp.click();
}
function exportExcel(heads){
  saveFromGrid(); const rows=currentRowsRef(); const aoa=[heads];
  (rows||[]).forEach(r=> aoa.push(heads.map(h=>r[h]??'')));
  const ws=XLSX.utils.aoa_to_sheet(aoa); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"Sampling_RawData");
  const wbout=XLSX.write(wb,{bookType:'xlsx',type:'array'}); saveAs(new Blob([wbout],{type:"application/octet-stream"}),(state.currentProject||'project')+"_"+currentAgent()+"_data.xlsx");
}

// Compute
function computeRowDust(r){
  const OEL=10; const startMin=parseTimeToMinutes(r['زمان شروع']); const endMin=parseTimeToMinutes(r['زمان پایان']);
  const duration_min=(startMin!=null && endMin!=null)?Math.max(0,endMin-startMin):null;
  const flow=toNumberStrict(r['دبی']); const vol_L=(duration_min!=null && flow!=null)?flow*duration_min:null; const volume_m3=(vol_L!=null)?(vol_L/1000):null;
  const pre=toNumberStrict(r['وزن اولیه فیلتر']); const post=toNumberStrict(r['وزن ثانویه فیلتر']); const delta_mg=(pre!=null && post!=null)?(post-pre):null;
  const concentration=(delta_mg!=null && volume_m3 && volume_m3>0)?(delta_mg/volume_m3):null;
  const shift_h=toNumberStrict(r['ساعت شیفت کاری']); const exposure_h=toNumberStrict(r['مدت مواجهه فرد']);
  const ctwa=(concentration!=null && shift_h && exposure_h!=null && shift_h>0)?(concentration*(exposure_h/shift_h)):null;
  const lcl=(ctwa!=null)?((ctwa/OEL)-0.1):null; const ucl=(ctwa!=null)?((ctwa/OEL)+0.1):null;
  const non_exposure_hours=(shift_h!=null && exposure_h!=null)?Math.max(0,shift_h-exposure_h):null;
  const status=(ctwa!=null)?(ctwa<=OEL?'در حد مجاز':'فراتر از حد مجاز'):'نامشخص';
  return {duration_min,volume_m3,delta_mg,concentration,ctwa,lcl,ucl,non_exposure_hours,status,exposure_h, vol_L, oel:OEL, oel_adj:'-'};
}
function computeRowOil(r){
  const OEL=1.0; const startMin=parseTimeToMinutes(r['زمان شروع']); const endMin=parseTimeToMinutes(r['زمان پایان']);
  const duration_min=(startMin!=null && endMin!=null)?Math.max(0,endMin-startMin):null;
  const flow=toNumberStrict(r['دبی']); const vol_L=(duration_min!=null && flow!=null)?flow*duration_min:null; const volume_m3=(vol_L!=null)?(vol_L/1000):null;
  const analyt_mg=toNumberStrict(r['مقدار آنالیت (mg)']); const molar=toNumberStrict(r['جرم مولی (g/mol)']);
  const ppm=(analyt_mg!=null && volume_m3 && volume_m3>0 && molar)? (analyt_mg/volume_m3)*24.47/molar : null;
  const shift_h=toNumberStrict(r['ساعت شیفت کاری']); const exposure_h=toNumberStrict(r['مدت مواجهه فرد']);
  const ctwa=(ppm!=null && shift_h && exposure_h!=null && shift_h>0)?(ppm*(exposure_h/shift_h)):null;
  const ucl=(ctwa!=null)?(ctwa+0.1):null; const lcl=(ctwa!=null)?(ctwa-1):null;
  const non_exposure_hours=(shift_h!=null && exposure_h!=null)?Math.max(0,shift_h-exposure_h):null;
  const status=(ctwa!=null)?(ctwa<=OEL?'در حد مجاز':'فراتر از حد مجاز'):'نامشخص';
  return {duration_min,volume_m3,ppm,ctwa,lcl,ucl,non_exposure_hours,status,exposure_h, vol_L, oel:OEL, oel_adj:'-', analyt_mg, molar};
}

function computeRow(r){
  const agent = document.getElementById('selAgent')?.value || 'dust_total';
  return agent==='oil_mist' ? computeRowOil(r) : computeRowDust(r);
}

function mapRow(r, c){
  const agent=document.getElementById('selAgent')?.value || 'dust_total';
  const common = {
    workshop:r['نام کارگاه']||'', location:r['محل اندازه گیری']||'', org_unit:r['واحد سازمانی']||'', section:r['بخش']||'',
    job_group:r['گروه شغلی']||'', position:r['موقعیت اندازه گیری']||'', ventilation:r['تهویه']||'',
    pollutant_source:r['منبع تولید الاینده']||'', sampling_date:r['تاریخ نمونه برداری']||'', start_time:r['زمان شروع']||'', end_time:r['زمان پایان']||'',
    shift_hours:r['ساعت شیفت کاری']||'', exposure_hours:r['مدت مواجهه فرد']||'',
    non_exposure_hours:(c.non_exposure_hours!=null)? c.non_exposure_hours.toFixed(2):'',
    flow:r['دبی']||'', duration_min:numRaw(c.duration_min,0), volume_L:numRaw(c.vol_L,1), volume_m3:numRaw(c.volume_m3,3),
    method:CONSTS.method, sampling_type:CONSTS.samplingType, purpose:CONSTS.purpose, air_speed:CONSTS.speed_ms, rh:CONSTS.rh,
    sampler_type:CONSTS.sampler_type, device_name:CONSTS.device_name, device_model:CONSTS.device_model,
    analysis_org:CONSTS.analysis_org, analysis_date:r['تاریخ آنالیز']||'',
    sample_code:r['کد نمونه']||'',
    oel:c.oel, oel_adj:c.oel_adj, status:c.status, space:"\\n\\n"
  };
  if(agent==='oil_mist'){
    return Object.assign(common, {
      agent_name:'Oil Mist',
      analyt_mg: (c.analyt_mg!==undefined && c.analyt_mg!=null) ? numRaw(c.analyt_mg,3) : (r['مقدار آنالیت (mg)']||''),
      molar_mass: r['جرم مولی (g/mol)']||'',
      ppm:numRaw(c.ppm,3), ctwa_ppm:numRaw(c.ctwa,3), lcl_ppm:numRaw(c.lcl,3), ucl_ppm:numRaw(c.ucl,3)
    });
  } else {
    return Object.assign(common, {
      agent_name:'Total Dust',
      pre_weight:r['وزن اولیه فیلتر']||'', post_weight:r['وزن ثانویه فیلتر']||'',
      delta_mg:numRaw(c.delta_mg,3), concentration:numRaw(c.concentration,2), ctwa:numRaw(c.ctwa,2), lcl:numRaw(c.lcl,2), ucl:numRaw(c.ucl,2)
    });
  }
}

// Results table
function renderCalcHead(){
  const agent=document.getElementById('selAgent')?.value || 'dust_total'; calcHead.innerHTML='';
  const heads = (agent==='oil_mist') ?
    ["کد نمونه","مدت (min)","حجم (m³)","ppm","CTWA (ppm)","LCL","UCL","مواجهه","عدم مواجهه","وضعیت"] :
    ["کد نمونه","مدت (min)","حجم (m³)","Δجرم (mg)","تراکم (mg/m³)","CTWA","LCL","UCL","مواجهه","عدم مواجهه","وضعیت"];
  heads.forEach(h=>{ const th=document.createElement('th'); th.textContent=h; calcHead.appendChild(th); });
}
function recomputeAndRender(){
  const rows=currentRowsRef(); const mapped=rows.map(r=>computeRow(r)); state.computed=mapped; renderCalcHead();
  const tb=document.querySelector('#calcTable tbody'); tb.innerHTML=''; const agent=document.getElementById('selAgent')?.value || 'dust_total';
  rows.forEach((r,idx)=>{
    const c=state.computed[idx]; const tr=document.createElement('tr');
    const cells = (agent==='oil_mist')
      ? [ r['کد نمونه']||'-', num(c.duration_min,0), num(c.volume_m3,3), num(c.ppm,3), num(c.ctwa,3), num(c.lcl,3), num(c.ucl,3), hrs(c.exposure_h), hrs(c.non_exposure_hours), c.status ]
      : [ r['کد نمونه']||'-', num(c.duration_min,0), num(c.volume_m3,3), num(c.delta_mg,3), num(c.concentration,2), num(c.ctwa,2), num(c.lcl,2), num(c.ucl,2), hrs(c.exposure_h), hrs(c.non_exposure_hours), c.status ];
    cells.forEach((v,i)=>{ const td=document.createElement('td'); if(i===cells.length-1){ const s=document.createElement('span'); s.className='pill '+(c.status==='در حد مجاز'?'ok':(c.status==='نامشخص'?'':'bad')); s.textContent=v; td.appendChild(s);} else td.textContent=v; tr.appendChild(td); });
    tb.appendChild(tr);
  });
}

// Templates: automatic per agent
async function loadTemplateForAgent(agent){
  const path = (agent==='oil_mist') ? 'template_oil_mist.docx' : 'template_total_dust.docx';
  const resp = await fetch(path);
  if(!resp.ok) throw new Error('قالب پیش‌فرض پیدا نشد: '+path);
  return await resp.arrayBuffer();
}

function currentAgent(){ return document.getElementById('selAgent')?.value || 'dust_total'; }
function currentRows(){
  const p=state.projects[state.currentProject]; const ds=p?.datasets; if(!ds) return [];
  return (currentAgent()==='oil_mist') ? ds.oil_mist.rows : ds.dust_total.rows;
}

function renderDocxLoop(arrayBuffer, rowsData, filename){
  const content=new PizZip(arrayBuffer);
  const doc=new window.docxtemplater(content,{paragraphLoop:true,linebreaks:true,delimiters:{start:'[[',end:']]'},nullGetter:()=>''});
  const first=(rowsData&&rowsData.length)?rowsData[0]:{}; const data=Object.assign({ space:"\n\n" }, first, { rows:rowsData });
  doc.setData(data);
  try{ doc.render(); }catch(e){ console.error(e); alert('خطا در قالب: '+e.message); return; }
  const out=doc.getZip().generate({type:"blob"}); saveAs(out, filename);
}

document.getElementById('btnDocxSingle').onclick=async()=>{
  saveFromGrid(); const rows=currentRows(); if(!rows?.length) return alert('داده‌ای نیست.');
  const agent=currentAgent(); let ab;
  try{ ab=await loadTemplateForAgent(agent);}catch(err){alert(err.message);return;}
  const idx=(rows.length===1)?0:(Number(prompt('شماره ردیف (1..'+rows.length+')'))-1); if(Number.isNaN(idx)||idx<0||idx>=rows.length) return;
  const r=rows[idx]; const c=computeRow(r); const mapped=[mapRow(r,c)];
  renderDocxLoop(ab, mapped, `Report_${agent}_${r['کد نمونه']||('sample_'+(idx+1))}.docx`);
};

document.getElementById('btnDocxAll').onclick=async()=>{
  saveFromGrid(); const rows=currentRows(); if(!rows?.length) return alert('داده‌ای نیست.');
  const agent=currentAgent(); let ab;
  try{ ab=await loadTemplateForAgent(agent);}catch(err){alert(err.message);return;}
  const arr = rows.map(r=> mapRow(r, computeRow(r)));
  renderDocxLoop(ab, arr, `${state.currentProject||'project'}_${agent}_ALL.docx`);
};

// Archive
function refreshArchive(){
  archiveList.innerHTML=''; const names=Object.keys(state.projects).filter(n=>state.projects[n].completed);
  if(!names.length){ archiveList.innerHTML='<div class="tile">موردی در آرشیو نیست.</div>'; return; }
  names.forEach(name=>{
    const p=state.projects[name]; const ds=ensureDatasetsFor(p);
    const el=document.createElement('div'); el.className='tile';
    el.innerHTML=`<h3>${name}</h3><div class="hint">گرد و غبار: ${ds.dust_total.rows.length} — آب صابون: ${ds.oil_mist.rows.length}</div>`;
    archiveList.appendChild(el);
  });
}

// Init
loadAll();
if(!location.hash) location.hash='#/dashboard';
window.dispatchEvent(new Event('hashchange'));
