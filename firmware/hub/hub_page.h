// The hub's own page: the programs on the card that have a web page. {{...}} are filled in by hub_wifi.cpp.
#pragma once

static const char HUB_PAGE[] = R"PAGE(<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{{name}}</title>
<style>
body{margin:0;min-height:100vh;box-sizing:border-box;padding:32px 20px;background:#0f1b2d;color:#f6f4ee;font:600 18px system-ui,sans-serif;text-align:center}
h1{font-size:26px;margin:0 0 4px}p{color:#a9b4c4;margin:0 0 28px}
a{display:block;max-width:420px;margin:0 auto 14px;padding:20px;border-radius:18px;background:#d9b653;color:#0f1b2d;font-size:20px;text-decoration:none;overflow-wrap:anywhere}
a:focus-visible{outline:3px solid #f6f4ee;outline-offset:3px}
</style></head><body><h1>{{name}}</h1><p id="p"></p><div id="d"></div>
<script>
(async()=>{
const all=[];
for(let from=0;from!==undefined;){const r=await(await fetch('/pages?from='+from)).json();all.push(...r.slots);from=r.next}
const go=s=>'/p/'+encodeURIComponent(s.folder)+'/';
if(all.length===1)return location.replace(go(all[0]));
p.textContent=all.length?"{{choose}}":"{{none}}";
all.sort((a,b)=>a.slot-b.slot);
for(const s of all){const a=document.createElement('a');a.href=go(s);a.textContent=s.name;d.append(a)}
})()
</script></body></html>)PAGE";
