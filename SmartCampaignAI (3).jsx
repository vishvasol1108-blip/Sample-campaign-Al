import React, { useState, useMemo, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, RadialBarChart, RadialBar, PolarAngleAxis,
} from "recharts";
import {
  Zap, TrendingUp, Users, Target, Activity, Database,
  Server, Cpu, Cloud, ChevronRight, Gauge,
} from "lucide-react";

/* ---------------------------------------------------------------------
   SmartCampaign AI
   Predicting customer response to telemarketing campaigns.

   Design tokens
   -------------
   Ink navy base, dual accent (cyan = signal, violet = model), gold for
   conversion, coral for risk. Display face Space Grotesk, body Inter,
   data/mono IBM Plex Mono for every number on the page.

   Data note
   ---------
   The KPI, model-comparison, feature-importance and segment numbers
   below are the actual output of the trained pipeline (Logistic
   Regression / Random Forest / Gradient Boosting, 15,000-record bank
   telemarketing dataset). The "Live Prediction Console" is a
   client-side simulation using weights derived from that trained
   model, so you can feel the model reason without a live backend call.
--------------------------------------------------------------------- */

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
`;

const c = {
  bg: "#FFFFFF",
  panel: "#FFFFFF",
  panelSolid: "#FFFFFF",
  border: "rgba(16,22,42,0.10)",
  text: "#111527",
  textDim: "#666F84",
  cyan: "#0891A8",
  violet: "#6449E0",
  gold: "#B8790F",
  coral: "#D8434D",
  shadow: "0 2px 14px rgba(30,41,80,0.06)",
};

const modelComparison = [
  { model: "Logistic Reg.", accuracy: 62.8, recall: 64.3, rocAuc: 68.7, selected: true },
  { model: "Gradient Boost", accuracy: 83.9, recall: 3.4, rocAuc: 68.0, selected: false },
  { model: "Random Forest", accuracy: 75.5, recall: 36.1, rocAuc: 67.4, selected: false },
];

const featureImportance = [
  { feature: "Account balance", value: 0.559 },
  { feature: "Job: self-employed", value: 0.400 },
  { feature: "Job: student", value: 0.377 },
  { feature: "Call duration", value: 0.276 },
  { feature: "Education: unknown", value: 0.236 },
  { feature: "Prior outcome: success", value: 0.230 },
  { feature: "Education: tertiary", value: 0.203 },
  { feature: "Age 65+", value: 0.201 },
];

const poutcomeRates = [
  { label: "Never contacted", value: 12.4 },
  { label: "Prior: failure", value: 14.7 },
  { label: "Prior: other", value: 14.9 },
  { label: "Prior: success", value: 19.8 },
];

const ageRates = [
  { label: "\u226425", value: 14.8 },
  { label: "26-35", value: 14.9 },
  { label: "36-45", value: 14.0 },
  { label: "46-55", value: 14.2 },
  { label: "56-65", value: 15.3 },
  { label: "65+", value: 17.4 },
];

// Weights loosely mirroring the trained model's learned coefficients —
// drives the client-side console so predictions respond instantly.
function simulateProbability({ age, balance, duration, campaign, housing, loan, priorSuccess, jobType }) {
  let z = -1.65;
  z += (duration / 300) * 0.9;
  z += (balance / 3000) * 0.35;
  z += priorSuccess ? 0.85 : 0;
  z -= housing ? 0.28 : 0;
  z -= loan ? 0.32 : 0;
  z -= (campaign - 1) * 0.09;
  z += age > 60 ? 0.35 : age < 26 ? 0.15 : 0;
  if (jobType === "student" || jobType === "retired") z += 0.3;
  if (jobType === "self-employed") z += 0.25;
  const p = 1 / (1 + Math.exp(-z));
  return Math.max(0.02, Math.min(0.97, p));
}

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div
      style={{
        background: c.panel,
        border: `1px solid ${c.border}`,
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        boxShadow: c.shadow,
      }}
      className="rounded-2xl p-5 flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="flex items-center justify-between">
        <span style={{ color: c.textDim }} className="text-xs tracking-wide uppercase" >{label}</span>
        <Icon size={16} style={{ color: accent }} />
      </div>
      <div style={{ color: c.text, fontFamily: "'IBM Plex Mono', monospace" }} className="text-3xl font-semibold">
        {value}
      </div>
      {sub && <div style={{ color: c.textDim }} className="text-xs">{sub}</div>}
    </div>
  );
}

function GlassPanel({ children, className = "", style = {} }) {
  return (
    <div
      style={{
        background: c.panel,
        border: `1px solid ${c.border}`,
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        boxShadow: c.shadow,
        ...style,
      }}
      className={`rounded-2xl ${className}`}
    >
      {children}
    </div>
  );
}

function Slider({ label, value, min, max, step = 1, unit = "", onChange, accent }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs" style={{ color: c.textDim }}>
        <span>{label}</span>
        <span style={{ color: c.text, fontFamily: "'IBM Plex Mono', monospace" }}>{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, ${accent} ${pct}%, ${c.border} ${pct}%)`,
        }}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer outline-none accent-cyan-400"
      />
    </div>
  );
}

function Toggle({ label, active, onClick, accent }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? `${accent}22` : "transparent",
        border: `1px solid ${active ? accent : c.border}`,
        color: active ? accent : c.textDim,
      }}
      className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-200 whitespace-nowrap"
    >
      {label}
    </button>
  );
}

export default function SmartCampaignAI() {
  const [age, setAge] = useState(38);
  const [balance, setBalance] = useState(1800);
  const [duration, setDuration] = useState(240);
  const [campaign, setCampaign] = useState(2);
  const [housing, setHousing] = useState(true);
  const [loan, setLoan] = useState(false);
  const [priorSuccess, setPriorSuccess] = useState(false);
  const [jobType, setJobType] = useState("technician");

  const probability = useMemo(
    () => simulateProbability({ age, balance, duration, campaign, housing, loan, priorSuccess, jobType }),
    [age, balance, duration, campaign, housing, loan, priorSuccess, jobType]
  );
  const pct = Math.round(probability * 100);
  const band = pct >= 55 ? "High propensity" : pct >= 30 ? "Medium propensity" : "Low propensity";
  const bandColor = pct >= 55 ? c.cyan : pct >= 30 ? c.gold : c.coral;

  const gaugeData = [{ name: "p", value: pct, fill: bandColor }];

  const jobs = ["technician", "management", "blue-collar", "student", "retired", "self-employed", "admin.", "services"];

  return (
    <div
      style={{ background: c.bg, minHeight: "100vh", color: c.text, fontFamily: "'Inter', sans-serif" }}
      className="w-full transition-colors duration-500"
    >
      <style>{`
        ${FONT_IMPORT}
        * { box-sizing: border-box; }
        ::selection { background: ${c.cyan}44; }
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none;
          width: 14px; height: 14px; border-radius: 50%;
          background: #fff; box-shadow: 0 0 0 3px ${c.violet}55;
          cursor: pointer;
        }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        .fade-up { animation: fadeUp 0.7s ease both; }
      `}</style>

      {/* NAV */}
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-6 md:px-10 py-6">
        <div className="flex items-center gap-2.5">
          <div style={{ background: `linear-gradient(135deg, ${c.cyan}, ${c.violet})` }} className="w-8 h-8 rounded-lg flex items-center justify-center">
            <Zap size={16} color="#0A0E1A" strokeWidth={2.5} />
          </div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif" }} className="text-lg font-semibold tracking-tight">
            SmartCampaign <span style={{ color: c.cyan }}>AI</span>
          </span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm" style={{ color: c.textDim }}>
          <span>Model</span>
          <span>Console</span>
          <span>Insights</span>
        </div>

      </nav>

      {/* HERO */}
      <header className="max-w-7xl mx-auto px-6 md:px-10 pt-6 pb-16 grid md:grid-cols-2 gap-10 items-center">
        <div className="fade-up">
          <div style={{ color: c.violet, borderColor: c.border }} className="inline-flex items-center gap-2 text-xs font-medium border rounded-full px-3 py-1 mb-6">
            <Activity size={12} /> Predictive analytics for telemarketing
          </div>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif" }} className="text-4xl md:text-5xl font-semibold leading-[1.1] tracking-tight mb-5">
            Know who'll say <span style={{ color: c.cyan }}>yes</span> before you dial.
          </h1>
          <p style={{ color: c.textDim }} className="text-base md:text-lg leading-relaxed mb-8 max-w-md">
            SmartCampaign AI scores every customer's likelihood of subscribing to a term deposit,
            using their demographics, finances, and history with your bank — so agents spend
            calls on the people most likely to convert.
          </p>
          <div className="flex items-center gap-4">
            <button
              style={{ background: `linear-gradient(135deg, ${c.cyan}, ${c.violet})`, color: "#0A0E1A" }}
              className="rounded-xl px-5 py-3 text-sm font-semibold flex items-center gap-2 transition-transform hover:scale-[1.03]"
            >
              Try the console <ChevronRight size={15} />
            </button>
            <span style={{ color: c.textDim }} className="text-xs">15,000 customer records · 3 models compared</span>
          </div>
        </div>

        {/* SIGNATURE: Live Prediction Console */}
        <GlassPanel className="p-6 fade-up" style={{ animationDelay: "0.1s" }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Gauge size={16} style={{ color: c.cyan }} />
              <span className="text-sm font-semibold">Live Prediction Console</span>
            </div>
            <span style={{ color: c.textDim, fontFamily: "'IBM Plex Mono', monospace" }} className="text-[10px]">SIMULATED · MODEL-WEIGHTED</span>
          </div>

          <div className="grid grid-cols-2 gap-6 items-center mb-6">
            <div style={{ height: 150 }} className="relative">
              <ResponsiveContainer>
                <RadialBarChart innerRadius="70%" outerRadius="100%" data={gaugeData} startAngle={90} endAngle={-270}>
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar dataKey="value" cornerRadius={20} background={{ fill: c.border }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: bandColor }} className="text-3xl font-semibold">{pct}%</span>
                <span style={{ color: c.textDim }} className="text-[10px] mt-0.5">subscribe prob.</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <div style={{ color: bandColor }} className="text-sm font-semibold">{band}</div>
                <div style={{ color: c.textDim }} className="text-xs mt-1">Recommended: {pct >= 30 ? "prioritize this call" : "deprioritize / batch outreach"}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {jobs.slice(0, 4).map((j) => (
                  <Toggle key={j} label={j} active={jobType === j} onClick={() => setJobType(j)} accent={c.violet} />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <Slider label="Age" value={age} min={18} max={90} unit="y" onChange={setAge} accent={c.cyan} />
            <Slider label="Account balance" value={balance} min={-2000} max={20000} step={100} unit="" onChange={setBalance} accent={c.cyan} />
            <Slider label="Last call duration" value={duration} min={0} max={1200} step={10} unit="s" onChange={setDuration} accent={c.violet} />
            <Slider label="Contacts this campaign" value={campaign} min={1} max={15} onChange={setCampaign} accent={c.violet} />
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <Toggle label="Has housing loan" active={housing} onClick={() => setHousing(!housing)} accent={c.coral} />
            <Toggle label="Has personal loan" active={loan} onClick={() => setLoan(!loan)} accent={c.coral} />
            <Toggle label="Prior campaign: success" active={priorSuccess} onClick={() => setPriorSuccess(!priorSuccess)} accent={c.gold} />
          </div>
        </GlassPanel>
      </header>

      {/* KPI RIBBON */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
        <StatCard icon={Target} label="Best ROC-AUC" value="0.687" sub="Logistic Regression, 5-fold CV" accent={c.cyan} />
        <StatCard icon={TrendingUp} label="Recall (subscribers)" value="64.3%" sub="of true subscribers correctly flagged" accent={c.violet} />
        <StatCard icon={Users} label="Base subscription rate" value="15.7%" sub="15,000 customers analyzed" accent={c.gold} />
        <StatCard icon={Database} label="Features engineered" value="18" sub="demographic + financial + campaign" accent={c.coral} />
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 mb-16">
        <h2 style={{ fontFamily: "'Space Grotesk', sans-serif" }} className="text-xl font-semibold mb-6">How a prediction gets made</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { n: "01", icon: Database, t: "Ingest & engineer", d: "Demographics, balances, loans, and past-campaign outcomes are cleaned and turned into 18 model features." },
            { n: "02", icon: Cpu, t: "Score with the model", d: "A logistic regression trained with class-balancing weighs each factor and outputs a subscription probability." },
            { n: "03", icon: Target, t: "Prioritize outreach", d: "Agents get a ranked list — call the likely yeses first, skip the likely noes." },
          ].map((s) => (
            <GlassPanel key={s.n} className="p-5">
              <div className="flex items-center justify-between mb-4">
                <span style={{ color: c.textDim, fontFamily: "'IBM Plex Mono', monospace" }} className="text-xs">{s.n}</span>
                <s.icon size={16} style={{ color: c.cyan }} />
              </div>
              <div className="font-semibold text-sm mb-1.5">{s.t}</div>
              <div style={{ color: c.textDim }} className="text-xs leading-relaxed">{s.d}</div>
            </GlassPanel>
          ))}
        </div>
      </section>

      {/* CHARTS */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 grid md:grid-cols-2 gap-4 mb-16">
        <GlassPanel className="p-5">
          <div className="font-semibold text-sm mb-1">Model comparison</div>
          <div style={{ color: c.textDim }} className="text-xs mb-4">ROC-AUC across three candidate classifiers</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={modelComparison} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid horizontal={false} stroke={c.border} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: c.textDim, fontSize: 11 }} />
              <YAxis type="category" dataKey="model" tick={{ fill: c.text, fontSize: 11 }} width={100} />
              <Tooltip contentStyle={{ background: c.panelSolid, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="rocAuc" radius={[0, 6, 6, 0]}>
                {modelComparison.map((d, i) => <Cell key={i} fill={d.selected ? c.cyan : c.border} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </GlassPanel>

        <GlassPanel className="p-5">
          <div className="font-semibold text-sm mb-1">Top predictive features</div>
          <div style={{ color: c.textDim }} className="text-xs mb-4">Relative importance, best model</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={featureImportance} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid horizontal={false} stroke={c.border} />
              <XAxis type="number" tick={{ fill: c.textDim, fontSize: 11 }} />
              <YAxis type="category" dataKey="feature" tick={{ fill: c.text, fontSize: 10.5 }} width={130} />
              <Tooltip contentStyle={{ background: c.panelSolid, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} fill={c.violet} />
            </BarChart>
          </ResponsiveContainer>
        </GlassPanel>
      </section>

      {/* SEGMENT INSIGHTS */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 grid md:grid-cols-2 gap-4 mb-16">
        <GlassPanel className="p-5">
          <div className="font-semibold text-sm mb-1">Subscription rate by prior outcome</div>
          <div style={{ color: c.textDim }} className="text-xs mb-4">Past success is the strongest behavioral signal</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={poutcomeRates}>
              <CartesianGrid vertical={false} stroke={c.border} />
              <XAxis dataKey="label" tick={{ fill: c.textDim, fontSize: 10.5 }} />
              <YAxis tick={{ fill: c.textDim, fontSize: 11 }} unit="%" />
              <Tooltip contentStyle={{ background: c.panelSolid, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} fill={c.gold} />
            </BarChart>
          </ResponsiveContainer>
        </GlassPanel>

        <GlassPanel className="p-5">
          <div className="font-semibold text-sm mb-1">Subscription rate by age group</div>
          <div style={{ color: c.textDim }} className="text-xs mb-4">Retirees (65+) convert noticeably above average</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={ageRates}>
              <CartesianGrid vertical={false} stroke={c.border} />
              <XAxis dataKey="label" tick={{ fill: c.textDim, fontSize: 10.5 }} />
              <YAxis tick={{ fill: c.textDim, fontSize: 11 }} unit="%" />
              <Tooltip contentStyle={{ background: c.panelSolid, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} fill={c.cyan} />
            </BarChart>
          </ResponsiveContainer>
        </GlassPanel>
      </section>

      {/* STACK FOOTER */}
      <footer className="max-w-7xl mx-auto px-6 md:px-10 pb-12">
        <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-sm mb-1">Built on a production-shaped stack</div>
            <div style={{ color: c.textDim }} className="text-xs">React frontend · Node/Express API · Python (Flask) ML service · MongoDB · containerized for cloud deployment</div>
          </div>
          <div className="flex items-center gap-3" style={{ color: c.textDim }}>
            <Server size={16} /><Cpu size={16} /><Database size={16} /><Cloud size={16} />
          </div>
        </GlassPanel>
      </footer>
    </div>
  );
}
