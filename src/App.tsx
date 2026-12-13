import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Bell, Boxes, BriefcaseBusiness,
  Building2, Check, ChevronDown, CircleHelp, Command, Compass, FileText, Globe2, LayoutDashboard,
  Lightbulb, LogOut, Menu, MessageCircle, Package, Plus, Search, Send, Settings2, ShieldCheck,
  Sparkles, Target, TrendingUp, Truck, Users, Wallet, WandSparkles, X, Zap
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type Section = "Overview" | "AI Co-Founder" | "Market Research" | "Business Profile" | "Departments" | "Approvals";
type ChatMessage = { role: "user" | "assistant"; content: string };

const departments = [
  { name: "Market Research", desc: "Demand, competitors & market signals", icon: Compass, color: "violet", status: "Ready" },
  { name: "Supplier Finder", desc: "Manufacturers, quotes & due diligence", icon: Boxes, color: "blue", status: "Coming soon" },
  { name: "Product Manager", desc: "Catalog, pricing & product quality", icon: Package, color: "orange", status: "Coming soon" },
  { name: "Shipping Manager", desc: "Freight options, costs & tracking", icon: Truck, color: "cyan", status: "Coming soon" },
  { name: "Store Manager", desc: "Storefront, listings & inventory", icon: Building2, color: "green", status: "Coming soon" },
  { name: "Marketing Manager", desc: "Campaigns, SEO & social content", icon: Target, color: "pink", status: "Coming soon" },
  { name: "Customer Support", desc: "Customer conversations & service", icon: MessageCircle, color: "blue", status: "Coming soon" },
  { name: "Finance Manager", desc: "Cash flow, margins & budgets", icon: Wallet, color: "green", status: "Coming soon" },
  { name: "Automation Manager", desc: "Workflows & repetitive operations", icon: Zap, color: "orange", status: "Coming soon" },
];

const initialMessages: ChatMessage[] = [
  { role: "assistant", content: "Hello! I'm your Business Co-Founder. I've loaded the SPAREXUS business context. I can help you turn an idea into a practical plan, evaluate opportunities, and decide what to do next. What would you like to work on?" }
];

function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState("SPAREXUS");
  const [industry, setIndustry] = useState("Electronic spare parts");
  const [market, setMarket] = useState("India");
  const [goal, setGoal] = useState("Source quality components from China and grow sales in India.");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [sending, setSending] = useState(false);
  const [researchQuery, setResearchQuery] = useState("Electronic components demand in India");
  const [research, setResearch] = useState("");
  const [researchLoading, setResearchLoading] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const loadWorkspace = async (userId: string | undefined) => {
      if (!userId) { setBusinessId(null); return; }
      const { data, error } = await client.from("businesses").select("id,name,industry,primary_market,business_goal").eq("owner_id", userId).order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (error) { setNotice("Could not load your business profile: " + error.message); return; }
      if (data) {
        setBusinessId(data.id);
        setBusinessName(data.name);
        setIndustry(data.industry ?? "");
        setMarket(data.primary_market ?? "");
        setGoal(data.business_goal ?? "");
      }
    };
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user.email ?? null);
      void loadWorkspace(data.session?.user.id);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
      void loadWorkspace(session?.user.id);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const navGroups = useMemo(() => [
    { label: "WORKSPACE", items: [{ name: "Overview" as Section, icon: LayoutDashboard }, { name: "AI Co-Founder" as Section, icon: Sparkles }, { name: "Market Research" as Section, icon: Compass }] },
    { label: "YOUR BUSINESS", items: [{ name: "Business Profile" as Section, icon: BriefcaseBusiness }, { name: "Departments" as Section, icon: Boxes }, { name: "Approvals" as Section, icon: ShieldCheck }] }
  ], []);

  async function askAssistant(question: string, mode: "chat" | "research" = "chat") {
    if (!supabase) {
      setNotice("Connect Supabase and deploy the AI function to enable live AI. Preview mode is currently showing sample workspace data.");
      if (mode === "chat") setMessages(old => [...old, { role: "assistant", content: "I'm ready to help. To activate live Gemini responses, connect your Supabase project and deploy the secure ai-assistant Edge Function. Your API key will stay on the server—not in this browser." }]);
      else setResearch("Live market research is not connected yet. Configure Supabase and the Gemini secret to activate sourced research. Treat any market figures or supplier claims as unverified until checked against primary sources.");
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setNotice("Sign in to use your private AI workspace.");
      setAuthOpen(true);
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("ai-assistant", {
        body: { mode, message: question, business: { name: businessName, industry, market, goal } }
      });
      if (error) throw error;
      const answer = data?.answer ?? "The AI service returned no answer.";
      if (mode === "chat") setMessages(old => [...old, { role: "assistant", content: answer }]);
      else setResearch(answer);
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI request failed";
      if (mode === "chat") setMessages(old => [...old, { role: "assistant", content: "I couldn't reach the AI service. Check that the Supabase Edge Function is deployed and its Gemini secret is configured. Details: " + message }]);
      else setResearch("Research request failed: " + message);
    }
  }

  async function sendChat(e: FormEvent) {
    e.preventDefault();
    const value = chatInput.trim();
    if (!value || sending) return;
    setMessages(old => [...old, { role: "user", content: value }]);
    setChatInput("");
    setSending(true);
    await askAssistant(value);
    setSending(false);
  }

  async function runResearch(e: FormEvent) {
    e.preventDefault();
    if (!researchQuery.trim() || researchLoading) return;
    setResearchLoading(true);
    setResearch("");
    await askAssistant(researchQuery, "research");
    setResearchLoading(false);
  }

  async function signIn(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: authEmail, options: { emailRedirectTo: window.location.origin } });
    setAuthBusy(false);
    setNotice(error ? error.message : "Check your email for a secure sign-in link.");
    if (!error) setAuthOpen(false);
  }

  const saveBusinessProfile = async () => {
    if (!supabase) { setNotice("Connect Supabase to save this profile permanently. Preview changes are currently held in this session."); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setAuthOpen(true); setNotice("Sign in before saving your business profile."); return; }
    const values = { owner_id: user.id, name: businessName.trim() || "My business", industry, primary_market: market, business_goal: goal, updated_at: new Date().toISOString() };
    const query = businessId
      ? supabase.from("businesses").update(values).eq("id", businessId).select("id").single()
      : supabase.from("businesses").insert(values).select("id").single();
    const { data, error } = await query;
    if (error) { setNotice("Could not save your profile: " + error.message); return; }
    setBusinessId(data.id);
    setNotice("Business profile saved securely to your workspace.");
  };
  const signOut = async () => { await supabase?.auth.signOut(); setUserEmail(null); setBusinessId(null); };
  const changeSection = (name: Section) => { setSection(name); setMobileOpen(false); setNotice(""); };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Command size={19}/></div><div><strong>business<span>agent</span></strong><small>INTELLIGENCE WORKSPACE</small></div><button className="mobile-close icon-btn" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
      <button className="workspace-switch"><div className="workspace-avatar">S</div><div className="workspace-copy"><strong>{businessName}</strong><small>Business workspace</small></div><ChevronDown size={15}/></button>
      {navGroups.map(group => <div className="nav-group" key={group.label}><div className="nav-label">{group.label}</div>{group.items.map(item => <button key={item.name} className={`nav-item ${section === item.name ? "active" : ""}`} onClick={() => changeSection(item.name)}><item.icon size={17}/><span>{item.name}</span>{item.name === "Approvals" && <i className="nav-count">2</i>}</button>)}</div>)}
      <div className="sidebar-divider"/>
      <div className="nav-label">AI DEPARTMENTS</div>
      {departments.slice(0, 5).map(d => <button className="nav-item compact" key={d.name} onClick={() => changeSection(d.name === "Market Research" ? "Market Research" : "Departments")}><d.icon size={16}/><span>{d.name}</span></button>)}
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Your AI team is here to help you move forward.</p><button onClick={() => changeSection("AI Co-Founder")}>Talk to your co-founder <ArrowRight size={13}/></button></div><div className="profile-row"><div className="profile-avatar">S</div><div className="profile-copy"><strong>{userEmail ?? "Workspace owner"}</strong><small>{userEmail ? "Signed in" : "Preview account"}</small></div>{userEmail ? <button className="icon-btn" onClick={signOut} title="Sign out"><LogOut size={16}/></button> : <button className="icon-btn" onClick={() => setAuthOpen(true)} title="Sign in"><ArrowRight size={16}/></button>}</div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-btn" onClick={() => setMobileOpen(true)}><Menu size={19}/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{section}</strong></div></div><div className="topbar-actions"><div className="system-status"><i/> All systems operational</div><button className="icon-btn notification-btn" title="Notifications"><Bell size={18}/><b/></button><button className="top-avatar" onClick={() => userEmail ? signOut() : setAuthOpen(true)} title={userEmail ? "Sign out" : "Sign in"}>S</button></div></header>
      <div className="page-content">
        {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice("")}><X size={15}/></button></div>}
        {section === "Overview" && <Overview businessName={businessName} onNavigate={changeSection} />}
        {section === "AI Co-Founder" && <div className="chat-page"><PageHeading eyebrow="YOUR STRATEGIC PARTNER" title="AI Co-Founder" desc="Think through decisions, turn ideas into action, and keep your business moving."/><div className="chat-layout"><div className="chat-panel"><div className="chat-panel-head"><div className="assistant-avatar"><Sparkles size={18}/></div><div><strong>Your Business Co-Founder</strong><small><i/> {isSupabaseConfigured ? "AI connection configured" : "Preview mode · Setup required"}</small></div><span className="model-pill">GEMINI</span></div><div className="messages">{messages.map((m,i)=><div className={`message ${m.role}`} key={i}>{m.role === "assistant" && <div className="message-avatar"><Sparkles size={14}/></div>}<div className="message-bubble">{m.content}</div></div>)}{sending && <div className="message assistant"><div className="message-avatar"><Sparkles size={14}/></div><div className="message-bubble typing"><i/><i/><i/></div></div>}</div><form className="chat-composer" onSubmit={sendChat}><textarea value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="Ask about your business, strategy, or next move..." rows={2} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void sendChat(e as unknown as FormEvent)}}}/><div className="composer-bottom"><span><Sparkles size={13}/> AI can make mistakes. Verify important decisions.</span><button className="send-btn" disabled={!chatInput.trim()||sending}><Send size={15}/></button></div></form></div><div className="chat-aside"><div className="aside-card"><div className="aside-title"><Building2 size={16}/> Business context</div><div className="context-item"><small>BUSINESS</small><strong>{businessName}</strong></div><div className="context-item"><small>INDUSTRY</small><strong>{industry}</strong></div><div className="context-item"><small>MARKET</small><strong>{market}</strong></div><div className="context-item"><small>PRIMARY GOAL</small><p>{goal}</p></div><button className="text-link" onClick={()=>changeSection("Business Profile")}>Edit business profile <ArrowRight size={14}/></button></div><div className="aside-card"><div className="aside-title"><Lightbulb size={16}/> Suggested prompts</div>{["Build my 90-day business plan","What should I research first?","Help me evaluate a new product","Identify my biggest business risks"].map(p=><button className="prompt-link" key={p} onClick={()=>{setChatInput(p)}}>{p}<ArrowUpRight size={13}/></button>)}</div><div className="approval-note"><ShieldCheck size={17}/><div><strong>You stay in control</strong><p>External actions always require your approval.</p></div></div></div></div></div>}
        {section === "Market Research" && <div><PageHeading eyebrow="INTELLIGENCE DEPARTMENT" title="Market Research" desc="Explore demand, competitors, customer needs, and emerging opportunities."/><div className="research-hero"><div className="research-orb"><Globe2 size={27}/></div><div><span className="eyebrow">MARKET INTELLIGENCE</span><h2>Find your next opportunity.</h2><p>Ask a focused question. Your research agent will organise the response into useful business insights.</p></div><form onSubmit={runResearch} className="research-form"><Search size={18}/><input value={researchQuery} onChange={e=>setResearchQuery(e.target.value)} placeholder="What market would you like to explore?"/><button disabled={researchLoading}>{researchLoading ? "Researching..." : "Research market"} <ArrowRight size={15}/></button></form></div><div className="research-grid"><div className="research-tile"><TrendingUp/><strong>Market demand</strong><p>Understand customer needs and demand signals.</p></div><div className="research-tile"><Users/><strong>Competitor landscape</strong><p>Map alternatives, positioning, and differentiation.</p></div><div className="research-tile"><Target/><strong>Opportunity areas</strong><p>Spot underserved segments and product gaps.</p></div></div>{research && <div className="research-result"><div className="result-head"><strong><Sparkles size={17}/> Research brief</strong><span>AI-generated · Verify sources</span></div><div className="result-body">{research}</div></div>}<div className="research-disclaimer"><ShieldCheck size={16}/> Research outputs are hypotheses until verified against reliable, current sources. Supplier claims and market estimates are never treated as verified facts.</div></div>}
        {section === "Business Profile" && <div><PageHeading eyebrow="WORKSPACE SETTINGS" title="Business profile" desc="Give your AI team the context it needs to make relevant recommendations."/><div className="settings-card"><div className="settings-card-head"><div className="settings-icon"><BriefcaseBusiness/></div><div><h3>Business identity</h3><p>Core information about the business you are building.</p></div></div><label>Business name<input value={businessName} onChange={e=>setBusinessName(e.target.value)}/></label><label>Industry<input value={industry} onChange={e=>setIndustry(e.target.value)}/></label><label>Primary market<input value={market} onChange={e=>setMarket(e.target.value)}/></label><label>Business goal<textarea rows={3} value={goal} onChange={e=>setGoal(e.target.value)}/></label><div className="settings-footer"><span>Changes are kept in this preview session.</span><button className="primary-btn" onClick={()=>void saveBusinessProfile()}><Check size={15}/> Save changes</button></div></div></div>}
        {section === "Departments" && <div><PageHeading eyebrow="YOUR AI TEAM" title="Business departments" desc="A coordinated team of specialist agents. More departments will be activated in upcoming milestones."/><div className="department-grid">{departments.map(d=><div className="department-card" key={d.name}><div className={`department-icon ${d.color}`}><d.icon size={20}/></div><span className={`status-tag ${d.status==="Ready"?"ready":""}`}>{d.status==="Ready"?"● Active":"In roadmap"}</span><h3>{d.name}</h3><p>{d.desc}</p><button onClick={()=>d.name==="Market Research"?changeSection("Market Research"):setNotice(d.name+" is planned for a later milestone.")}>{d.status==="Ready"?"Open department":"View roadmap"} <ArrowRight size={14}/></button></div>)}</div></div>}
        {section === "Approvals" && <div><PageHeading eyebrow="HUMAN-IN-THE-LOOP CONTROL" title="Approval center" desc="Review consequential actions before anything is sent, purchased, published, or committed."/><div className="approval-empty"><div className="approval-big"><ShieldCheck size={29}/></div><h2>You're in control.</h2><p>There are no live actions awaiting approval. When connected agents propose an external action, it will appear here with its details and impact.</p><div className="approval-rule"><Check size={16}/> No orders or payments without your approval</div><div className="approval-rule"><Check size={16}/> No supplier commitments without your approval</div><div className="approval-rule"><Check size={16}/> No customer messages or publishing without permission</div></div></div>}
      </div>
      <footer className="footer"><span>BUSINESS AGENT AI <b>·</b> EARLY ACCESS</span><span>Built for thoughtful business growth <Sparkles size={12}/></span></footer>
    </main>
    {mobileOpen && <button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
    {authOpen && <div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="auth-modal" onClick={e=>e.stopPropagation()}><button className="modal-close icon-btn" onClick={()=>setAuthOpen(false)}><X size={18}/></button><div className="auth-logo"><Command/></div><h2>Welcome to your workspace</h2><p>Enter your email and we'll send you a secure sign-in link.</p><form onSubmit={signIn}><label>Email address<input type="email" required value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@company.com"/></label><button className="primary-btn full" disabled={authBusy||!isSupabaseConfigured}>{authBusy?"Sending link...":"Continue with email"} <ArrowRight size={15}/></button></form>{!isSupabaseConfigured&&<small className="auth-hint">Supabase credentials are not configured yet. Preview mode remains available.</small>}</div></div>}
  </div>;
}

function PageHeading({eyebrow,title,desc}:{eyebrow:string;title:string;desc:string}) {
  return <div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{desc}</p></div>;
}

function Overview({businessName,onNavigate}:{businessName:string;onNavigate:(s:Section)=>void}) {
  return <div><div className="welcome-row"><div><span className="eyebrow">SUNDAY, DECEMBER 13, 2026 <i className="live-dot"/></span><h1>Your business, <em>in motion.</em></h1><p>Here's the latest from your {businessName} workspace.</p></div><button className="primary-btn" onClick={()=>onNavigate("AI Co-Founder")}><Sparkles size={16}/> Talk to your co-founder</button></div>
    <div className="insight-banner"><div className="banner-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><Sparkles size={22}/></div></div><div className="banner-copy"><span>YOUR AI CO-FOUNDER</span><h2>Great businesses start with a clear next move.</h2><p>Bring your questions, ideas, and challenges. Let's work through them together.</p><button onClick={()=>onNavigate("AI Co-Founder")}>Start a conversation <ArrowRight size={15}/></button></div><div className="banner-side"><span>YOUR TEAM</span><div className="avatar-stack"><i>✳</i><i>⌕</i><i>↗</i><i>+</i></div><small>1 active department<br/>9 specialist agents planned</small></div></div>
    <div className="section-head"><div><h2>Business pulse</h2><p>Your workspace at a glance</p></div><span className="sample-tag">SAMPLE WORKSPACE</span></div>
    <div className="metric-grid"><Metric icon={Activity} label="Active departments" value="01" change="Market research ready" tone="violet"/><Metric icon={Target} label="Business goals" value="03" change="Define your first milestones" tone="blue"/><Metric icon={ShieldCheck} label="Pending approvals" value="02" change="Demo approval queue" tone="orange"/><Metric icon={TrendingUp} label="Growth focus" value="India" change="Primary target market" tone="green"/></div>
    <div className="overview-grid"><div className="panel focus-panel"><div className="panel-heading"><div><h3>Recommended next steps</h3><p>Build a strong foundation for your business</p></div><span className="priority-tag">GET STARTED</span></div><div className="step-row"><div className="step-number">01</div><div className="step-copy"><strong>Define your business foundation</strong><p>Confirm your target customer, products, and business goals.</p></div><button onClick={()=>onNavigate("Business Profile")}><ArrowUpRight size={16}/></button></div><div className="step-row"><div className="step-number">02</div><div className="step-copy"><strong>Understand your market</strong><p>Explore demand, competitors, and customer opportunities.</p></div><button onClick={()=>onNavigate("Market Research")}><ArrowUpRight size={16}/></button></div><div className="step-row"><div className="step-number">03</div><div className="step-copy"><strong>Build your 90-day action plan</strong><p>Turn your ambition into focused, measurable actions.</p></div><button onClick={()=>onNavigate("AI Co-Founder")}><ArrowUpRight size={16}/></button></div></div><div className="panel departments-panel"><div className="panel-heading"><div><h3>Your AI departments</h3><p>Specialists working together</p></div><button className="subtle-link" onClick={()=>onNavigate("Departments")}>View all <ArrowRight size={14}/></button></div><div className="mini-dept"><div className="mini-dept-icon violet"><Compass size={17}/></div><div><strong>Market Research</strong><small>Demand & competitor insights</small></div><span className="active-indicator">Active</span></div><div className="mini-dept"><div className="mini-dept-icon blue"><Boxes size={17}/></div><div><strong>Supplier Finder</strong><small>Supplier discovery & checks</small></div><span className="planned-indicator">Planned</span></div><div className="mini-dept"><div className="mini-dept-icon orange"><Package size={17}/></div><div><strong>Product Manager</strong><small>Products & pricing</small></div><span className="planned-indicator">Planned</span></div><button className="all-departments" onClick={()=>onNavigate("Departments")}>Explore all 9 departments <ArrowRight size={14}/></button></div></div>
    <div className="bottom-note"><div><div className="note-icon"><ShieldCheck size={17}/></div><div><strong>Built around your decisions</strong><p>Your AI team can research and recommend. You approve important business actions before they happen.</p></div></div><button onClick={()=>onNavigate("Approvals")}>Approval settings <ArrowRight size={14}/></button></div>
  </div>;
}

function Metric({icon:Icon,label,value,change,tone}:{icon:typeof Activity;label:string;value:string;change:string;tone:string}) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18}/></div><span className="metric-label">{label}</span><strong>{value}</strong><small>{change}</small></div>;
}

export default App;
