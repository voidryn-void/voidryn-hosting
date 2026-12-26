(() => {
  const cfg = window.VOIDRYN_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const hasConfig = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_PROJECT") &&
                    cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_") &&
                    window.supabase;
  let client = null, tab = "login", projects = [];
  const toast = (msg) => { $("toast").textContent = msg; $("toast").classList.add("show"); setTimeout(()=>$("toast").classList.remove("show"),2600); };
  const apiBase = (cfg.API_BASE_URL || "").replace(/\/$/,"");

  function setStatus(text, ok=false){ $("connection").innerHTML = `<i style="background:${ok?'#59f58b':'#e6b64e'}"></i> ${text}`; }
  function showAuth(){ $("authView").classList.remove("hidden"); $("appView").classList.add("hidden"); $("logoutBtn").classList.add("hidden"); }
  function showApp(user){ $("authView").classList.add("hidden"); $("appView").classList.remove("hidden"); $("logoutBtn").classList.remove("hidden"); $("userEmail").textContent = user.email || "ACCOUNT"; }

  async function api(path, options={}) {
    const {data:{session}} = await client.auth.getSession();
    const res = await fetch(`${apiBase}${path}`, {
      ...options, headers: { "Content-Type":"application/json", "Authorization":`Bearer ${session.access_token}`, ...(options.headers||{}) }
    });
    const body = await res.json().catch(()=>({error:"Invalid API response"}));
    if(!res.ok) throw new Error(body.error || `API error ${res.status}`);
    return body;
  }
  async function loadProjects(){
    try {
      const result = await api("/api/projects");
      projects = result.projects || [];
      renderProjects();
    } catch(e) { toast(e.message); }
  }
  function renderProjects(){
    $("projectCount").textContent = projects.length;
    $("websiteCount").textContent = projects.filter(p=>p.project_type==="website").length;
    $("runtimeCount").textContent = projects.filter(p=>p.project_type!=="website").length;
    $("emptyState").classList.toggle("hidden",projects.length>0);
    $("projectList").innerHTML = projects.map(p=>{
      const repo = safeUrl(p.repo_url), live = safeUrl(p.live_url);
      return `<article class="project-card panel">
        <div class="project-top"><div><h3>${escapeHtml(p.name)}</h3><span class="project-type">${escapeHtml(p.project_type)}</span></div><span class="pill">${p.project_type==="website"?"TRACKED":"RUNTIME NEEDED"}</span></div>
        <p>Created ${new Date(p.created_at).toLocaleDateString()}</p>
        <div class="project-links">${repo?`<a href="${repo}" target="_blank" rel="noopener">GITHUB REPO ↗</a>`:""}${live?`<a href="${live}" target="_blank" rel="noopener">LIVE SITE ↗</a>`:""}<button data-delete="${p.id}">DELETE</button></div>
      </article>`;
    }).join("");
    $("projectList").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",async()=>{
      if(!confirm("Delete this project record? This does not delete the GitHub repository or hosted app.")) return;
      try{await api(`/api/projects/${b.dataset.delete}`,{method:"DELETE"});toast("Project record deleted");loadProjects();}catch(e){toast(e.message);}
    }));
  }
  function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function safeUrl(value){try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.href:null;}catch{return null;}}

  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
    tab=b.dataset.tab;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
    $("authSubmit").innerHTML=tab==="login"?'Sign in <span>→</span>':'Create account <span>→</span>';
    $("password").autocomplete=tab==="login"?"current-password":"new-password";
  }));
  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault(); if(!client){toast("Add Supabase settings in public/config.js first.");return;}
    $("authSubmit").disabled=true;
    try{
      const email=$("email").value.trim(),password=$("password").value;
      const result=tab==="login"?await client.auth.signInWithPassword({email,password}):await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
      if(result.error) throw result.error;
      if(tab==="signup"&&!result.data.session){$("authMessage").textContent="Check your email to confirm your account, then sign in.";toast("Confirmation email sent");}
      else toast(tab==="login"?"Signed in":"Account created");
    }catch(err){toast(err.message||"Authentication failed");}
    finally{$("authSubmit").disabled=false;}
  });
  $("logoutBtn").addEventListener("click",async()=>{await client.auth.signOut();showAuth();});
  function openDialog(){ $("projectDialog").showModal(); }
  $("newProjectBtn").addEventListener("click",openDialog); $("emptyCreate").addEventListener("click",openDialog);
  $("closeDialog").addEventListener("click",()=>$("projectDialog").close());
  $("cancelDialog").addEventListener("click",()=>$("projectDialog").close());
  $("refreshBtn").addEventListener("click",loadProjects);
  $("projectForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const payload={name:$("projectName").value.trim(),project_type:$("projectType").value,repo_url:$("repoUrl").value.trim()||null,live_url:$("liveUrl").value.trim()||null};
    try{await api("/api/projects",{method:"POST",body:JSON.stringify(payload)});$("projectDialog").close();$("projectForm").reset();toast("Project created");loadProjects();}
    catch(err){toast(err.message);}
  });

  if(!hasConfig){setStatus("SETUP REQUIRED");showAuth();$("authMessage").textContent="Set your Supabase URL, anon key and Worker API URL in public/config.js.";return;}
  client=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  setStatus("SUPABASE READY",true);
  client.auth.onAuthStateChange((_event,session)=>{if(session){showApp(session.user);loadProjects();}else showAuth();});
  client.auth.getSession().then(({data:{session}})=>{if(session){showApp(session.user);loadProjects();}else showAuth();});
})();
