'use strict';
const $ = selector => document.querySelector(selector);
const skills = course.flatMap(stage => stage.skills);
const skill = id => skills.find(s => s.id === id);
const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const local = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const today = () => local(new Date());
const dayNumber = d => Date.parse(d+'T00:00:00Z')/86400000;
const display = d => d.split('-').reverse().join('/');
const empty = () => ({version:1, days:{}, learning:[], checks:[]});
const key = 'nhat-ky-ai-v1';
const levels = ['Chưa biết bắt đầu.','Làm được khi có hướng dẫn.','Tự làm được bài quen và giải thích được.','Sau ít nhất 7 ngày kể từ lần tự làm được, tự giải được một bài biến thể và giải thích vì sao cách làm đúng.'];
const history = (id, data=state) => data.checks.filter(x=>x.skill===id).sort((a,b)=>a.date.localeCompare(b.date));
const latest = id => history(id).at(-1);
const due = id => latest(id)?.level===2 && dayNumber(today())-dayNumber(latest(id).date)>=7;
function validate(data) {
  const date = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(dayNumber(d)) && new Date(dayNumber(d)*86400000).toISOString().slice(0,10)===d && d<=today();
  const ids = xs => Array.isArray(xs) && xs.every(id=>skill(id)) && new Set(xs).size===xs.length;
  if(data?.version!==1 || !data.days || typeof data.days!=='object' || Array.isArray(data.days) || !ids(data.learning) || !Array.isArray(data.checks)) return false;
  if(!Object.entries(data.days).every(([d,x])=>date(d)&&x&&ids(x.skills)&&typeof x.note==='string'&&(x.minutes===null||Number.isSafeInteger(x.minutes)&&x.minutes>=0))) return false;
  if(!data.checks.every(x=>x&&skill(x.skill)&&date(x.date)&&Number.isInteger(x.level)&&x.level>=0&&x.level<=3&&typeof x.note==='string'&&typeof x.variant==='string')) return false;
  return skills.every(s=>{let first;return history(s.id,data).every(x=>{
    if(x.level===2) first ??= dayNumber(x.date);
    return x.level!==3 || Boolean(x.variant.trim() && dayNumber(x.date)-first>=7);
  })});
}
let state=empty(), page='today', month=today().slice(0,7), filter='Tất cả', openStage=0, timer;
function notify(msg){$('#notice').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',5000)}
try {const raw=localStorage.getItem(key);if(raw){const data=JSON.parse(raw);if(!validate(data))throw Error();state=data}} catch {notify('Không đọc được nhật ký đã lưu. Hãy khôi phục từ bản sao JSON.')}
function save(data){localStorage.setItem(key,JSON.stringify(data));state=data;render()}
function change(fn){const data=structuredClone(state);fn(data);if(!validate(data)){notify('Kiểm tra lại ngày và điều kiện mức 3 của các lần tự kiểm.');return false}try{save(data);return true}catch{notify('Trình duyệt không lưu được dữ liệu. Hãy kiểm tra dung lượng.');return false}}
function modal(html){$('#modal').innerHTML=html;if(!$('dialog').open)$('dialog').showModal()}
const button=(label,action,id='',cls='')=>'<button class="'+cls+'" data-action="'+action+'" data-id="'+safe(id)+'">'+label+'</button>';
const art='<div class="art" aria-hidden="true"><div class="orbit"></div><div class="book"><i></i><div class="booktext">PYTHON<br><strong>{ }</strong><small>AI / 01</small></div></div><b class="star">✳</b><b class="spark">✦</b></div>';
function todayPage(){
 const d=today(),next=state.learning.map(skill).find(s=>(latest(s.id)?.level??-1)<2)||skills.find(s=>(latest(s.id)?.level??-1)<2)||skills[0], i=course.findIndex(c=>c.skills.includes(next)), reviews=skills.filter(s=>due(s.id));
 return '<div class="eyebrow">SỔ TAY CÁ NHÂN</div><div class="heading"><h1>Hôm nay</h1><time>'+new Intl.DateTimeFormat('vi',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())+'</time></div><section class="hero"><div class="heroCopy"><div class="tag">◎ &nbsp; HỌC TIẾP</div><p class="chapter">CHẶNG '+String(i+1).padStart(2,'0')+' &nbsp; / &nbsp; '+safe(course[i].title)+'</p><h2>'+safe(next.name)+'</h2><p>'+safe(next.learn)+'</p>'+button('Mở bài tự kiểm &nbsp; →','check',next.id,'lime')+'</div>'+art+'</section><div class="grid"><section class="card"><div class="icon">✓</div><h2>Điểm danh hôm nay</h2><p>'+(state.days[d]?'Đã ghi nhận ngày học của bạn.':'Ghi lại một ngày bạn dành cho việc học.')+'</p>'+button(state.days[d]?'✓ Đã điểm danh':'Điểm danh hôm nay','attend','','primary')+' '+button('Sửa nhật ký','day',d)+'</section><section class="card"><div class="icon violet">↻</div><h2>Nên ôn lại</h2>'+(reviews.length?reviews.map(s=>button(safe(s.name)+' →','check',s.id)).join(' '):'<p>Chưa có kỹ năng đến hạn ôn.</p><small>Kỹ năng đạt mức 2 sẽ xuất hiện ở đây sau 7 ngày.</small>')+'</section></div><section class="card journal"><div class="heading"><h2>Nhật ký gần đây</h2>'+button('+ Bổ sung ngày học','day',d)+'</div>'+(Object.keys(state.days).length?Object.keys(state.days).sort().reverse().slice(0,5).map(d=>button(display(d)+' · '+safe(state.days[d].skills.map(id=>skill(id).name).join(', ')||'Đã điểm danh'),'day',d)).join(' '):'<p>Chưa có ngày học nào được ghi lại.</p>')+'</section>';
}
function road(){return '<div class="eyebrow">SỔ TAY CÁ NHÂN</div><h1>Lộ trình</h1>'+course.map((c,i)=>'<details class="card" '+(openStage===i?'open':'')+' data-stage="'+i+'"><summary><span class="num">'+String(i+1).padStart(2,'0')+'</span> '+safe(c.title)+' <small>'+c.skills.filter(s=>latest(s.id)?.level>=2).length+'/'+c.skills.length+' tự làm được</small></summary>'+c.skills.map(s=>'<article><small>'+statusText(s.id)+'</small><h3>'+safe(s.name)+'</h3><p><b>Cần học</b> · '+safe(s.learn)+'</p><p><b>Tự kiểm</b> · '+safe(s.test)+'</p>'+button(state.learning.includes(s.id)?'Đang học ✓':'Đánh dấu đang học','learn',s.id)+' '+button('Ghi kết quả tự kiểm','check',s.id)+'</article>').join('')+'<article><h3>Tự kiểm cuối chặng</h3>'+safe(c.exam)+'</article></details>').join('')}
function statusText(id){return latest(id)?'Mức '+latest(id).level+(due(id)?' · Cần ôn':''):(state.learning.includes(id)?'Đang học · ':'')+'Chưa tự kiểm'}
function day(d){
 const x=state.days[d]||{skills:[],minutes:null,note:''};
 modal('<h2>Nhật ký ngày học</h2><form id="dayform"><label>Ngày học<input required type="date" name="date" max="'+today()+'" value="'+d+'"></label><fieldset><legend>Kỹ năng đã học</legend>'+course.map(c=>'<details '+(c.skills.some(s=>x.skills.includes(s.id))?'open':'')+'><summary>'+safe(c.title)+'</summary>'+c.skills.map(s=>'<label><input type="checkbox" name="skills" value="'+s.id+'" '+(x.skills.includes(s.id)?'checked':'')+'> '+safe(s.name)+'</label>').join('')+'</details>').join('')+'</fieldset><label>Số phút học<input type="number" min="0" name="minutes" value="'+(x.minutes??'')+'"></label><label>Hôm nay mình tự làm được gì?<textarea name="note">'+safe(x.note)+'</textarea></label><button class="primary">Lưu nhật ký</button></form>');
 $('#dayform').date.onchange=e=>{if(e.target.value&&e.target.value<=today())day(e.target.value)};
 $('#dayform').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);if(change(data=>data.days[f.get('date')]={skills:f.getAll('skills'),minutes:f.get('minutes')===''?null:Number(f.get('minutes')),note:f.get('note')}))$('dialog').close()};
}
function check(id,index=-1){
 const s=skill(id),x=state.checks[index]||{date:today(),note:'',variant:''};
 modal('<small>TỰ KIỂM KỸ NĂNG</small><h2>'+safe(s.name)+'</h2><p>'+safe(s.test)+'</p><form id="assessment"><label>Ngày tự kiểm<input required type="date" name="date" max="'+today()+'" value="'+x.date+'"></label><fieldset><legend>Kết quả</legend>'+levels.map((l,i)=>'<label><input required type="radio" name="level" value="'+i+'" '+(x.level===i?'checked':'')+'> <b>Mức '+i+'</b> — '+l+'</label>').join('')+'</fieldset><label>Minh chứng<input name="note" value="'+safe(x.note)+'"></label><label>Bài biến thể đã giải (bắt buộc ở mức 3)<input name="variant" value="'+safe(x.variant)+'"></label><button class="primary">Lưu kết quả</button></form><h3>Lịch sử tự kiểm</h3>'+ (history(id).reverse().map(h=>'<p>'+display(h.date)+' · Mức '+h.level+' '+safe(h.note)+' '+safe(h.variant)+' '+button('Sửa','edit',state.checks.indexOf(h))+'</p>').join('')||'<p>Chưa tự kiểm</p>'));
 const form=$('#assessment');function eligible(){const radio=form.querySelector('[value="3"][type=radio]');radio.disabled=!state.checks.some((h,i)=>i!==index&&h.skill===id&&h.level===2&&dayNumber(form.date.value)-dayNumber(h.date)>=7);if(radio.disabled)radio.checked=false;form.variant.required=radio.checked}
 form.onchange=eligible;eligible();
 form.onsubmit=e=>{e.preventDefault();const item={skill:id,date:form.date.value,level:Number(form.level.value),note:form.note.value,variant:form.variant.value};if(change(data=>{if(index<0)data.checks.push(item);else data.checks[index]=item})){check(id);notify('Đã lưu kết quả tự kiểm.')}};
}
const filters=['Tất cả','Chưa học','Đang học','Cần ôn','Đã tự làm được'];
function progress(){
 const first=new Date(month+'-01T12:00:00'), n=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const diffs=skills.flatMap(s=>{const h=history(s.id),prev=h.filter(x=>x.date.slice(0,7)<month).at(-1),end=h.filter(x=>x.date.startsWith(month)).at(-1);return end&&prev?.level!==end.level?['<p>'+safe(s.name)+' · '+(prev?'Mức '+prev.level:'Mới tự kiểm')+' → mức '+end.level+'</p>']:[]});
 const subset=skills.filter(s=>{const id=s.id,level=latest(id)?.level;return [true,!state.learning.includes(id)&&level===undefined&&!Object.values(state.days).some(d=>d.skills.includes(id)),(state.learning.includes(id)||level!==undefined||Object.values(state.days).some(d=>d.skills.includes(id)))&&!(level>=2),due(id),level>=2][filters.indexOf(filter)]});
 return '<div class="eyebrow">SỔ TAY CÁ NHÂN</div><h1>Tiến bộ</h1><div class="stats">'+[[Object.keys(state.days).filter(d=>d.startsWith(month)).length,'Ngày học trong tháng'],[skills.filter(s=>latest(s.id)?.level>=2).length,'Kỹ năng hiện đạt mức 2+'],[skills.filter(s=>latest(s.id)?.level===3).length,'Kỹ năng hiện đạt mức 3']].map(([v,l])=>'<section class="card"><strong>'+v+'</strong><p>'+l+'</p></section>').join('')+'</div><div class="grid"><section class="card"><div class="heading"><h2>Lịch học</h2><input aria-label="Chọn tháng" id="month" type="month" value="'+month+'"></div><div class="calendar">'+['T2','T3','T4','T5','T6','T7','CN'].map(t=>'<small>'+t+'</small>').join('')+'<i></i>'.repeat((first.getDay()+6)%7)+Array.from({length:n},(_,i)=>{const d=month+'-'+String(i+1).padStart(2,'0');return '<button '+(d>today()?'disabled':'')+' data-action="day" data-id="'+d+'">'+(i+1)+(state.days[d]?' ✓':'')+'</button>'}).join('')+'</div></section><section class="card"><h2>So với đầu tháng</h2>'+(diffs.join('')||'<p>'+ (state.checks.some(x=>x.date.startsWith(month))?'Các mức tự kiểm giữ nguyên.':'Chưa có dữ liệu tự kiểm trong tháng.')+'</p>')+'</section></div><section class="card"><h2>Kỹ năng</h2><select aria-label="Lọc kỹ năng" id="filter">'+filters.map(f=>'<option '+(f===filter?'selected':'')+'>'+f+'</option>').join('')+'</select>'+ (subset.map(s=>'<article>'+button(safe(s.name),'check',s.id)+' · '+statusText(s.id)+'</article>').join('')||'<p>Chưa có kỹ năng phù hợp.</p>')+'</section>';
}
function render(){$('#main').innerHTML=({today:todayPage,road,progress})[page]();document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.page===page?'page':'false'));if($('#month'))$('#month').onchange=e=>{if(e.target.value){month=e.target.value;render()}};if($('#filter'))$('#filter').onchange=e=>{filter=e.target.value;render()}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const {page:p,action,id}=b.dataset;if(p){page=p;render();window.scrollTo(0,0)}if(action==='attend'&&change(data=>data.days[today()]??={skills:[],minutes:null,note:''}))notify('Đã điểm danh hôm nay.');if(action==='day')day(id);if(action==='check')check(id);if(action==='edit')check(state.checks[id].skill,Number(id));if(action==='learn'){openStage=course.findIndex(c=>c.skills.includes(skill(id)));change(data=>{if(!data.learning.includes(id))data.learning.push(id)})}});
$('#close').onclick=()=>$('dialog').close();
$('#export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='nhat-ky-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('#import').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(!validate(data))throw Error();if(confirm('Thay toàn bộ nhật ký hiện có bằng dữ liệu trong bản sao này?')){save(data);notify('Đã nhập bản sao JSON.')}}catch{notify('Không nhập được bản sao. Hãy kiểm tra định dạng JSON và dữ liệu nhật ký.')}finally{e.target.value=''}};
render();
