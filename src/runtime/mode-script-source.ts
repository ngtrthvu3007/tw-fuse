// Inlined into every page's <head>, so it is written short by hand; same steps as mode-store.ts
export const modeScriptSource = (attributes: readonly string[]) => `(function(){try{
var s=null;try{s=localStorage.getItem('tw-fuse-mode')}catch(e){}
var m=s==='light'||s==='dark'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
var r=document.documentElement;r.dataset.mode=m;${attributes.map(attribute => `r.setAttribute(${JSON.stringify(attribute)},m);`).join('')}
r.classList.toggle('dark',m==='dark');r.style.colorScheme=m;
}catch(e){}})()`
