/* ---------------- TRANSLATIONS ---------------- */
const TRANSLATIONS = {
  en: {
    siteTitle: "CommunityFix",
    siteTag: "Report — Track — Resolve",
    heroTitle: "Make your neighborhood better — one report at a time",
    heroDesc: "Fast, clear reporting helps local authorities prioritize fixes."
  },
  fr: {
    siteTitle: "CommunityFix",
    siteTag: "Signaler — Suivre — Résoudre",
    heroTitle: "Améliorez votre quartier — un signalement à la fois",
    heroDesc: "Des signalements clairs aident les autorités à prioriser les réparations."
  },
  rw: {
    siteTitle: "CommunityFix",
    siteTag: "Tumenyeshe — Dukurikirane — Dukemure",
    heroTitle: "Tunganyirize akarere kawe — ikibazo kimwe kuri ubu",
    heroDesc: "Gutangaza ibibazo neza bifasha inzego guhitamo ibyo gukemura mbere."
  }
};

/* ---------------- HELPERS ---------------- */
const $ = id => document.getElementById(id);
const loadArr = k => JSON.parse(localStorage.getItem(k) || "[]");
const saveArr = (k,v) => localStorage.setItem(k, JSON.stringify(v));
const saveObj = (k,v) => localStorage.setItem(k, JSON.stringify(v));
const loadObj = k => JSON.parse(localStorage.getItem(k) || "null");
const toast = (msg, t = 2000) => {
  let el = document.querySelector(".toast");
  if(!el){ el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
  el.textContent = msg; el.classList.remove("hidden");
  setTimeout(()=> el.classList.add("hidden"), t);
};
const escapeHtml = s => s ? String(s).replace(/[&<>"'`]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[c])) : '';

/* ---------------- DEFAULT DATA ---------------- */
if(!localStorage.getItem("cf_users")) saveArr("cf_users", []);
if(!localStorage.getItem("cf_companies")) saveArr("cf_companies", [
  { company: "MTN Rwanda", category:"Telecom", status:"Active"},
  { company: "Airtel Rwanda", category:"Telecom", status:"Active"},
  { company: "WASAC", category:"Water Supply", status:"Active"},
  { company: "REG - EUCL", category:"Electricity", status:"Active"},
  { company: "Rwanda Revenue Authority", category:"Government", status:"Active"},
  { company: "Irembo", category:"E-Government Services", status:"Active"}
]);
if(!localStorage.getItem("cf_reports")) saveArr("cf_reports", []);

/* ---------------- LANGUAGE ---------------- */
function fillLangSelect(){
  document.querySelectorAll("#langSelect").forEach(sel=>{
    sel.innerHTML = "";
    [["en","English"],["fr","Français"],["rw","Kinyarwanda"]].forEach(([code,label])=>{
      const o = document.createElement("option"); o.value = code; o.textContent = label; sel.appendChild(o);
    });
    const saved = localStorage.getItem("cf_lang") || (navigator.language || "en").slice(0,2);
    sel.value = ["en","fr","rw"].includes(saved) ? saved : "en";
    sel.addEventListener("change", e => { localStorage.setItem("cf_lang", e.target.value); applyLang(); });
  });
}
function applyLang(){
  const lang = localStorage.getItem("cf_lang") || "en";
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  if($("siteTitle")) $("siteTitle").textContent = t.siteTitle;
  if($("siteTag")) $("siteTag").textContent = t.siteTag;
  if($("heroTitle")) $("heroTitle").textContent = t.heroTitle;
  if($("heroDesc")) $("heroDesc").textContent = t.heroDesc;
  document.querySelectorAll('[id^="year"]').forEach(y => y.textContent = new Date().getFullYear());
}

/* ---------------- INIT ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  fillLangSelect();
  applyLang();
  routeHandlers();
});

/* ---------------- ROUTE HANDLERS ---------------- */
function routeHandlers(){
  const page = document.body.dataset.page || "index";
  if(page === "index") initIndex();
  if(page === "citizen-dashboard") initCitizenDashboard();
  if(page === "agent-dashboard") initAgentDashboard();
  if(page === "companies-dashboard") initCompaniesDashboard();
}

/* ---------------- INDEX PAGE ---------------- */
function initIndex(){
  const signupForm = $("citizenSignupForm");
  if(signupForm){
    signupForm.addEventListener("submit", e=>{
      e.preventDefault();
      const fullname = $("citizen_fullname").value.trim();
      const email = $("citizen_email").value.trim().toLowerCase();
      const password = $("citizen_password").value;
      if(!email || !password) return toast("Provide email & password");
      let users = loadArr("cf_users");
      if(users.find(u => u.email === email)) return toast("Email already used");
      users.push({ username: fullname || email.split("@")[0], email, password, role: "citizen" });
      saveArr("cf_users", users);
      saveObj("cf_session", { email, role: "citizen" });
      toast("Account created — redirecting to dashboard...");
      setTimeout(()=> window.location.href = "citizen-dashboard.html", 800);
    });
  }

  const loginForm = $("citizenLoginForm");
  if(loginForm){
    loginForm.addEventListener("submit", e=>{
      e.preventDefault();
      const idv = $("citizen_login_id").value.trim().toLowerCase();
      const pw = $("citizen_login_password").value;
      let users = loadArr("cf_users");
      const user = users.find(u => (u.email === idv || u.username === idv) && u.password === pw && u.role === "citizen");
      if(!user) return toast("Invalid credentials");
      saveObj("cf_session", { email: user.email, role: "citizen" });
      toast("Welcome " + (user.username || user.email));
      setTimeout(()=> window.location.href = "citizen-dashboard.html", 700);
    });
  }

  const agentLogin = $("agentLoginForm");
  if(agentLogin){
    agentLogin.addEventListener("submit", e=>{
      e.preventDefault();
      const email = $("agent_login_email").value.trim().toLowerCase();
      const pw = $("agent_login_password").value;
      let users = loadArr("cf_users");
      const user = users.find(u => u.email === email && u.password === pw && u.role === "agent");
      if(!user) return toast("Invalid agent credentials");
      saveObj("cf_session", { email: user.email, role: "agent", company: user.company });
      toast("Welcome " + (user.username || user.email));
      setTimeout(()=> window.location.href = "agent-dashboard.html", 700);
    });
  }
}

/* ---------------- CITIZEN DASHBOARD ---------------- */
function initCitizenDashboard(){
  const session = loadObj("cf_session");
  const welcome = $("welcomeText"); 
  if(welcome) welcome.textContent = session ? `Welcome, ${session.email}` : "Welcome, Guest";

  const compSelect = $("company_select");
  if(compSelect){
    compSelect.innerHTML = "";
    const comps = loadArr("cf_companies");
    if(comps.length === 0) compSelect.innerHTML = "<option value='unassigned'>Unassigned</option>";
    else comps.forEach(c => { const o = document.createElement("option"); o.value = c.company; o.textContent = c.company; compSelect.appendChild(o); });
  }

  const imageInput = $("report_image");
  if(imageInput) imageInput.addEventListener("change", async (ev) => {
    const f = ev.target.files[0]; const p = $("imagePreview");
    if(!f){ if(p){ p.innerHTML=''; p.setAttribute('aria-hidden','true'); } return; }
    const b64 = await fileToBase64(f);
    if(p){ p.innerHTML = `<img src="${b64}" alt="preview" style="width:100%;display:block"/>`; p.setAttribute('aria-hidden','false'); }
  });

  const form = $("reportForm");
  if(form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("report_title").value.trim(), desc = $("report_description").value.trim();
    const company = $("company_select") ? $("company_select").value : "unassigned";
    const file = $("report_image") ? $("report_image").files[0] : null;
    if(!title || !desc) return toast("Fill required fields");
    const img = file ? await fileToBase64(file) : null;
    let reports = loadArr("cf_reports");
    const reporter = session && session.email ? session.email : 'anonymous';
    reports.push({ id: Date.now().toString(36), title, desc, company, reporter, status: "Pending", image: img, createdAt: new Date().toISOString() });
    saveArr("cf_reports", reports);
    toast("Report submitted — thank you!");
    form.reset(); if($("imagePreview")) { $("imagePreview").innerHTML=''; $("imagePreview").setAttribute('aria-hidden','true'); }
    renderCitizenReports();
  });

  const logoutBtn = $("logoutBtn"); if(logoutBtn) logoutBtn.addEventListener("click", ()=>{ localStorage.removeItem("cf_session"); window.location.href = "index.html"; });

  renderCitizenReports();
}

function renderCitizenReports(){
  const container = $("citizenReports"); if(!container) return;
  container.innerHTML = "";
  const session = loadObj("cf_session"); const email = session && session.email ? session.email : null;
  const reports = loadArr("cf_reports").filter(r => email ? r.reporter === email : r.reporter === "anonymous");
  if(reports.length === 0) { container.innerHTML = "<p class='muted'>No reports yet.</p>"; return; }
  reports.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  reports.forEach(r => {
    const d = document.createElement("div"); d.className = "issue";
    d.innerHTML = `<h4>${escapeHtml(r.title)}</h4>
      <div class="meta"><div class="tag">${escapeHtml(r.company)}</div><div style="font-size:12px;color:var(--muted)">${new Date(r.createdAt).toLocaleString()}</div></div>
      <p>${escapeHtml(r.desc)}</p>
      ${r.image ? `<img src="${r.image}" style="max-width:100%;border-radius:8px;margin-top:8px" />` : ""}
      <p style="margin-top:8px"><strong>Status:</strong> ${escapeHtml(r.status)}</p>`;
    container.appendChild(d);
  });
}

/* ---------------- AGENT DASHBOARD ---------------- */
function initAgentDashboard(){
  const session = loadObj("cf_session");
  if(!session || session.role !== "agent"){ window.location.href = "index.html"; return; }

  const profile = $("agentProfile");
  if(profile) profile.innerHTML = `<p><strong>Email:</strong> ${escapeHtml(session.email)}</p><p><strong>Company:</strong> ${escapeHtml(session.company)}</p>`;

  renderAgentReports();

  const btn = $("agentLogoutBtn"); if(btn) btn.addEventListener("click", ()=> { localStorage.removeItem("cf_session"); window.location.href = "index.html"; });
}

function renderAgentReports(){
  const session = loadObj("cf_session");
  const agentReports = $("agentReports"); if(!agentReports) return;
  agentReports.innerHTML = "";
  const reports = loadArr("cf_reports").filter(r => r.company === session.company);
  if(reports.length === 0) { agentReports.innerHTML = "<p class='muted'>No reports for your company yet.</p>"; return; }
  reports.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  reports.forEach(r => {
    const d = document.createElement("div"); d.className = "issue";
    d.innerHTML = `<h4>${escapeHtml(r.title)}</h4>
      <div class="meta"><div class="tag">${escapeHtml(r.company)}</div><div style="font-size:12px;color:var(--muted)">${new Date(r.createdAt).toLocaleString()}</div></div>
      <p>${escapeHtml(r.desc)}</p>
      ${r.image? `<img src="${r.image}" style="max-width:120px;border-radius:8px;margin-top:8px" />` : ""}
      <p><strong>Reporter:</strong> ${escapeHtml(r.reporter)}</p>
      <p><strong>Status:</strong> ${escapeHtml(r.status)}</p>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn" onclick="agentUpdateStatus('${r.id}','Approved')">Approve</button>
        <button class="btn" onclick="agentUpdateStatus('${r.id}','In Progress')">In Progress</button>
        <button class="btn" onclick="agentUpdateStatus('${r.id}','Solved')">Mark Solved</button>
        <button class="btn ghost" onclick="agentDelete('${r.id}')">Delete</button>
      </div>`;
    agentReports.appendChild(d);
  });
}

window.agentUpdateStatus = function(id, st){
  let reports = loadArr("cf_reports");
  const idx = reports.findIndex(r => r.id === id);
  if(idx === -1) return toast("Report not found");
  reports[idx].status = st;
  saveArr("cf_reports", reports);
  toast("Updated to " + st);
  setTimeout(()=> renderAgentReports(), 250);
};

window.agentDelete = function(id){
  if(!confirm("Delete this report?")) return;
  let reports = loadArr("cf_reports"), remaining = reports.filter(r => r.id !== id);
  saveArr("cf_reports", remaining);
  toast("Deleted");
  setTimeout(()=> renderAgentReports(), 250);
};

/* ---------------- COMPANIES DASHBOARD ---------------- */
function initCompaniesDashboard(){
  loadCompanies();
}

const companies = loadArr("cf_companies");

function loadCompanies(){
  const list = $("companyList");
  if(!list) return;
  list.innerHTML = "";
  companies.forEach(c => {
    const card = document.createElement("div");
    card.className = "company-card";
    card.innerHTML = `
      <div class="company-name">${c.company}</div>
      <div class="company-category">${c.category}</div>
      <div class="company-status">Status: ${c.status}</div>
      <button class="btn-report" onclick="reportToCompany('${c.company}')">Report Problem</button>
    `;
    list.appendChild(card);
  });
}

function searchCompany(){
  let input = $("companySearch").value.toLowerCase();
  document.querySelectorAll(".company-card").forEach(card => {
    const name = card.querySelector(".company-name").innerText.toLowerCase();
    card.style.display = name.includes(input) ? "block" : "none";
  });
}

function reportToCompany(companyName){
  alert(`You are reporting a problem to: ${companyName}`);
}

/* ---------------- UTILITIES ---------------- */
function fileToBase64(file){
  return new Promise((res, rej) => {
    if(!file) return res(null);
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej("fail");
    r.readAsDataURL(file);
  });
}
