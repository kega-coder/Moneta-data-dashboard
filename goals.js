(()=>{
const el=id=>document.getElementById(id);
const R=n=>"R "+Math.round(n).toLocaleString("en-ZA");
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let goals=[];try{goals=JSON.parse(localStorage.getItem("moneta-goals"))||[]}catch(e){}
const save=()=>{try{localStorage.setItem("moneta-goals",JSON.stringify(goals))}catch(e){}};
function plan(g){
  const left=g.target-g.saved;
  if(left<=0)return"Goal reached";
  if(!g.date)return R(left)+" to go";
  const end=new Date(g.date+"T23:59:59"),now=new Date();
  if(end<now)return R(left)+" to go, target date has passed";
  const months=Math.max(1,(end.getFullYear()-now.getFullYear())*12+end.getMonth()-now.getMonth());
  return R(left)+" to go, about "+R(left/months)+" a month until "+end.toLocaleDateString("en-ZA",{month:"long",year:"numeric"});
}
function draw(){
  el("goalList").innerHTML=goals.map((g,i)=>{const pct=Math.min(100,g.saved/g.target*100);return`<div class="goal">
    <div class="goalrow"><strong>${esc(g.name)}</strong><span>${R(g.saved)} of ${R(g.target)} (${Math.floor(pct)}%)</span></div>
    <div class="track"><div class="fill" style="width:${pct}%"></div></div>
    <div class="sub">${plan(g)}</div>
    <form class="goalrow" data-i="${i}"><span><input type="number" step="0.01" required placeholder="Amount" aria-label="Amount to add to ${esc(g.name)}"> <button class="btn">Add money</button></span><button class="btn" type="button" data-del="${i}">Delete goal</button></form>
  </div>`}).join("")||'<div class="empty">No goals yet. Add your first one.</div>';
}
el("goalForm").onsubmit=e=>{e.preventDefault();goals.push({name:el("gName").value.trim(),target:+el("gTarget").value,date:el("gDate").value,saved:0});e.target.reset();save();draw()};
el("goalList").onsubmit=e=>{e.preventDefault();const g=goals[e.target.dataset.i];g.saved=Math.max(0,g.saved+Number(e.target.querySelector("input").value));save();draw()};
el("goalList").onclick=e=>{const b=e.target.closest("[data-del]");if(!b)return;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Confirm delete";return}goals.splice(b.dataset.del,1);save();draw()};
draw();
})();
