(()=>{
const OWNER_EMAIL="kegaogetswemalapela@gmail.com,kegaogetswemalapela@icloud.com"; // enquiries go to these addresses
const el=id=>document.getElementById(id);
const get=(k,st=localStorage)=>{try{return st.getItem(k)}catch(e){return null}};
const put=(k,v,st=localStorage)=>{try{st.setItem(k,v);return true}catch(e){return false}};
let user=null;try{user=JSON.parse(get("moneta-user"))}catch(e){}
let signup=!user,resetAsked=false;
const app=document.querySelector(".app");
function show(open){
  el("auth").hidden=!open;app.inert=open;
  el("authTitle").textContent=signup?"Create your account":"Log in";
  el("authGo").textContent=signup?"Sign up":"Log in";
  el("authSwap").textContent=signup?"I already have an account":"Create a new account";
  el("authSwap").hidden=!user;el("authReset").hidden=signup;
  el("uName").hidden=!signup;el("uName").required=signup;
  el("uPass").autocomplete=signup?"new-password":"current-password";
  el("authMsg").textContent="";resetAsked=false;
}
const hash=async t=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,"0")).join("");
el("authForm").onsubmit=async e=>{
  e.preventDefault();
  const email=el("uEmail").value.trim().toLowerCase(),pass=el("uPass").value;
  if(!window.crypto||!crypto.subtle){el("authMsg").textContent="Open this page over https or in an up-to-date browser.";return}
  const h=await hash(email+":"+pass);
  if(signup){
    if(user&&!resetAsked){resetAsked=true;el("authMsg").textContent="This replaces the account on this browser. Select Sign up again to confirm.";return}
    user={name:el("uName").value.trim(),email,h};
    if(!put("moneta-user",JSON.stringify(user))){el("authMsg").textContent="This browser is blocking storage, so the account was not saved.";return}
  }else if(email!==user.email||h!==user.h){el("authMsg").textContent="Email or password is incorrect.";return}
  put("moneta-in","1",sessionStorage);el("uPass").value="";show(false);
};
el("authSwap").onclick=()=>{signup=!signup;show(true)};
el("authReset").onclick=()=>{signup=true;show(true);el("authMsg").textContent="Sign up again to set a new password. Your figures stay saved."};
el("logoutBtn").onclick=()=>{try{sessionStorage.removeItem("moneta-in")}catch(e){}signup=false;show(true)};
show(!(user&&get("moneta-in",sessionStorage)));
el("cookie").hidden=!!get("moneta-cookie");
el("cookieOk").onclick=()=>{put("moneta-cookie","1");el("cookie").hidden=true};
el("helpForm").onsubmit=e=>{
  e.preventDefault();
  if(!OWNER_EMAIL){el("helpStatus").textContent="Enquiries are not set up yet. Your message has not been sent.";return}
  location.href="mailto:"+OWNER_EMAIL+"?subject="+encodeURIComponent(el("hSubject").value)+"&body="+encodeURIComponent(el("hMsg").value+"\n\nFrom: "+el("hName").value);
  el("helpStatus").textContent="Your email app should open. Send the message there to finish.";
};
})();
