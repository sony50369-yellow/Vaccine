
function daysFromAgeInput(){
  const y = parseInt(document.getElementById('ageYears').value || '0',10);
  const m = parseInt(document.getElementById('ageMonths').value || '0',10);
  return (y*365) + Math.round(m*30.4375);
}
function fmtDate(d){ const z=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`}
function addDays(dateStr,days){ const d=new Date(dateStr); d.setDate(d.getDate()+days); return fmtDate(d) }

function vaccineRow(v){
  const live = (v.type==='live');
  const badges = [`<span class="badge">${live?'เชื้อเป็น':'เชื้อตาย/ซับยูนิต'}</span>`, `<span class="badge">${v.route}</span>`].join(' ');
  const intervals = v.series.length ? v.series.map(d=>`${d} วัน`).join(' → ') : 'ครั้งเดียว';
  return `
  <div class="vax" data-id="${v.id}" data-type="${v.type}">
    <div class="vax-head">
      <input type="checkbox" class="pick" aria-label="เลือกฉีดวันนี้: ${v.name_th}">
      <div>
        <div><b>${v.name_th}</b> ${badges}</div>
        <div class="small">${v.tooltip}</div>
      </div>
    </div>
    <div class="vax-actions">
      <span class="kpill tooltip" title="ปริมาณต่อเข็ม">${v.dose_ml??'-'} mL</span>
      <span class="kpill tooltip" title="ช่วงห่างเข็ม">${intervals}</span>
      <span class="kpill tooltip" title="Contraindications">${(v.contra?.pregnancy?'ห้ามในตั้งครรภ์; ':'')+(v.contra?.immunodef?'หลีกเลี่ยงในภูมิคุ้มกันบกพร่อง':'') || '—'}</span>
      <span class="kpill tooltip" title="ปรับตามตับ">${v.hepatic}</span>
      <span class="kpill tooltip" title="ปรับตามไต">${v.renal}</span>
      <span class="kpill tooltip" title="โค้ดยา/ราคา (แก้ไขภายหลัง)">${v.code||'-'} / ${v.price||'-'}</span>
    </div>
    <div class="vax-body small">
      <b>หมายเหตุ:</b> ${v.notes||'—'}
    </div>
  </div>`;
}

function renderList(){
  const ageDays = daysFromAgeInput();
  const sex = document.getElementById('sex').value;
  const preg = document.getElementById('pregnant').checked;
  const immuno = document.getElementById('immuno').checked;

  const eligible = window.VACCINES.filter(v=>{
    if (typeof v.minAge==='number' && ageDays < v.minAge) return false;
    if (typeof v.maxAge==='number' && ageDays > v.maxAge) return false;
    if (sex==='หญิง' && preg && v.type==='live') return false;
    if (immuno && v.type==='live') return false;
    return true;
  });

  const list = document.getElementById('vaccineList');
  if (!eligible.length){ list.innerHTML = '<div class="empty">ไม่พบวัคซีนที่อยู่ในช่วงอายุ</div>'; return; }
  list.innerHTML = eligible.map(vaccineRow).join('');

  list.querySelectorAll('.pick').forEach(cb=>{
    cb.addEventListener('change', updateSelectionSummary);
  });
  updateSelectionSummary();
}

function updateSelectionSummary(){
  const serviceDate = document.getElementById('serviceDate').value;
  const picks = Array.from(document.querySelectorAll('.vax .pick:checked')).map(cb=>cb.closest('.vax'));
  const box = document.getElementById('selectionSummary');
  if (!picks.length){ box.classList.add('empty'); box.innerHTML='ยังไม่ได้เลือกวัคซีน'; document.getElementById('compatInfo').innerHTML='ยังไม่มีการเลือกวัคซีน'; return; }
  box.classList.remove('empty');

  const rows = picks.map(div=>{
    const id = div.dataset.id;
    const v = window.VACCINES.find(x=>x.id===id);
    let next = v.series && v.series.length ? addDays(serviceDate, v.series[0]) : '—';
    const live = (v.type==='live');
    return `<tr>
      <td>${v.name_th}</td>
      <td class="small">${live?'เชื้อเป็น':'เชื้อตาย/ซับยูนิต'}</td>
      <td>${serviceDate}</td>
      <td>${next}</td>
      <td class="small">${v.tooltip}</td>
    </tr>`;
  }).join('');

  box.innerHTML = `<table class="table">
    <thead><tr><th>วัคซีน</th><th>ชนิด</th><th>วันที่ฉีด</th><th>วันนัดถัดไป</th><th>หมายเหตุ</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;

  const types = picks.map(div=>window.VACCINES.find(x=>x.id===div.dataset.id).type);
  const liveCount = types.filter(t=>t==='live').length;
  const compatBox = document.getElementById('compatInfo');
  if (liveCount <= 1){
    compatBox.innerHTML = `<span class="ok">วัคซีนที่เลือกสามารถให้ร่วมกันได้</span> (ไม่มีคู่เชื้อเป็นพร้อมกัน)`;
  }else{
    compatBox.innerHTML = `<span class="ok">วัคซีนเชื้อเป็นสามารถฉีดวันเดียวกันได้</span>; ถ้าไม่ฉีดวันเดียวกันให้เว้นอย่างน้อย <b>${window.LIVE_MIN_GAP} วัน</b>.`;
  }
}

document.getElementById('calcBtn').addEventListener('click', renderList);
document.getElementById('printBtn').addEventListener('click', ()=>window.print());
renderList();
