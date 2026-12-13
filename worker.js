
// babi AI — Cloudflare Worker
// Required binding: Workers AI named AI.
const MODEL = "@cf/google/gemma-4-26b-a4b-it";

const PAGE = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>babi — One AI. Endless Possibilities.</title>
<style>
:root{--bg:#080912;--line:#252b43;--text:#f4f5ff;--muted:#9299b5;--blue:#4c8dff;--purple:#9b63ff}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 80% 0%,#20204b 0,transparent 38%),var(--bg);color:var(--text);font-family:system-ui,sans-serif;min-height:100vh}
.app{max-width:980px;margin:auto;min-height:100vh;display:flex;flex-direction:column;padding:20px}
header{display:flex;align-items:center;justify-content:space-between;padding:8px 4px 22px;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:12px}
.logo{width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,var(--blue),var(--purple));display:grid;place-items:center;font-size:25px;font-weight:800}
.brandname{font-size:25px;font-weight:800}
.tag{font-size:9px;letter-spacing:2px;color:#a9b3d7}
.status{font-size:12px;color:#a9e6bd;border:1px solid #285c42;background:#14291e;padding:7px 11px;border-radius:30px}
main{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:760px;width:100%;margin:0 auto;padding:36px 0}
.welcome{text-align:center;margin:0 auto 28px}
.eyebrow{font-size:11px;letter-spacing:3px;color:#9d9fff}
.welcome h1{font-size:clamp(30px,6vw,48px);margin:12px 0 8px}
.gradient{background:linear-gradient(90deg,#68a7ff,#b38aff);-webkit-background-clip:text;background-clip:text;color:transparent}
.welcome p{color:var(--muted)}
.suggestions{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:22px}
.suggestion{background:#111528;border:1px solid var(--line);color:#dce2ff;text-align:right;padding:14px;border-radius:15px;cursor:pointer;font:inherit}
.suggestion small{display:block;color:var(--muted);margin-top:4px}
.chat{display:flex;flex-direction:column;gap:14px;margin-bottom:18px}
.message{max-width:85%;padding:13px 16px;border-radius:17px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.user{align-self:flex-start;background:linear-gradient(135deg,#285bb3,#5943a4)}
.bot{align-self:flex-end;background:#151a2d;border:1px solid var(--line)}
.error{border-color:#74404a;color:#ffbdc6}
.composer{background:#111528;border:1px solid #303752;border-radius:20px;padding:12px}
.composer textarea{width:100%;min-height:58px;max-height:160px;background:transparent;border:0;outline:0;color:white;font:inherit;font-size:16px;padding:7px}
.tools{display:flex;justify-content:flex-end}
.send{background:linear-gradient(110deg,var(--blue),var(--purple));border:0;color:white;font-weight:700;border-radius:12px;padding:10px 18px;cursor:pointer}
.send:disabled{opacity:.45}
.hint,footer{font-size:11px;color:#707895;text-align:center;padding:18px 0 4px}
@media(max-width:560px){.app{padding:14px}.suggestions{grid-template-columns:1fr}.message{max-width:94%}}
</style>
</head>
<body>
<div class="app">
<header>
<div class="brand">
<div class="logo">b</div>
<div>
<div class="brandname">babi</div>
<div class="tag">ONE AI. ENDLESS POSSIBILITIES.</div>
</div>
</div>
<div class="status">● מחובר לשרת babi</div>
</header>
<main>
<section class="welcome" id="welcome">
<div class="eyebrow">INTELLIGENCE, REIMAGINED</div>
<h1>היי, אני <span class="gradient">babi</span></h1>
<p>מה תרצה ליצור, ללמוד או לגלות היום?</p>
</section>
<section class="suggestions" id="suggestions">
<button class="suggestion" data-prompt="תעזור לי ללמוד נושא חדש">✦ ללמוד משהו חדש<small>הסברים פשוטים וברורים</small></button>
<button class="suggestion" data-prompt="תן לי רעיון יצירתי לפרויקט">✧ לחשוב ביצירתיות<small>רעיונות ותכנון פרויקטים</small></button>
<button class="suggestion" data-prompt="עזור לי לכתוב הודעה טובה">⌁ לכתוב ולנסח<small>הודעות, טקסטים ורעיונות</small></button>
<button class="suggestion" data-prompt="בוא נפתור בעיה צעד אחר צעד">◎ לפתור בעיה<small>מפרקים כל אתגר לשלבים</small></button>
</section>
<section class="chat" id="chat"></section>
<div class="composer">
<textarea id="prompt" placeholder="כתוב ל-babi כל דבר..." rows="2"></textarea>
<div class="tools"><button class="send" id="send">שליחה ↑</button></div>
</div>
<div class="hint">babi · One AI. Endless Possibilities.</div>
</main>
<footer>© 2026 babi · One AI. Endless Possibilities.</footer>
</div>
<script>
const chat=document.getElementById('chat'),input=document.getElementById('prompt'),send=document.getElementById('send');
function addMessage(text,who,isError=false){
const el=document.createElement('div');
el.className='message '+who+(isError?' error':'');
el.textContent=text;
chat.appendChild(el);
el.scrollIntoView({behavior:'smooth',block:'nearest'});
return el;
}
async function submit(text=input.value.trim()){
if(!text||send.disabled)return;
document.getElementById('welcome').style.display='none';
document.getElementById('suggestions').style.display='none';
addMessage(text,'user');
input.value='';
send.disabled=true;
send.textContent='חושב…';
const pending=addMessage('babi חושב…','bot');
try{
const response=await fetch('/chat',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({message:text})
});
const data=await response.json();
if(!response.ok)throw new Error(data.error||'שגיאה בחיבור לשרת');
pending.textContent=data.answer||'לא התקבלה תשובה מהשרת.';
}catch(err){
pending.textContent='לא הצלחתי להתחבר: '+err.message;
pending.classList.add('error');
}finally{
send.disabled=false;
send.textContent='שליחה ↑';
input.focus();
}
}
send.addEventListener('click',()=>submit());
input.addEventListener('keydown',e=>{
if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit();}
});
document.querySelectorAll('.suggestion').forEach(b=>
b.addEventListener('click',()=>submit(b.dataset.prompt))
);
</script>
</body>
</html>`;

function json(data,status=200){
return new Response(JSON.stringify(data),{
status,
headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}
});
}

export default {
async fetch(request,env){
const url=new URL(request.url);

if(request.method==="GET"&&(url.pathname==="/"||url.pathname==="/index.html")){
return new Response(PAGE,{
headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}
});
}

if(request.method==="OPTIONS")return new Response(null,{status:204});

if(request.method!=="POST"||url.pathname!=="/chat")
return json({error:"Not found"},404);

if(!env.AI||typeof env.AI.run!=="function")
return json({error:"Workers AI binding is missing. Add a binding named AI."},503);

let body;
try{body=await request.json();}
catch{return json({error:"Request body must be valid JSON."},400);}

const message=typeof body.message==="string"?body.message.trim():"";
if(!message)return json({error:"Please enter a message."},400);
if(message.length>8000)return json({error:"Message is too long."},413);

try{
const result=await env.AI.run(MODEL,{
messages:[
{role:"system",content:"You are babi, a helpful, clear, friendly multilingual AI assistant. Reply in the language used by the user."},
{role:"user",content:message}
]
});

const answer=result?.response||result?.result?.response||result?.output_text||"";
if(typeof answer!=="string"||!answer.trim())
return json({error:"The AI model returned an empty response."},502);

return json({answer:answer.trim()});
}catch(error){
return json({
error:"Workers AI request failed. Check the AI binding, model availability, and account limits.",
detail:String(error?.message||error).slice(0,500)
},502);
}
}
};
