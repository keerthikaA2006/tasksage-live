import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

async function api(path, method = "GET", data) {
  let body;
  if (data) { body = new FormData(); Object.entries(data).forEach(([k, v]) => v && body.append(k, v)); }
  const res = await fetch("/api" + path, { method, body });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || "Request failed");
  return res.json();
}

function Item({ item, lang, run, base, busy }) {
  const [note, setNote] = useState(item.note);
  const [photo, setPhoto] = useState(null);
  const [comment, setComment] = useState(item.review);
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const listen = () => {
    const r = new Speech();
    r.lang = lang;
    r.onresult = (e) => setNote((n) => (n + " " + e.results[0][0].transcript).trim());
    r.start();
  };
  return (
    <article id={item.id} className={item.status.split(" ")[0]}>
      <h3>{item.id} {item.name}: {item.status}</h3>
      <p>{item.rule}</p>
      <button onClick={() => speechSynthesis.speak(new SpeechSynthesisUtterance(item.rule))}>Read aloud</button>{" "}
      {Speech && <button onClick={listen}>Speak observation</button>}
      <textarea aria-label="Observation" value={note} onChange={(e) => setNote(e.target.value)} />
      <input type="file" accept="image/jpeg,image/png" capture="environment" onChange={(e) => setPhoto(e.target.files[0])} />
      <button disabled={busy} onClick={() => run(() => api(`${base}/items/${item.id}`, "PUT", { note, photo }))}>Save evidence</button>
      {item.photo && <img src={"/uploads/" + item.photo} alt={item.name} />}
      <p>{item.ai?.reason} {item.cross}</p>
      <input aria-label="Expert comment" placeholder="Expert comment" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button disabled={busy || !comment} onClick={() => run(() => api(`${base}/items/${item.id}/review`, "PUT", { comment }))}>Save comment</button>
    </article>
  );
}

const SPOTS = [[215, 205], [330, 62], [500, 150], [125, 120], [590, 265]];

function Machine({ items }) {
  return (
    <svg className="machine" viewBox="0 0 660 310" role="img" aria-label="Compressor with five inspection points">
      <path d="M20 280H640" stroke="#f4c20d" strokeWidth="8" strokeDasharray="28 14" />
      <rect x="150" y="160" width="360" height="90" rx="45" fill="#e8f0f2" />
      <path d="M200 250v28M450 250v28" stroke="#e8f0f2" strokeWidth="18" />
      <rect x="190" y="95" width="110" height="65" rx="8" fill="#5f8b99" />
      <rect x="430" y="100" width="110" height="80" rx="40" fill="#f4c20d" />
      <path d="M330 160V92" stroke="#e8f0f2" strokeWidth="10" />
      <circle cx="330" cy="62" r="34" fill="#fff" />
      <path d="M190 120C90 90 70 200 95 278" fill="none" stroke="#111" strokeWidth="13" />
      <rect x="180" y="190" width="70" height="32" fill="#9fb2b8" />
      <ellipse cx="590" cy="276" rx="38" ry="8" fill="#08262f" />
      {SPOTS.map(([x, y], n) => {
        const item = items?.[n];
        const go = () => item && document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" });
        return (
          <g key={n} className={"spot " + (item ? item.status.split(" ")[0] : "")} onClick={go} tabIndex={item ? 0 : -1} onKeyDown={(e) => e.key === "Enter" && go()}>
            <circle cx={x} cy={y} r="21" />
            <text x={x} y={y + 7} textAnchor="middle">{n + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Guide({ items }) {
  const next = items.find((i) => i.status === "Incomplete") || items.find((i) => i.status === "Needs review") || items.find((i) => i.status === "Not checked");
  const text = !next ? "All checks have evidence. Send the report ID to your expert."
    : next.status === "Incomplete" ? `Next: ${next.name}. ${next.rule}. Add a note and a photo.`
    : next.status === "Needs review" ? `Please look again at ${next.name}.`
    : "Evidence is saved. Now select Check evidence with AI.";
  const done = items.filter((i) => i.status === "Verified").length;
  return (
    <div className="guide">
      <div className="ring" style={{ "--p": (done / items.length) * 100 }}><span>{done}/{items.length}</span></div>
      <div>
        <h3>Sage says</h3>
        <p>{text}</p>
        <button onClick={() => { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }}>Hear it</button>
        {next && <button onClick={() => document.getElementById(next.id).scrollIntoView({ behavior: "smooth" })}>Take me there</button>}
      </div>
    </div>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ asset: "Compressor C-01", inspector: "", id: "" });
  const [lang, setLang] = useState("en-IN");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true); setMsg("Working…");
    try { setData(await fn()); setMsg(""); } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  const field = (k, label) => <input aria-label={label} placeholder={label} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />;
  const base = data && `/inspections/${data.id}`;
  return (
    <>
      <header><div><h1>TaskSage AI</h1><h2>Listen. See. Verify. Report.</h2>Inspection help for frontline workers, checked by experts.</div></header>
      <main>
        <p className="msg" role="status">{msg}</p>
        {!data ? (
          <>
            <ol className="steps"><li>Speak what you see</li><li>Take a photo</li><li>Let AI check it</li><li>Send for expert review</li></ol>
            <Machine />
            <div className="panel">
            <h2>Start an inspection</h2>
            {field("asset", "Equipment")} {field("inspector", "Inspector name")}
            <button disabled={busy} onClick={() => run(() => api("/inspections", "POST", form))}>Start inspection</button>
            <p>{field("id", "Report ID")} <button onClick={() => run(() => api("/inspections/" + form.id.trim()))}>Open for review</button></p>
            </div>
          </>
        ) : (
          <>
            <h2 className="light">{data.asset}, report {data.id}</h2>
            <Guide items={data.items} />
            <Machine items={data.items} />
            <p className="light">Tap a number to jump to that check. Red: missing. Orange: review. Green: verified. Yellow: not checked.</p>
            <p className="light">Evidence statuses only, not a safety approval.</p>
            <select aria-label="Voice language" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="en-IN">English</option><option value="ta-IN">தமிழ்</option><option value="hi-IN">हिन्दी</option>
            </select>
            {data.items.map((i) => <Item key={data.id + i.id} item={i} lang={lang} run={run} base={base} busy={busy} />)}
            <button disabled={busy} onClick={() => run(() => api(base + "/check", "POST"))}>Check evidence with AI</button>{" "}
            <button onClick={() => window.print()}>Save report as PDF</button>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
