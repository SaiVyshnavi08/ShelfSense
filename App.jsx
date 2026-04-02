import { useState, useEffect, useRef } from "react";
import { AlertTriangle, TrendingUp, Package, DollarSign, Activity, ChevronRight, X, CheckCircle, RefreshCw, Zap } from "lucide-react";
import "./App.css";

const PRODUCTS = [
  { id:1, name:"Strawberries", cat:"Produce", expiry:1, risk:"critical", price:4.99, surplus:67, action:"Discount 45% — move to entrance display NOW" },
  { id:2, name:"Gouda Cheese", cat:"Dairy", expiry:1, risk:"critical", price:8.50, surplus:60, action:"Mark down to $4.67 — pair with wine display" },
  { id:3, name:"Croissants", cat:"Bakery", expiry:1, risk:"critical", price:2.99, surplus:5, action:"Bundle 2-for-1 near the coffee station" },
  { id:4, name:"Greek Yogurt", cat:"Dairy", expiry:2, risk:"high", price:3.00, surplus:40, action:"30% discount by noon — feature in dairy aisle" },
  { id:5, name:"Green Beans", cat:"Produce", expiry:2, risk:"high", price:2.00, surplus:35, action:"Move to front-of-store promotional bin" },
  { id:6, name:"Sourdough", cat:"Bakery", expiry:2, risk:"high", price:4.49, surplus:20, action:"30% off — place near deli counter" },
  { id:7, name:"Blueberries", cat:"Produce", expiry:2, risk:"high", price:4.99, surplus:30, action:"Discount 30% — bundle with yogurt promo" },
  { id:8, name:"Chicken Breast", cat:"Meat", expiry:2, risk:"high", price:7.99, surplus:15, action:"Urgent markdown — notify butcher counter" },
  { id:9, name:"Whole Milk", cat:"Dairy", expiry:3, risk:"medium", price:3.99, surplus:25, action:"18% discount tomorrow morning" },
  { id:10, name:"Spinach", cat:"Produce", expiry:3, risk:"medium", price:2.99, surplus:22, action:"Promotional display in produce section" },
  { id:11, name:"Salmon Fillet", cat:"Seafood", expiry:3, risk:"medium", price:12.99, surplus:10, action:"Happy hour special 4-6pm" },
  { id:12, name:"Brie", cat:"Dairy", expiry:3, risk:"medium", price:7.50, surplus:8, action:"Wine pairing promotion this weekend" },
  { id:13, name:"Bananas", cat:"Produce", expiry:5, risk:"low", price:0.89, surplus:0, action:"No action needed — healthy stock" },
  { id:14, name:"Cheddar", cat:"Dairy", expiry:7, risk:"low", price:5.99, surplus:0, action:"Monitor — approaching reorder level" },
  { id:15, name:"Orange Juice", cat:"Beverages", expiry:7, risk:"low", price:3.99, surplus:0, action:"Check reorder level this week" },
  { id:16, name:"Broccoli", cat:"Produce", expiry:5, risk:"low", price:1.99, surplus:0, action:"Good stock level" },
  { id:17, name:"Butter", cat:"Dairy", expiry:14, risk:"safe", price:4.29, surplus:0, action:"Well stocked — no action" },
  { id:18, name:"Pasta", cat:"Grains", expiry:180, risk:"safe", price:1.99, surplus:0, action:"Well stocked" },
  { id:19, name:"Olive Oil", cat:"Oils", expiry:365, risk:"safe", price:8.99, surplus:0, action:"Well stocked" },
  { id:20, name:"Brown Rice", cat:"Grains", expiry:730, risk:"safe", price:3.49, surplus:0, action:"Well stocked" },
];

const TRACE_LINES = [
  { text:"[ Orchestrator ] Received query — routing to specialist agents...", color:"#a78bfa", node:0 },
  { text:"[ Orchestrator ] Loading 990 products from inventory CSV...", color:"#a78bfa", node:0 },
  { text:"[ Demand Agent ] Generating 30-day synthetic sales history...", color:"#60a5fa", node:1 },
  { text:"[ Demand Agent ] Computing rolling averages + trend detection...", color:"#60a5fa", node:1 },
  { text:"[ Demand Agent ] Forecast complete — 990 products, 7-day horizon", color:"#60a5fa", node:1 },
  { text:"[ Waste Agent  ] Cross-referencing stock vs forecast demand...", color:"#f87171", node:2 },
  { text:"[ Waste Agent  ] CRITICAL: 46 items expiring in 1 day detected", color:"#f87171", node:2 },
  { text:"[ Waste Agent  ] HIGH RISK: 78 items expiring in 2 days", color:"#f87171", node:2 },
  { text:"[ Waste Agent  ] Total: 166 products at risk — surplus calculated", color:"#f87171", node:2 },
  { text:"[ Pricing Agent] Batch prompt ready — 10 priority items", color:"#fbbf24", node:3 },
  { text:"[ Pricing Agent] Calling Llama 3.1 8B via Groq API...", color:"#fbbf24", node:3 },
  { text:"[ Pricing Agent] 10 AI markdown recommendations generated", color:"#fbbf24", node:3 },
  { text:"[ Restock Agent] Querying ChromaDB RAG store...", color:"#34d399", node:4 },
  { text:"[ Restock Agent] Retrieved: supplier lead times + min order qtys", color:"#34d399", node:4 },
  { text:"[ Restock Agent] 10 purchase orders generated with instructions", color:"#34d399", node:4 },
  { text:"[ Orchestrator ] Synthesizing final action plan via LLM...", color:"#a78bfa", node:0 },
  { text:"✓ ShelfSense analysis complete — action plan ready", color:"#4ade80", node:-1 },
];

const RISK_CONFIG = {
  critical: { bg:"rgba(226,75,74,0.08)", border:"#E24B4A", badge:"#E24B4A", badgeText:"#fff", dot:"#E24B4A", label:"CRITICAL" },
  high:     { bg:"rgba(239,159,39,0.08)", border:"#EF9F27", badge:"#EF9F27", badgeText:"#000", dot:"#EF9F27", label:"HIGH" },
  medium:   { bg:"rgba(55,138,221,0.08)", border:"#378ADD", badge:"#378ADD", badgeText:"#fff", dot:"#378ADD", label:"MEDIUM" },
  low:      { bg:"rgba(29,158,117,0.08)", border:"#1D9E75", badge:"#1D9E75", badgeText:"#fff", dot:"#1D9E75", label:"LOW" },
  safe:     { bg:"rgba(255,255,255,0.02)", border:"#2a2a2a", badge:"#2a2a2a", badgeText:"#666", dot:"#333", label:"SAFE" },
};

function useCountUp(target, duration, active) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active || !target) return;
    setValue(0);
    const start = Date.now();
    const tick = () => {
      const p = Math.min((Date.now()-start)/duration, 1);
      const ease = 1 - Math.pow(1-p, 3);
      setValue(Math.round(target * ease));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, active]);
  return value;
}

function PipelineTab({ running, traceLines, nodeStates, summary }) {
  const ref = useRef(null);
  useEffect(() => { if(ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [traceLines]);
  const nodeNames = ["Orchestrator","Demand Agent","Waste Agent","Pricing Agent","Restock Agent"];
  const nodeColors = ["#a78bfa","#60a5fa","#f87171","#fbbf24","#34d399"];
  const statLabels = ["Products","Forecasts","Alerts","Discounts","Orders"];
  const statVals = [990,990,166,10,10];

  return (
    <div className="tab-panel">
      <div className="section-label" style={{marginBottom:16}}>Multi-Agent Execution Pipeline</div>
      <div className="pipeline-row">
        {nodeNames.map((name, i) => (
          <div key={i} className="pipeline-item">
            <div className={`pipe-node ${nodeStates[i]}`} style={{
              "--nc": nodeColors[i],
              borderColor: nodeStates[i]==="idle" ? "#2a2a2a" : nodeColors[i],
              color: nodeStates[i]==="idle" ? "#444" : nodeColors[i],
              background: nodeStates[i]==="idle" ? "#111" : nodeStates[i]==="running" ? nodeColors[i]+"22" : nodeColors[i]+"15",
              boxShadow: nodeStates[i]==="running" ? `0 0 18px ${nodeColors[i]}55` : nodeStates[i]==="done" ? `0 0 8px ${nodeColors[i]}22` : "none",
            }}>
              {nodeStates[i]==="done" && <CheckCircle size={11} style={{marginRight:5,flexShrink:0}}/>}
              {nodeStates[i]==="running" && <RefreshCw size={11} style={{marginRight:5,flexShrink:0,animation:"spin 1s linear infinite"}}/>}
              <span>{name}</span>
            </div>
            {i < nodeNames.length-1 && <ChevronRight size={13} className={`pipe-arrow ${nodeStates[i]==="done"?"arrow-lit":""}`} style={{color: nodeStates[i]==="done" ? nodeColors[i] : "#2a2a2a"}}/>}
          </div>
        ))}
      </div>

      <div className="trace-terminal" ref={ref}>
        {traceLines.length===0
          ? <span style={{color:"#2a2a2a",fontStyle:"italic"}}>// Ask ShelfSense a question to watch agents execute in real time...</span>
          : traceLines.map((l,i) => <div key={i} className="trace-line" style={{color:l.color,animationDelay:`${i*0.04}s`}}>{l.text}</div>)
        }
      </div>

      <div className="stats-row">
        {statLabels.map((lbl,i) => (
          <div key={i} className="stat-card">
            <div className="stat-val" style={{color: nodeStates[i]!=="idle" ? nodeColors[i] : "#2a2a2a"}}>{nodeStates[i]!=="idle" ? statVals[i].toLocaleString() : "—"}</div>
            <div className="stat-lbl">{lbl}</div>
          </div>
        ))}
      </div>

      {summary && (
        <div className="pipeline-summary">
          <div className="ps-header">
            <CheckCircle size={13} style={{color:"#34d399", marginRight:7, flexShrink:0}}/>
            <span className="section-label" style={{color:"#34d399"}}>Action Summary — Generated by ShelfSense</span>
          </div>
          <div className="ps-body">{summary}</div>
        </div>
      )}
    </div>
  );
}

function DashboardTab({ summary, wasteData, restockData }) {
  if (!summary) return (
    <div className="tab-panel empty-state">
      <Activity size={36} style={{color:"#222",marginBottom:12}}/>
      <div style={{color:"#333",fontSize:13}}>Run a query to populate the dashboard</div>
    </div>
  );
  return (
    <div className="tab-panel">
      <div className="section-label" style={{marginBottom:8}}>AI Action Summary</div>
      <div className="summary-card">{summary}</div>
      <div className="section-label" style={{margin:"24px 0 8px"}}>Waste Alerts</div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Product</th><th>Cat.</th><th>Expires</th><th>Surplus</th><th>Discount</th><th>New Price</th><th>Revenue Saved</th></tr></thead>
          <tbody>{wasteData.map((r,i) => (
            <tr key={i}>
              <td><strong style={{color:"#e0e0e0"}}>{r.product_name}</strong></td>
              <td style={{color:"#666"}}>{r.category||"—"}</td>
              <td><span className={`exp-tag ${r.expiry_days<=1?"et-crit":r.expiry_days<=2?"et-high":"et-med"}`}>{r.expiry_days}d</span></td>
              <td>{r.surplus_units} units</td>
              <td style={{color:"#fbbf24"}}>{r.recommended_discount}%</td>
              <td style={{color:"#60a5fa"}}>${r.discounted_price}</td>
              <td style={{color:"#4ade80",fontWeight:600}}>${r.revenue_saved}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="section-label" style={{margin:"24px 0 8px"}}>Restock Orders</div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Product</th><th>Cat.</th><th>Stock</th><th>Order Qty</th><th>7d Forecast</th><th>Supplier</th></tr></thead>
          <tbody>{restockData.map((o,i) => (
            <tr key={i}>
              <td><strong style={{color:"#e0e0e0"}}>{o.product_name}</strong></td>
              <td style={{color:"#666"}}>{o.category||"—"}</td>
              <td>{o.current_stock}</td>
              <td style={{color:"#60a5fa",fontWeight:600}}>{o.units_to_order} units</td>
              <td>{o.forecast_7d}</td>
              <td style={{color:"#a78bfa"}}>{o.supplier_name||"—"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

function ShelfTab() {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [approved, setApproved] = useState(new Set());
  const filtered = PRODUCTS.filter(p => filter==="all" ? true : filter==="safe" ? (p.risk==="low"||p.risk==="safe") : p.risk===filter);
  const filters = [
    {key:"all",label:"All",count:PRODUCTS.length},
    {key:"critical",label:"Critical",count:3},
    {key:"high",label:"High",count:5},
    {key:"medium",label:"Medium",count:4},
    {key:"safe",label:"Safe",count:8},
  ];
  const cfg = selected ? RISK_CONFIG[selected.risk] : null;
  return (
    <div className="tab-panel">
      <div className="shelf-topbar">
        <div>
          <div className="section-label">Digital Store Shelf</div>
          <div style={{fontSize:11,color:"#444",marginTop:2}}>Click any product card to see expiry, risk, and AI action</div>
        </div>
        <div className="filter-row">
          {filters.map(f => (
            <button key={f.key} className={`fpill ${filter===f.key?"fpill-on":""}`} onClick={()=>setFilter(f.key)}>
              {f.label} <span className="fcount">{f.count}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="shelf-grid">
        {filtered.map(p => {
          const c = RISK_CONFIG[p.risk];
          const isApp = approved.has(p.id);
          const isSel = selected?.id === p.id;
          return (
            <div key={p.id} className={`scard ${isSel?"scard-sel":""} ${isApp?"scard-app":""}`}
              style={{background:c.bg, borderColor: isSel ? c.border : c.border+"55"}}
              onClick={()=>setSelected(isSel?null:p)}>
              <div className="scard-top">
                <span className="scard-name">{p.name}</span>
                <span className="rbadge" style={{background:c.badge,color:c.badgeText}}>{c.label}</span>
              </div>
              <div className="scard-cat">{p.cat} · ${p.price}</div>
              <div className="scard-exp">
                <span className="edot" style={{background:c.dot,animation:p.risk==="critical"?"blink 1s infinite":"none"}}/>
                {p.expiry<=7?`${p.expiry}d left`:`${p.expiry}d shelf life`}
              </div>
              {p.surplus>0 && <div className="surplus">+{p.surplus} surplus</div>}
              {isApp && <div className="app-over">✓ Approved</div>}
            </div>
          );
        })}
      </div>
      {selected && cfg && (
        <div className="detail-drawer" style={{borderColor:cfg.border, background:"#0d0d0d"}}>
          <div className="dd-header">
            <div><div className="dd-name">{selected.name}</div><div className="dd-meta">{selected.cat} · <span style={{color:cfg.badge}}>{cfg.label} RISK</span></div></div>
            <button className="xbtn" onClick={()=>setSelected(null)}><X size={14}/></button>
          </div>
          <div className="dd-stats">
            {[
              {val:selected.expiry, lbl:"days to expiry", color:selected.expiry<=1?"#f87171":selected.expiry<=3?"#fbbf24":"#4ade80"},
              {val:selected.surplus||0, lbl:"surplus units", color:"#fbbf24"},
              {val:"$"+selected.price, lbl:"unit price", color:"#60a5fa"},
            ].map((s,i)=>(
              <div key={i} className="dd-stat"><div className="dds-val" style={{color:s.color}}>{s.val}</div><div className="dds-lbl">{s.lbl}</div></div>
            ))}
          </div>
          <div className="ai-rec">
            <div className="air-label"><Zap size={11} style={{marginRight:4}}/>AI Recommendation</div>
            <div className="air-text">{selected.action}</div>
          </div>
          <div style={{display:"flex",gap:8,marginTop:10}}>
            <button className="app-btn" onClick={()=>{setApproved(p=>new Set([...p,selected.id]));setSelected(null);}}>
              <CheckCircle size={13}/> Approve
            </button>
            <button className="dis-btn" onClick={()=>setSelected(null)}>Dismiss</button>
          </div>
        </div>
      )}
    </div>
  );
}

function SavingsTab({ active, totalSavings }) {
  const savings = useCountUp(totalSavings||3161, 2200, active);
  const crit = useCountUp(46, 2000, active);
  const high = useCountUp(78, 2100, active);
  const ord = useCountUp(10, 1800, active);
  const pct = Math.min(Math.round(savings/5000*100),100);
  const annual = savings*365;
  return (
    <div className="tab-panel">
      <div className="savings-hero">
        <div className="sav-lbl">Recoverable Revenue — Today</div>
        <div className="sav-num">${savings.toLocaleString()}</div>
        <div className="sav-sub">across <b>166 waste alerts</b> in <b>990 products</b></div>
      </div>
      <div className="prog-wrap">
        <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#444",marginBottom:5}}>
          <span>Daily recovery progress</span><span>Target: $5,000</span>
        </div>
        <div className="prog-track"><div className="prog-fill" style={{width:`${pct}%`}}/></div>
        <div style={{fontSize:11,color:"#444",marginTop:4}}>{pct}% of daily target</div>
      </div>
      <div className="sav-grid">
        {[
          {val:crit, lbl:"Critical Items", color:"#f87171"},
          {val:high, lbl:"High Risk", color:"#fbbf24"},
          {val:ord, lbl:"Restock Orders", color:"#60a5fa"},
          {val:990, lbl:"Scanned", color:"#a78bfa"},
        ].map((s,i)=>(
          <div key={i} className="sav-stat"><div className="sav-sv" style={{color:s.color}}>{s.val}</div><div className="sav-sl">{s.lbl}</div></div>
        ))}
      </div>
      <div className="proj-card">
        <div className="proj-title"><TrendingUp size={12} style={{marginRight:5}}/>Annual Projection</div>
        <div className="proj-body">
          Recovering <span className="proj-hi">${savings.toLocaleString()}/day</span> projects to{" "}
          <span className="proj-hi">${annual.toLocaleString()}/year</span> returned to margin —{" "}
          <span className="proj-hi">{Math.round(annual/10000000*1000)/10}%</span> of typical grocery waste losses recovered.
        </div>
        <div className="proj-foot">Powered by Llama 3.1 8B · ChromaDB RAG · XGBoost · Gradio · 100% free stack</div>
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [nodeStates, setNodeStates] = useState(Array(5).fill("idle"));
  const [traceLines, setTraceLines] = useState([]);
  const [summary, setSummary] = useState("");
  const [wasteData, setWasteData] = useState([]);
  const [restockData, setRestockData] = useState([]);
  const [totalSavings, setTotalSavings] = useState(0);
  const [savingsActive, setSavingsActive] = useState(false);
  const timerRef = useRef(null);

  const DEMO = ["What needs my attention today?","Which items should I discount?","What do I need to reorder urgently?"];

  const animatePipeline = () => {
    setNodeStates(Array(5).fill("idle"));
    setTraceLines([]);
    setRunning(true);
    let i = 0;
    let currentNode = -1;
    if (timerRef.current) clearTimeout(timerRef.current);
    const step = () => {
      if (i >= TRACE_LINES.length) { setRunning(false); return; }
      const line = TRACE_LINES[i];
      if (line.node >= 0 && line.node !== currentNode) {
        const prev = currentNode;
        if (prev >= 0) setNodeStates(s => s.map((v,idx) => idx===prev ? "done" : v));
        currentNode = line.node;
        setNodeStates(s => s.map((v,idx) => idx===currentNode ? "running" : v));
      } else if (i===0) {
        setNodeStates(s => s.map((v,idx) => idx===0 ? "running" : v));
        currentNode = 0;
      }
      setTraceLines(prev => [...prev, line]);
      i++;
      timerRef.current = setTimeout(step, 480);
    };
    timerRef.current = setTimeout(step, 200);
  };

  const ask = async (q) => {
    if (!q.trim() || loading) return;
    setLoading(true);
    setTab(0);
    animatePipeline();
    try {
      const res = await fetch("/api/ask", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({question:q}) });
      const data = await res.json();
      
      setSummary(data.summary||"");
      setWasteData(data.recommendations||[]);
      setRestockData(data.orders||[]);
      const ts = (data.recommendations||[]).reduce((s,r)=>s+(r.revenue_saved||0),0);
      setTotalSavings(Math.round(ts*100)/100);
    } catch {
      setSummary("ShelfSense is running in demo mode. Connect the Python backend for live AI analysis.");
      setWasteData([
        {product_name:"Strawberries",category:"Produce",expiry_days:1,surplus_units:67,recommended_discount:45,discounted_price:2.74,revenue_saved:183.58},
        {product_name:"Gouda Cheese",category:"Dairy",expiry_days:1,surplus_units:60,recommended_discount:45,discounted_price:4.68,revenue_saved:280.50},
        {product_name:"Greek Yogurt",category:"Dairy",expiry_days:2,surplus_units:40,recommended_discount:30,discounted_price:2.10,revenue_saved:84.00},
        {product_name:"Blueberries",category:"Produce",expiry_days:2,surplus_units:30,recommended_discount:30,discounted_price:3.49,revenue_saved:104.70},
        {product_name:"Chicken Breast",category:"Meat",expiry_days:2,surplus_units:15,recommended_discount:30,discounted_price:5.59,revenue_saved:83.85},
      ]);
      setRestockData([
        {product_name:"Sourdough Bread",category:"Bakery",current_stock:30,units_to_order:145,forecast_7d:114,supplier_name:"ArtisanBread Co"},
        {product_name:"Greek Yogurt",category:"Dairy",current_stock:35,units_to_order:112,forecast_7d:123,supplier_name:"DairyBest"},
        {product_name:"Cheddar Cheese",category:"Dairy",current_stock:25,units_to_order:96,forecast_7d:101,supplier_name:"CreamTop"},
      ]);
      setTotalSavings(3161);
    }
    setSavingsActive(false);
    setTimeout(()=>setSavingsActive(true),100);
    setLoading(false);
  };

  const tabs = [
    {label:"Agent Pipeline", icon:<Activity size={13}/>},
    {label:"Dashboard", icon:<TrendingUp size={13}/>},
    {label:"Digital Shelf", icon:<Package size={13}/>},
    {label:"Savings", icon:<DollarSign size={13}/>},
  ];

  return (
    <div className="app">
      <header className="hdr">
        <div className="hdr-brand">
          <div className="brand-logo">S</div>
          <div>
            <div className="brand-name">ShelfSense <span className="brand-ai">AI</span></div>
            <div className="brand-sub">Multi-Agent Grocery Intelligence · Llama 3.1 · ChromaDB RAG · Free Stack</div>
          </div>
        </div>
        <div className="hdr-badges">
          <span className="hbadge hb-live"><span className="live-dot"/>Live</span>
          <span className="hbadge">990 Products</span>
          <span className="hbadge hb-comp">UNCG AI Project</span>
        </div>
      </header>

      <div className="qsec">
        <div className="qbox">
          <input className="qinput" value={query} onChange={e=>setQuery(e.target.value)}
            placeholder="Ask ShelfSense — e.g. What needs my attention today?"
            onKeyDown={e=>e.key==="Enter"&&ask(query)}/>
          <button className={`qbtn${loading?" qbtn-loading":""}`} onClick={()=>ask(query)} disabled={loading}>
            {loading ? <RefreshCw size={15} style={{animation:"spin 1s linear infinite"}}/> : <><Zap size={14}/> Ask</>}
          </button>
        </div>
        <div className="demos">
          {DEMO.map((d,i)=><button key={i} className="dpill" onClick={()=>{setQuery(d);ask(d);}}>{d}</button>)}
        </div>
      </div>

      <div className="tabbar">
        {tabs.map((t,i)=>(
          <button key={i} className={`tbtn${tab===i?" tbtn-on":""}`}
            onClick={()=>{setTab(i);if(i===3){setSavingsActive(false);setTimeout(()=>setSavingsActive(true),80);}}}>
            {t.icon}{t.label}
            {i===2&&<span className="tbadge">20</span>}
            {i===0&&running&&<span className="tbadge tbadge-live">●</span>}
          </button>
        ))}
      </div>

      <div className="tcontent">
        {tab===0&&<PipelineTab running={running} traceLines={traceLines} nodeStates={nodeStates} summary={summary}/>}
        {tab===1&&<DashboardTab summary={summary} wasteData={wasteData} restockData={restockData}/>}
        {tab===2&&<ShelfTab/>}
        {tab===3&&<SavingsTab active={savingsActive} totalSavings={totalSavings}/>}
      </div>
    </div>
  );
}
