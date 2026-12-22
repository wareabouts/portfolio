'use strict';

// Store only part identifiers. The list works without storage, including on paper.
const boxes=[...document.querySelectorAll('.kit input')];
const storageKey='thimble.parts.oled.v1';
const count=document.getElementById('count');
const progress=document.getElementById('have');
const failed=document.getElementById('save-failed');
const tip=document.getElementById('storage-tip');
progress.max=boxes.length;
function refresh(){
  const checked=boxes.filter(box=>box.checked).map(box=>box.value);
  progress.value=checked.length;
  count.textContent=checked.length+' of '+boxes.length+' collected';
  return checked;
}
function saveChecks(){
  const checked=refresh();
  try{
    localStorage.setItem(storageKey, JSON.stringify(checked));
    failed.hidden=true;
    tip.textContent='Saved on this browser.';
  }catch{
    failed.hidden=false;
    tip.textContent='Changes are only on this page.';
  }
}
try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(Array.isArray(saved))for(const box of boxes)box.checked=saved.includes(box.value);
}catch{
  failed.hidden=false;
}
refresh();
document.getElementById('tally').hidden=false;
document.querySelector('.kit').addEventListener('change',saveChecks);
document.getElementById('retry-list').onclick=saveChecks;
const printButton=document.getElementById('print-list');
printButton.hidden=false;
printButton.onclick=()=>window.print();

// Plain links still open the selected circuit if the embedded view is unavailable.
const viewer=document.getElementById('viewer');
const full=document.getElementById('full');
for(const link of document.querySelectorAll('.trace')){
  link.addEventListener('click',e=>{
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button!==0)return;
    const page=viewer.contentDocument;
    if(!page?.getElementById('model') || !page.getElementById('fail')?.hidden)return;
    e.preventDefault();
    const url=new URL(link.href);
    const same=url.hash===page.location.hash;
    if(same)viewer.contentWindow.dispatchEvent(new Event('hashchange'));
    else viewer.contentWindow.location.replace(url.href);
    full.href=link.href;
    viewer.scrollIntoView({block:'center'});
    viewer.focus({preventScroll:true});
    const back=document.getElementById('back-step');
    back.hidden=false;
    const step=link.closest('li');
    back.textContent='← Back to step '+([...step.parentElement.children].indexOf(step)+1);
    back.onclick=()=>{
      step.scrollIntoView({block:'center'});
      link.focus({preventScroll:true});
      back.hidden=true;
    };
  });
}
