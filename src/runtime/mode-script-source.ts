// Inlined into every page's <head>, so it is written short by hand; same steps as mode-store.ts
export const modeScriptSource = (
  attributes: readonly string[],
  defaultMode = 'system',
) => `(function(){try{
var s=null;try{s=localStorage.getItem('tw-fuse-mode')}catch(e){}
var c=s==='light'||s==='dark'||s==='system'?s:${JSON.stringify(defaultMode)};
var m=c==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):c;
var r=document.documentElement;r.dataset.mode=m;${attributes.map(attribute => `r.setAttribute(${JSON.stringify(attribute)},m);`).join('')}
r.classList.toggle('dark',m==='dark');r.classList.toggle('light',m==='light');r.style.colorScheme=m;
}catch(e){}})()`
