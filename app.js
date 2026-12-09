'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'Unknown').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const known=x=>x!==null&&x!==undefined&&x!==''&&!['unknown','n/a','not evaluated','not specified'].includes(String(x).trim().toLowerCase());
const norm=x=>String(x??'').trim().toUpperCase();
const equal=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<1e-9:norm(a)===norm(b);
const fields=[['family','Family',1,true],['head','Head form',1,true],['angle','Head angle (°)',0.5,true],['diameter','Nominal diameter (in)',0.5,true],['shankMin','Shank min (in)',0.5,true],['shankMax','Shank max (in)',0.5,true],['headDiameterMin','Head diameter minimum (in)',0.25,true],['headDiameter','Head diameter maximum (in)',0.25,true],['coatedShankMin','Coated shank minimum (in)',0.5,true],['coatedShankMax','Coated shank maximum (in)',0.5,true],['holeMin','Recommended hole minimum (in)',0.5,true],['holeMax','Recommended hole maximum (in)',0.5,true],['oversize','Oversize increment (in)',0.5,true],['gripMin','Grip min (in)',0.5,true],['gripMax','Grip max (in)',0.5,true],['material','Material',1,false],['tensileLoad','Tensile load min (lbf)',0.5,false],['doubleShearLoad','Double shear load min (lbf)',0.5,false],['finish','Surface protection',0.75,false],['lubricant','Lubrication',0.25,false],['thread','Thread',0.5,true],['bonding','Bonding requirement',0.5,false],['installation','Installation method',0.5,true]];
const extraFields=[['variantKey','Technical variant family'],['pnPattern','Designation pattern (* = unresolved size)'],['variantSource','Variant source'],['partNumber','Standard / original PN pattern'],['recordLevel','Record level'],['description','Description'],['standard','Basic standard'],['diameterCode','Diameter code'],['gripCode','Grip code'],['gripRule','Grip / designation rule'],['finishCode','Finish code'],['materialCode','Material code'],['materialSpec','Material specification'],['heatTreatment','Heat treatment'],['components','Component materials'],['headHeightMin','Head height min'],['headHeightMax','Head height max'],['drawingCMin','Drawing dimension C min'],['drawingCMax','Drawing dimension C max'],['filletMin','Fillet radius min'],['filletMax','Fillet radius max'],['headDiameterMaxTheoretical','Head diameter theoretical max (not inspection limit)'],['countersinkMin','Countersink min'],['countersinkMax','Countersink max'],['blindFootprintMin','Blind footprint min'],['blindProtrusionMax','Blind protrusion max'],['installationClearanceRef','Installation clearance reference'],['length','Overall length'],['tensileKsi','Tensile strength min (ksi)'],['shearKsi','Shear strength min (ksi)'],['singleShearLoad','Single shear load min (lbf)'],['fatigueHigh','Fatigue high test load (lbf)'],['fatigueLow','Fatigue low test load (lbf)'],['lockingTorqueMin','Locking torque min (in-lbf)'],['procurement','Procurement specification'],['notes','Technical notes'],['reviewNotes','Review notes'],['origin','Data provenance']];

const demoBase={family:'Threaded pins',head:'Flush',angle:100,diameter:.25,shankMin:.2485,shankMax:.2495,headDiameter:.4,gripMin:.4375,gripMax:.5,material:'Fictional titanium alloy',tensileLoad:5000,doubleShearLoad:9000,finish:'Fictional coating',lubricant:'Cetyl alcohol',thread:'1/4-28 UNJF-3A',status:'Demonstration only',recordLevel:'Specific PN'};
const demo={schema:'AFB-0.3',standards:['DEMO-A','DEMO-B'].map((s,i)=>({standard:s,family:'Threaded pins',description:'Fictional fastener',status:'Demonstration only',materials:[demoBase.material],coding:{diameter:'1/32 in (fictional)',lengthKind:'Maximum grip',length:'1/16 in (fictional)',diameterStep:32,lengthStep:16,example:s+'8-8',notes:'Demonstration only'},drawings:[],sources:[],records:[{...demoBase,pn:s+'8-8',standard:s,finish:i?'Fictional alternate coating':demoBase.finish}]})),equivalence:{a220:[],airbus:[],diamondNotes:{},airbusFiles:[]}};
let db=demo, isDemo=true, current='', activeVariant='', selected=-1, resultPage=0, units='in', localDocs=new Map(), comparable=[], byStandard=new Map(), eqIndex=[], currentList=[], activePage='library';
const PAGE=40;
const statuses=['Selected fields transcribed','Engineering verified','Demonstration only'];
function eligible(x){return x&&statuses.includes(x.status)&&Number.isFinite(x.diameter)&&x.diameter>0&&!['Grip data','Material variant','Finish variant','Standard'].includes(x.recordLevel);}
function rate(a,b){
 if(!eligible(a)||!eligible(b)||a.family!==b.family)return {rated:false,score:null,coverage:0,blocking:[],unknown:[],rows:[]};
 let total=0,sum=0,covered=0,blocking=[],unknown=[],rows=[];
 for(const [k,l,w,crit] of fields){
  if(k==='thread'&&/rivets|blind bolts|lockbolts/i.test(a.family))continue;
  if(k==='angle'&&a.head==='Protruding'&&b.head==='Protruding')continue;
  total+=w;let state='Unknown';
  if(known(a[k])&&known(b[k])){
   covered+=w;if(equal(a[k],b[k])){sum+=w;state='Match';}
   else{state='Difference';if(crit||(['tensileLoad','doubleShearLoad'].includes(k)&&Number(b[k])<Number(a[k])))blocking.push(l);}
  }else unknown.push(l);
  rows.push({k,l,state});
 }
 return {rated:true,score:Math.min(9.9,total?10*sum/total:0),coverage:total?covered/total*100:0,blocking,unknown,rows};
}
const dimKeys=new Set(['diameter','shankMin','shankMax','coatedShankMin','coatedShankMax','headDiameter','headDiameterMin','gripMin','gripMax','holeMin','holeMax','oversize','length','headHeightMin','headHeightMax','filletMin','filletMax','drawingCMin','drawingCMax','countersinkMin','countersinkMax','headDiameterMaxTheoretical','blindFootprintMin','blindProtrusionMax','installationClearanceRef']);
function val(k,v){if(!known(v))return 'Unknown';if(dimKeys.has(k)&&typeof v==='number')return units==='mm'?(v*25.4).toFixed(4)+' mm':v.toFixed(4)+' in';return esc(v);}
function options(id,values,all=true){const el=$(id),old=el.value;el.innerHTML=(all?'<option value="">All</option>':'')+values.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');if([...el.options].some(o=>o.value===old))el.value=old;}
const groups=()=>db.standards;
const compactPN=x=>norm(x).replace(/[\s\-\/]/g,'');
function variantMatches(v,q){const k=compactPN(v.key),cq=compactPN(q);return !!cq&&(k.includes(cq)||v.patterns.some(p=>norm(p).includes(norm(q))||patternMatches(p,q)));}
function patternMatches(p,q){if(!q||!p)return false;const pat=compactPN(p);const rx=pat.split('*').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('[0-9]+');return new RegExp('^'+rx+'$').test(compactPN(q));}
function matchingVariant(g,q){const cq=compactPN(q);if(!cq||cq===compactPN(g.standard))return null;const vs=g.variantFamilies||[];const hits=vs.filter(v=>compactPN(v.key)===cq||v.patterns.some(p=>patternMatches(p,q)));return hits.length===1?hits[0]:null;}
function variantButtons(g,q){const vs=g.variantFamilies||[];return vs.filter(v=>!q||compactPN(g.standard)===compactPN(q)||variantMatches(v,q)).map(v=>`<button class="result variant-result ${g.standard===current&&activeVariant===v.key?'active':''}" data-standard="${esc(g.standard)}" data-variant-key="${esc(v.key)}"><strong>${esc(v.key)}</strong><small>${esc(v.finish||'Configuration variant')}</small><small>${v.recordIndices.length} records · ${esc(v.patterns[0]||'')}</small></button>`).join('');}

function resetFilters(){for(const id of ['query','family','material','maturity'])$(id).value='';resultPage=0;}
function init(){
 byStandard=new Map(groups().map(g=>[g.standard,g]));
 comparable=groups().flatMap(g=>g.records.map((r,i)=>({...r,family:g.family,_group:g.standard,_index:i}))).filter(eligible);
 eqIndex=[...(db.equivalence.a220||[]).map(r=>({type:'a220',r,search:norm(r.specified+' '+r.candidate)})),...(db.equivalence.airbus||[]).map(r=>({type:'airbus',r,search:norm([r.specified,r.leader,...r.unrestricted,...r.restricted].join(' '))}))];
 for(const [id,vs] of [['family',groups().map(g=>g.family)],['material',groups().flatMap(g=>g.materials||[])],['maturity',groups().map(g=>g.status)]])options(id,[...new Set(vs.filter(known))].sort());
 resetFilters();current=groups().find(g=>g.standard==='B0206003')?.standard||groups()[0]?.standard||'';selected=-1;activeVariant='';
 for(const id of ['ref','candidate']){$(id).innerHTML=comparable.map((r,i)=>`<option value="${i}">${esc(r.pn)} · ${esc(r.recordLevel||'Record')}</option>`).join('');}
 if(comparable.length>1)$('candidate').selectedIndex=1;
 render();compare();renderEq();
}
function render(){
 const q=norm($('query').value),f=$('family').value,m=$('material').value,t=$('maturity').value;
 currentList=groups().filter(g=>(!f||g.family===f)&&(!m||(g.materials||[]).includes(m))&&(!t||g.status===t)&&(!q||norm([g.standard,g.description,g.family,...(g.materials||[]),...g.records.map(r=>[r.pn,r.finish,r.description].join(' '))].join(' ')).includes(q)||q.startsWith(norm(g.standard))&&g.standard.length>=5||(g.variantFamilies||[]).some(v=>variantMatches(v,q))));
 const pages=Math.max(1,Math.ceil(currentList.length/PAGE));
 resultPage=Math.max(0,Math.min(resultPage,pages-1));
 if(!currentList.some(g=>g.standard===current)){current=currentList[0]?.standard||'';selected=-1;activeVariant='';}
 $('count').textContent=currentList.length+' / '+groups().length+' standards';
 $('paging').textContent=(resultPage+1)+' / '+pages;
 $('prev').disabled=resultPage===0;$('next').disabled=resultPage>=pages-1;
 $('results').innerHTML=currentList.slice(resultPage*PAGE,(resultPage+1)*PAGE).map(g=>`<button class="result ${g.standard===current&&!activeVariant?'active':''}" data-standard="${esc(g.standard)}">${esc(g.standard)}<small>${esc(g.family)} · ${esc(g.status)}</small><small>${g.records.length} technical records · ${(g.variantFamilies||[]).length} coded variants</small></button>${(q||g.standard===current)?variantButtons(g,q):''}`).join('')||'<p>No technical standard found. Search Equivalence tables for documentary-only PNs.</p>';
 detail();
}
function sourceButton(file,page,label='Open original PDF'){
 if(!file||!localDocs.has(file))return '';
 return `<button class="secondary" data-file="${esc(file)}" data-pdf-page="${esc(page||1)}">${esc(label)}</button>`;
}
function sourceLabel(file,page){return `${esc(file)} · PDF page ${esc(page)}`;}
function coding(g){
 const c=g.coding;
 if(!c)return '<p class="technical-unknown">Coding rule not extracted. Open the original designation section; no default coding assumed.</p>';
 return `<div class="coding-grid"><div class="coding-tile"><small>Diameter code basis</small><strong>${esc(c.diameter)}</strong></div><div class="coding-tile"><small>${esc(c.lengthKind||'Length / grip')} code basis</small><strong>${esc(c.length)}</strong></div></div>${c.example?`<p class="pn-example">${esc(c.example)}</p>`:''}${c.notes?`<p class="sub">${esc(c.notes)}</p>`:''}<p class="sub">${c.file?sourceLabel(c.file,c.page):'Fictional example'} ${sourceButton(c.file,c.page,'Open designation source')}</p>${c.diameterStep||c.lengthStep?`<div class="data-note"><h3>Dash-code calculator</h3><p class="sub">Arithmetic only — not a PN generator. Confirm valid sizes, suffixes and the exact grip datum in the standard.</p><div class="filters">${c.diameterStep?`<label>Diameter dash<input id="dCode" type="number" min="0" step="1" placeholder="Enter code"></label>`:''}${c.lengthStep?`<label>${esc(c.lengthKind)} dash<input id="lCode" type="number" min="0" step="1" placeholder="Enter code"></label>`:''}</div><div id="decodeResult" role="status"></div></div>`:''}`;
}
function decoder(g){const c=g.coding;if(!c)return;
 const calc=()=>{let res=[];for(const [id,div,label] of [['dCode',c.diameterStep,'Nominal diameter'],['lCode',c.lengthStep,c.lengthKind]]){const el=$(id);if(!el||!div||el.value==='')continue;const n=Number(el.value);if(!Number.isInteger(n)||n<0){res.push('Enter a nonnegative integer dash.');continue;}res.push(`${esc(label)}: ${(n/div).toFixed(5)} in · ${(n/div*25.4).toFixed(3)} mm`);} $('decodeResult').innerHTML=res.map(s=>`<p>${s}</p>`).join('');};
 for(const id of ['dCode','lCode'])if($(id))$(id).oninput=calc;
}
function drawing(g){
 if(g.drawings?.length)return g.drawings.map((d,i)=>`${i>0?'<details><summary>View additional original source page</summary>':''}<figure class="source-figure"><img src="${/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.image||'')?d.image:''}" alt="Original dimensioned drawing page for ${esc(g.standard)}" data-zoom="true"><figcaption>${esc(d.kind)} · ${sourceLabel(d.file,d.page)} · Click image to enlarge. ${sourceButton(d.file,d.page,'Open original page')}</figcaption></figure>${i>0?'</details>':''}`).join('');
 const s=g.sources?.[0];
 return `<p class="technical-unknown">Original drawing preview not extracted. No generic illustration is shown.</p>${s?`<p>${sourceLabel(s.file,s.page)} (indexed source location; figure page not verified).</p>${sourceButton(s.file,s.page,'Open indexed PDF page')}`:''}`;
}
function techTable(r){
 if(!r)return '<p>Choose a dimensional or finish variant to inspect its recorded values. No properties are inferred from the equivalence tables.</p>';
 const seen=new Set(), fs=[...fields,...extraFields].filter(([k])=>known(r[k])&&!seen.has(k)&&seen.add(k));
 return `<p class="record-summary">${esc(r.recordLevel||'Technical record')} · ${esc(r.status)} · ${sourceLabel(r.sourceFile,r.sourcePage)} · ${esc(r.sourceTable||'Table not recorded')}</p><div class="scroll"><table>${fs.map(([k,l])=>`<tr><th>${esc(l)}</th><td>${val(k,r[k])}</td></tr>`).join('')}</table></div>${sourceButton(r.sourceFile,r.sourcePage)}<p class="sub">${esc(r.reviewNotes||'Verify values against the source before engineering use.')}</p>`;
}
function rowName(r){return r.pn===r.standard?`${r.pn} — standard record`:r.pn;}
function detail(){
 const g=byStandard.get(current);if(!g){$('detail').innerHTML='<p>Select a technical standard or search the separate equivalence tables.</p>';return;}
 const rr=g.records; const r=selected>=0?rr[selected]:null;
 const vf=(g.variantFamilies||[]).find(v=>v.key===activeVariant);
 const inds=vf?vf.recordIndices:rr.map((_,i)=>i);
 const search=norm($('query').value), unverified=search.startsWith(norm(g.standard))&&compactPN(search)!==compactPN(g.standard)&&!matchingVariant(g,search)&&!(g.variantFamilies||[]).some(v=>variantMatches(v,search));
 const variantPanel=(g.variantFamilies||[]).length?`<h3 class="section-title">Coded technical variants</h3><p class="sub">Variant names are search labels, not necessarily literal PN prefixes. * is an unresolved size or grip code. Select the original pattern and confirm the applicable size table before use.</p><label>Variant family<select id="variantFamily"><option value="">All technical records</option>${g.variantFamilies.map(v=>`<option value="${esc(v.key)}" ${v.key===activeVariant?'selected':''}>${esc(v.key)} · ${v.recordIndices.length} records</option>`).join('')}</select></label>${vf?`<p><strong>${esc(vf.key)}</strong> · ${esc(vf.finish||'See source')}</p><details open><summary>Documented designation patterns (${vf.patterns.length})</summary><p>${vf.patterns.map(x=>esc(x)).join(' · ')}</p></details>`:''}`:'<p class="technical-unknown">Variant coding not extracted. No suffix has been assumed.</p>';

 const sourceRows=(g.sources||[]).map(s=>`<tr><td>${esc(s.file)}</td><td>${esc(s.revision)}</td><td>${esc(s.page)}</td><td>${esc(s.table)} ${sourceButton(s.file,s.page,'Open')}</td></tr>`).join('');
 $('detail').innerHTML=`<div class="detailtop"><div><span class="pill">${esc(g.status)}</span><h2>${esc(activeVariant||g.standard)}</h2>${activeVariant?`<p class="sub">Parent standard: ${esc(g.standard)}</p>`:''}<p>${esc(g.family)} · ${esc(g.description||'Description pending')}</p></div><div class="actions"><button id="find">Find alternatives</button><button id="unit" class="secondary">Units: ${units}</button></div></div><p class="data-note">Basic standard — not an orderable PN. Variants remain separate; no dimensions or approvals inferred from other references.</p>
 ${unverified?'<p class="data-note">The searched designation is not documented in the extracted technical variants. Do not infer its finish or properties. Check the original standard and revision.</p>':''}${variantPanel}<h3>Part number coding</h3>${coding(g)}
 <h3 class="section-title">Original technical drawing</h3>${drawing(g)}
 <h3 class="section-title">Technical records & dimensional variants</h3><label class="record-selector">Select technical record<select id="variant"><option value="-1">Choose a record / variant</option>${inds.map(i=>`<option value="${i}" ${i===selected?'selected':''}>${esc(rowName(rr[i]))} · ${esc(rr[i].recordLevel||'Record')} · ${esc(rr[i].status)}</option>`).join('')}</select></label>
 ${techTable(r)}
 <h3 class="section-title">Original technical sources</h3>${sourceRows?`<div class="scroll source-list"><table class="source-table"><tr><th>PDF</th><th>Revision</th><th>Page</th><th>Location</th></tr>${sourceRows}</table></div>`:'<p>No technical source attached to this demo.</p>'}
 <h3 class="section-title">Documentary equivalences</h3><p>Search the separate A220 and Airbus tables by this standard. A match is a pattern-level lead only, not approval of the selected variant.</p><button id="eqHere" class="secondary">View documentary references</button>
 <div id="alternatives"></div>`;
 $('variant').onchange=()=>{selected=Number($('variant').value);detail();};
 if($('variantFamily'))$('variantFamily').onchange=()=>{activeVariant=$('variantFamily').value;selected=-1;render();};
 $('unit').onclick=()=>{units=units==='in'?'mm':'in';detail();compare();};
 $('eqHere').onclick=()=>{$('eqQuery').value=g.standard;$('eqSource').value='';page('equivalence');renderEq();};
 $('find').onclick=alternatives;
 decoder(g);
}
function alternatives(){
 const g=byStandard.get(current),a=selected>=0?{...g.records[selected],family:g.family}:null;
 if(!eligible(a)){$('alternatives').innerHTML='<h3 class="section-title">Potential alternatives</h3><p>Choose a transcribed diameter-specific technical record to calculate similarity. For pattern-level documentary alternatives use Equivalence tables.</p>';return;}
 const list=comparable.map((b,i)=>({b,i,r:rate(a,b)})).filter(x=>(x.b._group!==g.standard||(a.variantKey&&x.b.variantKey&&x.b.variantKey!==a.variantKey))&&x.r.rated).sort((a,b)=>Number(!!a.r.blocking.length)-Number(!!b.r.blocking.length)||b.r.score-a.r.score).slice(0,60);
 $('alternatives').innerHTML=`<h3 class="section-title">Potential technical alternatives</h3><p>Reference: ${esc(a.pn)}. Other standards and distinct coded variants with diameter-specific records. Unknown values reduce score; no 10/10 or approval inferred. Grip/finish coverage may be incomplete.</p>${list.length?`<div class="scroll"><table><tr><th>Candidate</th><th>Score /10</th><th>Coverage</th><th>Review status</th></tr>${list.map(({b,i,r})=>`<tr><td><button class="secondary" data-compare-index="${i}">${esc(b.pn)}</button></td><td>${r.score.toFixed(2)}</td><td>${r.coverage.toFixed(0)}%</td><td class="${r.blocking.length?'bad':'warn'}">${r.blocking.length?'Blocking difference: '+esc(r.blocking.join(', ')):'Review required'}<br>${r.unknown.length?esc(r.unknown.length+' unknown criteria'):''}</td></tr>`).join('')}</table></div>`:'<p>No comparable technical records found.</p>'}`;
}
function compare(){
 const a=comparable[Number($('ref').value)],b=comparable[Number($('candidate').value)];
 if(!a||!b){$('comparison').innerHTML='<p>No comparable diameter-specific technical records.</p>';return;}
 const r=rate(a,b);
 $('comparison').innerHTML=`<h3>${esc(a.pn)} vs ${esc(b.pn)}</h3><p><strong>${r.rated?r.score.toFixed(2)+'/10':'Not rated — different family'}</strong> · ${r.coverage.toFixed(0)}% field coverage · ${r.blocking.length?'Blocking differences identified':'Engineering review required'}</p><p class="sub">Neither a candidate score nor a source-table match authorises installation. Unknown properties are not matches.</p><div class="scroll"><table><tr><th>Property</th><th>Reference</th><th>Candidate</th><th>Result</th></tr>${r.rows.map(({k,l,state})=>`<tr><td>${esc(l)}</td><td>${val(k,a[k])}</td><td>${val(k,b[k])}</td><td class="${state==='Match'?'good':state==='Unknown'?'muted':'warn'}">${state}</td></tr>`).join('')}</table></div><p>${sourceLabel(a.sourceFile,a.sourcePage)} ${sourceButton(a.sourceFile,a.sourcePage,'Open reference')}</p><p>${sourceLabel(b.sourceFile,b.sourcePage)} ${sourceButton(b.sourceFile,b.sourcePage,'Open candidate')}</p>`;
}
const sizes=['Nominal','1st oversize','2nd oversize','3rd oversize'];
function airRow(r){
 const all=[...r.unrestricted,...r.restricted].join(' '),codes=[...new Set(all.match(/<\d+>/g)||[])];
 const cells=arr=>`<div class="eq-grid">${arr.map((x,i)=>`<div><strong>${sizes[i]}</strong>${esc(x||'—')}</div>`).join('')}</div>`;
 return `<div class="doclink"><strong>${esc(r.specified)}</strong><p class="sub">Airbus table · row ${r.row} · applicability not verified; not A220 approval. Leader: ${esc(r.leader)}</p><p><strong>Alternative without restriction (source column label)</strong></p>${cells(r.unrestricted)}<p><strong>Alternative with restriction (source column label)</strong></p>${cells(r.restricted)}${codes.length?`<details><summary>Diamond notes</summary>${codes.map(c=>`<p><strong>${esc(c)}</strong> ${esc(db.equivalence.diamondNotes[c]||'See original note')}</p>`).join('')}</details>`:''}</div>`;
}
function dmRow(r){return `<div class="doclink"><strong>${esc(r.specified)} → ${esc(r.candidate)}</strong><p>${esc(r.status)} · ${esc(r.direction)}</p><p>${esc(r.conditions)}</p><p class="sub">${sourceLabel(r.sourceFile,r.sourcePage)} · ${esc(r.revision)} ${sourceButton(r.sourceFile,r.sourcePage,'Open DM')}</p></div>`;}
function renderEq(){
 const q=norm($('eqQuery').value),t=$('eqSource').value;
 if(!q){$('eqResults').innerHTML=`<p>${(db.equivalence.a220||[]).length} A220 relationship records · ${(db.equivalence.airbus||[]).length} Airbus table rows. Enter a standard or PN to search both specified and candidate fields.</p>`;return;}
 const results=eqIndex.filter(x=>(!t||x.type===t)&&x.search.includes(q));
 $('eqResults').innerHTML=`<p>${results.length} documentary results. Showing first 60. Search is literal substring, not wildcard validation. Check exact suffix, size, revision, MSN and conditions.</p>${results.slice(0,60).map(x=>x.type==='a220'?dmRow(x.r):airRow(x.r)).join('')||'<p>No recorded matching pattern. Absence is not a prohibition or approval.</p>'}`;
}
function page(id){activePage=id;for(const k of ['library','compare','sources','equivalence'])$(k).hidden=k!==id;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));if(id==='equivalence')renderEq();}
function openSource(filename,pageNo){const url=localDocs.get(filename);if(url)window.open(url+'#page='+Math.max(1,Number(pageNo)||1),'_blank','noopener');}
document.addEventListener('click',e=>{const img=e.target.closest('img[data-zoom]');if(img){img.closest('figure').classList.toggle('expanded');return;}const b=e.target.closest('button');if(!b)return;
 if(b.dataset.page)page(b.dataset.page);
 if(b.dataset.standard){current=b.dataset.standard;activeVariant=b.dataset.variantKey||'';selected=-1;render();}
 if(b.dataset.file)openSource(b.dataset.file,b.dataset.pdfPage);
 if(b.dataset.compareIndex!==undefined){const idx=comparable.findIndex(x=>x._group===current&&x._index===selected);if(idx>=0)$('ref').value=String(idx);$('candidate').value=b.dataset.compareIndex;page('compare');compare();}
});
$('prev').onclick=()=>{resultPage--;render()};$('next').onclick=()=>{resultPage++;render()};
for(const id of ['query','family','material','maturity'])$(id).addEventListener('input',()=>{resultPage=0;if(id==='query'){activeVariant='';selected=-1;const q=$('query').value;const matches=groups().map(g=>[g,matchingVariant(g,q)]).filter(x=>x[1]);if(matches.length===1){current=matches[0][0].standard;activeVariant=matches[0][1].key;}}render()});
$('reset').onclick=()=>{resetFilters();activeVariant='';selected=-1;render()};
for(const id of ['ref','candidate'])$(id).onchange=compare;
$('eqQuery').oninput=renderEq;$('eqSource').onchange=renderEq;
function valid(o){return o&&o.schema==='AFB-0.3'&&Array.isArray(o.standards)&&o.standards.length&&o.standards.every(g=>g&&typeof g.standard==='string'&&typeof g.family==='string'&&Array.isArray(g.records)&&g.records.every(r=>r&&typeof r.pn==='string')&&Array.isArray(g.drawings)&&Array.isArray(g.sources))&&new Set(o.standards.map(g=>g.standard)).size===o.standards.length&&o.equivalence&&Array.isArray(o.equivalence.a220)&&Array.isArray(o.equivalence.airbus);}
$('import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const x=JSON.parse(await f.text());if(!valid(x))throw Error('Expected AFB-0.3 schema. Import the V03 local dataset, not the old V02 file.');db=x;isDemo=false;$('notice').textContent='LOCAL DATA SESSION — source-derived values require engineering review. Nothing is approved by this application.';$('message').textContent=`${db.standards.length} technical standard groups loaded. Equivalence tables are separate.`;init();}catch(err){$('message').textContent='Import failed: '+err.message;}e.target.value='';};
$('restore').onclick=()=>{db=demo;isDemo=true;$('notice').textContent='DEMONSTRATION DATA — fictional parts, not approved for aircraft installation. No proprietary documents are published with this site.';init();$('message').textContent='Demonstration restored.';};
$('sample').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(demo,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='example-fasteners-v03.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('pdfs').onchange=e=>{for(const f of e.target.files){if(localDocs.has(f.name))URL.revokeObjectURL(localDocs.get(f.name));localDocs.set(f.name,URL.createObjectURL(f));}$('documents').innerHTML=[...localDocs.keys()].map(k=>'<p>'+esc(k)+'</p>').join('');detail();renderEq();compare();};
init();
