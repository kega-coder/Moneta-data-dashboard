(()=>{
const el=id=>document.getElementById(id),E=escapeHTML,sign=n=>(n<0?"−":"")+money(n);
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast("Could not save in this browser.")}};
state.recurring=state.recurring||[];
const due=(m,day)=>{const[y,n]=m.split("-").map(Number);return m+"-"+String(Math.min(day,new Date(y,n,0).getDate())).padStart(2,"0")};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);
function post(){let added=0;state.recurring.forEach(r=>{while(due(r.next,r.day)<=localISO()){state.transactions.push({id:newId(),date:due(r.next,r.day),type:r.type,category:r.category,description:r.description,amount:r.amount});r.next=shift(r.next,1);added++}});if(added)save()}
const byCat=m=>state.transactions.filter(t=>t.type==="Expense"&&t.date.startsWith(m)).reduce((o,t)=>(o[t.category]=(o[t.category]||0)+t.amount,o),{});

function analytics(){
  const now=byCat(selected),before=byCat(shift(selected,-1)),{income,expense}=totals(selected);
  const day=+localISO().slice(8),[y,n]=selected.split("-").map(Number),days=selected===current?day:new Date(y,n,0).getDate();
  const stat=(a,b)=>`<div class="statline"><span>${a}</span><strong>${b}</strong></div>`;
  el("anStats").innerHTML=stat("Average spending per day",money(expense/days))+stat("Compared with the month before",sign(expense-totals(shift(selected,-1)).expense))+stat("Share of income spent",income?Math.round(expense/income*100)+"%":"No income recorded");
  el("anCats").innerHTML=Object.entries(now).sort((a,b)=>b[1]-a[1]).map(([c,v])=>{const d=v-(before[c]||0);return`<div class="budget-row"><div class="budget-info"><strong>${E(c)}</strong><span>${money(v)}, ${Math.round(v/expense*100)}% (${d>0?"+":""}${sign(d)})</span></div><div class="track"><div class="fill" style="width:${v/expense*100}%"></div></div></div>`}).join("")||'<div class="empty">No expenses this month.</div>';
}
function alerts(){
  const out=[],spent=byCat(current),{income,expense}=totals(current);
  EXPENSE_CATS.forEach(c=>{const b=+state.budgets[c]||0,v=spent[c]||0;if(!b||c==="Savings")return;if(v>b)out.push([1,`${c} is ${money(v-b)} over budget this month.`]);else if(v>=b*.8)out.push([0,`${c} has used ${Math.round(v/b*100)}% of its budget.`])});
  if(expense>income)out.push([1,"This month’s expenses are higher than the income recorded."]);
  const week=new Date();week.setDate(week.getDate()+7);
  state.recurring.forEach(r=>{if(r.type==="Expense"&&new Date(due(r.next,r.day))<=week)out.push([0,`${r.description}: ${money(r.amount)} is due on ${due(r.next,r.day)}.`])});
  read("moneta-goals",[]).forEach(g=>{if(g.date&&g.date<localISO()&&g.saved<g.target)out.push([1,`Your goal “${g.name}” is past its target date.`])});
  el("alerts").innerHTML=read("moneta-alerts",true)?out.map(([bad,m])=>`<div class="alert${bad?" bad":""}">${E(m)}</div>`).join(""):"";
}
const recurring=()=>el("recList").innerHTML=state.recurring.map((r,i)=>`<div class="statline" style="align-items:center;padding:7px 0"><span>${E(r.description)}, ${E(r.category)}. Next: ${due(r.next,r.day)}</span><strong>${r.type==="Income"?"+":"−"}${money(r.amount)} <button class="delete" type="button" data-i="${i}" aria-label="Remove">✕</button></strong></div>`).join("")||'<div class="empty">No recurring payments yet.</div>';
const rows=()=>{const k=+el("repPeriod").value;return Array.from({length:k},(_,i)=>{const m=shift(selected,i-k+1),t=totals(m);return[monthName(m),t.income,t.expense,t.income-t.expense]})};
function report(){
  const r=rows(),sum=i=>r.reduce((a,x)=>a+x[i],0);
  el("reportBody").innerHTML=`<table><tr><th>Month</th><th class="right">Income</th><th class="right">Expenses</th><th class="right">Net</th></tr>${[...r,["Total",sum(1),sum(2),sum(3)]].map(x=>`<tr><td>${x[0]}</td>${x.slice(1).map(v=>`<td class="right">${sign(v)}</td>`).join("")}</tr>`).join("")}</table>`;
}
const extras=()=>{analytics();alerts();recurring();report()};
const base=render;render=()=>{base();extras()};

const cats=()=>el("rCat").innerHTML=(el("rType").value==="Income"?["Salary","Allowance","Freelance","Gift","Other income"]:EXPENSE_CATS).map(c=>`<option>${c}</option>`).join("");
el("rType").onchange=cats;cats();el("rDate").min=current+"-01";
el("recForm").onsubmit=e=>{e.preventDefault();const d=el("rDate").value;state.recurring.push({type:el("rType").value,category:el("rCat").value,description:el("rDesc").value.trim(),amount:+el("rAmt").value,day:+d.slice(8),next:d.slice(0,7)});e.target.reset();cats();post();save();render()};
el("recList").onclick=e=>{const b=e.target.closest("[data-i]");if(!b||!confirm("Remove this recurring payment? Transactions already added will stay."))return;state.recurring.splice(b.dataset.i,1);save();render()};
el("repPeriod").onchange=report;el("repPrint").onclick=()=>window.print();
const download=(name,text,type)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
el("repCsv").onclick=()=>download("moneta-report.csv",[["Month","Income","Expenses","Net"],...rows()].map(r=>r.map(v=>`"${v}"`).join(",")).join("\n"),"text/csv");

const profile=()=>{const u=read("moneta-user",null);el("pName").value=u?u.name:"";el("pEmail").textContent=u?"Signed up as "+u.email:""};
profile();el("authForm").addEventListener("submit",()=>setTimeout(profile,300));
el("profForm").onsubmit=async e=>{
  e.preventDefault();const u=read("moneta-user",null);if(!u)return;
  u.name=el("pName").value.trim();const pw=el("pNew").value;
  if(pw){const hash=async t=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,"0")).join("");
    if(await hash(u.email+":"+el("pOld").value)!==u.h){toast("Current password is incorrect.");return}u.h=await hash(u.email+":"+pw)}
  write("moneta-user",u);toast("Profile saved.");setTimeout(()=>location.reload(),800);
};
el("alertsOn").checked=read("moneta-alerts",true);el("alertsOn").onchange=e=>{write("moneta-alerts",e.target.checked);alerts()};
el("backup").onclick=()=>download("moneta-backup.json",JSON.stringify({data:state,goals:read("moneta-goals",[])}),"application/json");
el("restore").onchange=async e=>{
  try{const b=JSON.parse(await e.target.files[0].text()),d=b.data,date=/^\d{4}-\d{2}-\d{2}$/,type=t=>t==="Income"?"Income":"Expense";
    const transactions=d.transactions.filter(t=>date.test(t.date)&&t.amount>0).map(t=>({id:newId(),date:t.date,type:type(t.type),category:String(t.category),description:String(t.description),amount:+t.amount}));
    const rec=(d.recurring||[]).filter(r=>/^\d{4}-\d{2}$/.test(r.next)&&r.amount>0).map(r=>({type:type(r.type),category:String(r.category),description:String(r.description),amount:+r.amount,day:+r.day||1,next:r.next}));
    if(!confirm("Replace your current data with this backup?"))return;
    write("moneta-data",{...d,transactions,recurring:rec});write("moneta-goals",(b.goals||[]).map(g=>({name:String(g.name),target:+g.target||1,saved:+g.saved||0,date:date.test(g.date)?g.date:""})));location.reload();
  }catch(err){toast("That file is not a Moneta backup.")}
};
el("fresh").onclick=()=>{if(!confirm("Delete all transactions and recurring payments?"))return;state.transactions=[];state.recurring=[];state.demo=false;save();render()};
["submit","click"].forEach(v=>el("goals").addEventListener(v,()=>alerts()));
post();render();
})();
