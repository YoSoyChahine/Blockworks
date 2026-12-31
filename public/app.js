const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const root=document.documentElement;
if(get('theme')) root.dataset.theme=get('theme');
addEventListener('DOMContentLoaded',()=>{
  document.getElementById('theme').onclick=()=>{
    const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme=dark?'light':'dark'; set('theme',root.dataset.theme);
  };
  const bar=document.getElementById('cookies');
  bar.hidden=!!get('cookies');
  bar.querySelector('button').onclick=()=>{set('cookies','1');bar.hidden=true};
  document.querySelectorAll('[data-confirm]').forEach(f=>f.onsubmit=ev=>{if(!confirm(f.dataset.confirm))ev.preventDefault()});
});
