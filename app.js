const DEFAULT_BUDGETS={Housing:8500,Groceries:4500,Transport:3000,Utilities:1800,Insurance:1500,"Eating out":1200,Savings:3000,Health:1000,Education:1200,Other:1500};
const EXPENSE_CATS=Object.keys(DEFAULT_BUDGETS),$=id=>document.getElementById(id);
const money=n=>"R "+Math.round(Math.abs(n)).toLocaleString("en-ZA");
const localISO=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const shift=(m,k)=>{const [y,n]=m.split("-").map(Number);return new Date(Date.UTC(y,n-1+k,1)).toISOString().slice(0,7)};
const monthName=m=>new Date(m+"-15").toLocaleDateString("en-ZA",{month:"long",year:"numeric"});
const current=localISO().slice(0,7);
function demoData(){let tx=[];for(let k=-5;k<=0;k++){let m=shift(current,k);tx.push({id:crypto.randomUUID(),date:m+"-01",type:"Income",category:"Salary",description:"Monthly income",amount:28000});EXPENSE_CATS.forEach((c,i)=>{let day=String(Math.min(27,3+i*2)).padStart(2,"0");let date=m+"-"+day;if(date<=localISO())tx.push({id:crypto.randomUUID(),date,type:"Expense",category:c,description:c+" expenses",amount:Math.round(DEFAULT_BUDGETS[c]*(.35+((k+9)*(i+3)%7)*.07))})})}return{transactions:tx,budgets:{...DEFAULT_BUDGETS},demo:true}}
let state=demoData();try{const saved=JSON.parse(localStorage.getItem("moneta-data"));if(saved&&Array.isArray(saved.transactions)&&saved.budgets)state=saved}catch(e){}
let selected=current;
const save=()=>{try{localStorage.setItem("moneta-data",JSON.stringify(state))}catch(e){toast("Could not save in this browser.")}};
const monthTx=()=>state.transactions.filter(t=>t.date.startsWith(selected));
const totals=m=>{let a=state.transactions.filter(t=>t.date.startsWith(m));return{income:a.filter(t=>t.type==="Income").reduce((s,t)=>s+t.amount,0),expense:a.filter(t=>t.type==="Expense").reduce((s,t)=>s+t.amount,0)}};
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").classList.remove("show"),2300)}
function render(){
 const months=[...new Set([current,selected,...state.transactions.map(t=>t.date.slice(0,7))])].sort().reverse();
 $("month").innerHTML=months.map(m=>`<option value="${m}" ${m===selected?"selected":""}>${monthName(m)}</option>`).join("");
 $("monthCaption").textContent="Your financial snapshot for "+monthName(selected)+".";
 const {income,expense}=totals(selected),net=income-expense,rate=income?Math.max(0,net)/income*100:0;
 $("income").textContent=money(income);$("expenses").textContent=money(expense);$("net").textContent=(net<0?"−":"")+money(net);
 $("net").className="metric-value "+(net<0?"negative":"positive");
 $("rate").textContent=Math.round(rate)+"%";$("incomeFoot").textContent=state.demo?"Illustrative demo data":"Income recorded this month";
 $("expenseFoot").textContent=expense>income&&income>0?"Spending is higher than income":"Expenses recorded this month";
 $("netFoot").textContent=net<0?"You spent more than you received":"Income minus expenses";
 $("rateFoot").textContent=income?"Based on your net cash flow":"Add income to calculate your rate";
 renderBudgets();renderTransactions();renderInsights();drawChart();
}
function renderBudgets(){
 const spent={};monthTx().filter(t=>t.type==="Expense").forEach(t=>spent[t.category]=(spent[t.category]||0)+t.amount);
 $("budgetList").innerHTML=EXPENSE_CATS.map(c=>{let b=Number(state.budgets[c]||0),s=spent[c]||0,p=b?Math.min(100,s/b*100):(s?100:0),over=s>b&&b>0;return `<div class="budget-row"><div class="budget-info"><strong>${c}</strong><span class="${over?"negative":""}">${money(s)} / ${money(b)}</span></div><div class="track"><div class="fill ${over?"over":""}" style="width:${p}%"></div></div><div class="budget-bottom"><span>${b?Math.round(s/b*100)+"% of budget used": "No limit set"}</span><span>${over?"Over budget":money(Math.max(0,b-s))+" remaining"}</span></div></div>`}).join("");
}
function renderTransactions(){
 let q=$("search").value.toLowerCase(),f=$("typeFilter").value;
 let list=monthTx().filter(t=>(f==="all"||(f==="Expense"?t.type==="Expense":t.type===f))&&[t.description,t.category,t.type].join(" ").toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
 $("txBody").innerHTML=list.length?list.map(t=>`<tr><td><div class="desc">${escapeHTML(t.description)}</div><div class="tiny">${t.type}</div></td><td><span class="pill">${escapeHTML(t.category)}</span></td><td>${new Date(t.date+"T12:00:00").toLocaleDateString("en-ZA",{day:"2-digit",month:"short"})}</td><td class="right ${t.type==="Income"?"amount-in":"amount-out"}">${t.type==="Income"?"+":"−"}${money(t.amount)}</td><td class="right"><button class="delete" data-delete="${t.id}" aria-label="Delete ${escapeHTML(t.description)}">×</button></td></tr>`).join(""):`<tr><td colspan="5" class="empty">No matching transactions for this month.</td></tr>`;
}
function renderInsights(){
 const {income,expense}=totals(selected),tx=monthTx(),expenses=tx.filter(t=>t.type==="Expense"),byCat={};
 expenses.forEach(t=>byCat[t.category]=(byCat[t.category]||0)+t.amount);
 const top=Object.entries(byCat).sort((a,b)=>b[1]-a[1])[0],count=expenses.length,avg=count?expense/count:0;
 $("insights").innerHTML=`<div class="statline"><span>Transactions recorded</span><strong>${tx.length}</strong></div><div class="statline"><span>Average expense</span><strong>${money(avg)}</strong></div><div class="statline"><span>Highest spending category</span><strong>${top?escapeHTML(top[0]):"—"}</strong></div><div class="statline"><span>Budget categories exceeded</span><strong>${EXPENSE_CATS.filter(c=>(byCat[c]||0)>Number(state.budgets[c]||0)).length}</strong></div>`;
 $("tip").innerHTML=top?`<strong>Spending insight</strong>${escapeHTML(top[0])} is your largest expense category at ${money(top[1])}. ${income&&expense>income?"Your expenses are currently above your recorded income.":"Keep checking this category against your monthly limit."}`:`<strong>Smart money tip</strong>Add transactions to see a useful spending insight.`;
}
function drawChart(){
 const canvas=$("cashChart"),rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(300,rect.width)*dpr;canvas.height=225*dpr;
 const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);const w=canvas.width/dpr,h=225;
 const css=getComputedStyle(document.documentElement),muted=css.getPropertyValue("--muted"),line=css.getPropertyValue("--line"),accent=css.getPropertyValue("--accent"),orange=css.getPropertyValue("--orange");
 const vals=[-5,-4,-3,-2,-1,0].map(k=>({m:shift(selected,k),...totals(shift(selected,k))})),max=Math.max(1,...vals.flatMap(v=>[v.income,v.expense]));
 ctx.font="10px DM Sans";ctx.fillStyle=muted;ctx.strokeStyle=line;ctx.lineWidth=1;
 for(let j=0;j<4;j++){let y=18+j*48;ctx.beginPath();ctx.moveTo(34,y);ctx.lineTo(w-8,y);ctx.stroke();ctx.fillText(j===0?money(max):j===3?"R 0":"",2,y+4)}
 const group=(w-50)/6,barW=Math.min(17,group*.25);
 vals.forEach((v,i)=>{let x=39+i*group+group*.22;[[v.income,accent],[v.expense,orange]].forEach(([n,color],j)=>{let bh=n/max*135;ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x+j*(barW+4),163-bh,barW,bh,4);ctx.fill()});ctx.fillStyle=muted;ctx.textAlign="center";ctx.fillText(new Date(v.m+"-15").toLocaleDateString("en-ZA",{month:"short"}),x+barW+2,190)});ctx.textAlign="left";
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function openModal(){$("modal").classList.add("open");$("txDate").value=localISO();$("txAmount").focus()}
function closeModal(){$("modal").classList.remove("open")}
function fillCategories(){let type=$("txType").value;let cats=type==="Income"?["Salary","Allowance","Freelance","Gift","Other income"]:EXPENSE_CATS;$("txCategory").innerHTML=cats.map(c=>`<option>${c}</option>`).join("")}
$("addBtn").onclick=openModal;$("closeModal").onclick=closeModal;$("cancelModal").onclick=closeModal;$("modal").addEventListener("click",e=>{if(e.target===$("modal"))closeModal()});
$("txType").onchange=fillCategories;fillCategories();
$("txForm").onsubmit=e=>{e.preventDefault();let date=$("txDate").value,type=$("txType").value,category=$("txCategory").value,amount=Number($("txAmount").value),description=$("txDesc").value.trim();if(!date||!description||!Number.isFinite(amount)||amount<=0)return;state.transactions.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),date,type,category,amount,description});state.demo=false;selected=date.slice(0,7);save();closeModal();e.target.reset();fillCategories();render();toast("Transaction added successfully.")};
$("month").onchange=e=>{selected=e.target.value;render()};
$("search").oninput=renderTransactions;$("typeFilter").onchange=renderTransactions;
$("txBody").onclick=e=>{let b=e.target.closest("[data-delete]");if(!b)return;if(confirm("Delete this transaction?")){state.transactions=state.transactions.filter(t=>t.id!==b.dataset.delete);save();render();toast("Transaction deleted.")}};
const closeBudgets=()=>$("budgetModal").classList.remove("open");
$("editBudgets").onclick=()=>{$("budgetFields").innerHTML=EXPENSE_CATS.map((c,i)=>`<label class="field">${c} (R)<input type="number" min="0" step="0.01" required data-cat="${i}" value="${Number(state.budgets[c]||0)}"></label>`).join("");$("budgetModal").classList.add("open");$("budgetFields").querySelector("input").focus()};
$("closeBudgets").onclick=$("cancelBudgets").onclick=closeBudgets;
$("budgetModal").onclick=e=>{if(e.target===$("budgetModal"))closeBudgets()};
$("budgetForm").onsubmit=e=>{e.preventDefault();$("budgetFields").querySelectorAll("input").forEach(i=>state.budgets[EXPENSE_CATS[i.dataset.cat]]=Number(i.value));closeBudgets();save();render();toast("Budget limits updated.")};
$("exportBtn").onclick=()=>{let rows=[["Date","Type","Category","Description","Amount"],...state.transactions.filter(t=>t.date.startsWith(selected)).map(t=>[t.date,t.type,t.category,t.description,t.amount])];let csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");let blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="moneta-"+selected+".csv";a.click();URL.revokeObjectURL(url);toast("CSV export prepared.")};
$("themeBtn").onclick=()=>{let dark=document.documentElement.dataset.theme!=="dark";document.documentElement.dataset.theme=dark?"dark":"light";try{localStorage.setItem("moneta-theme",dark?"dark":"light")}catch(e){}drawChart()};
let theme=null;try{theme=localStorage.getItem("moneta-theme")}catch(e){}
if(theme)document.documentElement.dataset.theme=theme;
window.addEventListener("resize",drawChart);
render();
