import { useState, useRef, useCallback } from "react";

const SEV = {
  critical: { label: "critical", color: "#f87171", bg: "rgba(248,113,113,0.12)", border: "rgba(248,113,113,0.3)" },
  warning:  { label: "warning",  color: "#fbbf24", bg: "rgba(251,191,36,0.12)",  border: "rgba(251,191,36,0.3)" },
  info:     { label: "suggestion",color: "#60a5fa", bg: "rgba(96,165,250,0.12)",  border: "rgba(96,165,250,0.3)" },
};

const SAMPLE_FILES = [
  { name: "OrderProcessor.cs", content: `using System;\nusing System.Collections.Generic;\n\nnamespace OrderService\n{\n    public class OrderProcessor\n    {\n        private List<Order> orders = new List<Order>();\n\n        public void AddOrder(string customerId, List<string> items, decimal total)\n        {\n            var order = new Order();\n            order.CustomerId = customerId;\n            order.Items = items;\n            order.Total = total;\n            order.Date = DateTime.Now;\n            orders.Add(order);\n        }\n\n        public decimal GetTotal(string customerId)\n        {\n            decimal total = 0;\n            foreach (var order in orders)\n            {\n                if (order.CustomerId == customerId)\n                {\n                    total = total + order.Total;\n                }\n            }\n            return total;\n        }\n\n        public List<Order> GetOrders(string customerId)\n        {\n            List<Order> result = new List<Order>();\n            foreach (var order in orders)\n            {\n                if (order.CustomerId == customerId)\n                {\n                    result.Add(order);\n                }\n            }\n            return result;\n        }\n    }\n\n    public class Order\n    {\n        public string CustomerId { get; set; }\n        public List<string> Items { get; set; }\n        public decimal Total { get; set; }\n        public DateTime Date { get; set; }\n    }\n}` },
  { name: "UserRepository.cs", content: `using System;\nusing System.Data.SqlClient;\n\nnamespace OrderService\n{\n    public class UserRepository\n    {\n        private string connectionString = "Server=localhost;Database=mydb;User=sa;Password=pass123;";\n\n        public User GetUser(int id)\n        {\n            User user = null;\n            SqlConnection conn = new SqlConnection(connectionString);\n            conn.Open();\n            SqlCommand cmd = new SqlCommand("SELECT * FROM Users WHERE Id = " + id, conn);\n            SqlDataReader reader = cmd.ExecuteReader();\n            if (reader.Read())\n            {\n                user = new User();\n                user.Id = (int)reader["Id"];\n                user.Name = (string)reader["Name"];\n                user.Password = (string)reader["Password"];\n            }\n            conn.Close();\n            return user;\n        }\n\n        public bool CheckPassword(string email, string password)\n        {\n            var user = GetUserByEmail(email);\n            if (user != null) return user.Password == password;\n            return false;\n        }\n\n        private User GetUserByEmail(string email) { return null; }\n    }\n\n    public class User\n    {\n        public int Id { get; set; }\n        public string Name { get; set; }\n        public string Email { get; set; }\n        public string Password { get; set; }\n    }\n}` },
  { name: "NotificationService.cs", content: `using System;\nusing System.Net.Mail;\n\nnamespace OrderService\n{\n    public class NotificationService\n    {\n        public void SendEmail(string to, string subject, string body)\n        {\n            try\n            {\n                SmtpClient client = new SmtpClient("smtp.company.com");\n                MailMessage msg = new MailMessage("noreply@company.com", to, subject, body);\n                client.Send(msg);\n                Console.WriteLine("Email sent");\n            }\n            catch (Exception e)\n            {\n                Console.WriteLine("Error: " + e.Message);\n            }\n        }\n\n        public void NotifyOrder(string customerId, string orderId)\n        {\n            string body = "Your order " + orderId + " has been placed.";\n            string email = GetCustomerEmail(customerId);\n            if (email != null) SendEmail(email, "Order Confirmation", body);\n        }\n\n        private string GetCustomerEmail(string customerId) { return "customer@example.com"; }\n    }\n}` },
];

function SevBadge({ sev }) {
  const m = SEV[sev] || SEV.info;
  return <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", padding: "2px 7px", borderRadius: 4, background: m.bg, color: m.color, border: `1px solid ${m.border}`, flexShrink: 0 }}>{m.label}</span>;
}

function Spinner({ color = "#60a5fa", size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
      <circle cx="10" cy="10" r="8" fill="none" stroke={color} strokeWidth="2.5" strokeDasharray="38 12" strokeLinecap="round" />
    </svg>
  );
}

function ProgressBar({ cur, total, color = "linear-gradient(90deg,#1d4ed8,#7c3aed)" }) {
  const pct = total ? Math.round((cur / total) * 100) : 0;
  return (
    <div style={{ background: "#0f172a", borderRadius: 6, height: 6, overflow: "hidden", width: "100%" }}>
      <div style={{ height: "100%", background: color, borderRadius: 6, width: `${pct}%`, transition: "width 0.4s ease" }} />
    </div>
  );
}

function CodePanel({ code }) {
  const lines = (code || "").split("\n");
  return (
    <div style={{ fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',monospace", fontSize: 12.5, lineHeight: "1.7" }}>
      {lines.map((line, i) => (
        <div key={i} style={{ display: "flex", minHeight: 21 }}>
          <span style={{ minWidth: 44, padding: "0 12px", color: "#2d3f55", textAlign: "right", userSelect: "none", flexShrink: 0, borderRight: "1px solid #0f172a", fontSize: 11 }}>{i + 1}</span>
          <span style={{ padding: "0 16px", whiteSpace: "pre", color: "#c9d5e3" }}>{line || " "}</span>
        </div>
      ))}
    </div>
  );
}

function DiffPanel({ original, updated }) {
  const oL = original.split("\n"), uL = updated.split("\n");
  const diff = [];
  let i = 0, j = 0;
  while (i < oL.length || j < uL.length) {
    if (i < oL.length && j < uL.length && oL[i] === uL[j]) { diff.push({ t: "s", v: oL[i] }); i++; j++; }
    else if (j < uL.length && (i >= oL.length || uL.slice(j).indexOf(oL[i]) < oL.slice(i).indexOf(uL[j]))) { diff.push({ t: "+", v: uL[j] }); j++; }
    else if (i < oL.length) { diff.push({ t: "-", v: oL[i] }); i++; }
    else { diff.push({ t: "+", v: uL[j] }); j++; }
  }
  return (
    <div style={{ fontFamily: "'JetBrains Mono','Fira Code',monospace", fontSize: 12.5, lineHeight: "1.7" }}>
      {diff.map((line, idx) => (
        <div key={idx} style={{ display: "flex", minHeight: 21, background: line.t === "+" ? "rgba(74,222,128,0.06)" : line.t === "-" ? "rgba(248,113,113,0.06)" : "transparent" }}>
          <span style={{ minWidth: 20, padding: "0 6px", color: line.t === "+" ? "#4ade80" : line.t === "-" ? "#f87171" : "#1e293b", fontWeight: 700, flexShrink: 0, userSelect: "none", textAlign: "center" }}>{line.t === "s" ? " " : line.t}</span>
          <span style={{ padding: "0 12px", whiteSpace: "pre", color: line.t === "s" ? "#374151" : "#c9d5e3" }}>{line.v || " "}</span>
        </div>
      ))}
    </div>
  );
}

function FileTab({ name, active, changed, criticalCount, issueCount, onClick }) {
  return (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 11px", borderRadius: 8, cursor: "pointer", marginBottom: 2, background: active ? "#0d1f3c" : "transparent", border: `1px solid ${active ? "#1d4ed8" : "transparent"}`, transition: "all 0.12s" }}>
      <span style={{ fontSize: 11, color: changed ? "#4ade80" : active ? "#3b82f6" : "#1e3a5f" }}>◆</span>
      <span style={{ fontSize: 12, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: active ? "#93c5fd" : "#4b5563", fontFamily: "monospace", letterSpacing: "-0.01em" }}>{name}</span>
      {criticalCount > 0 && <span style={{ fontSize: 10, fontWeight: 700, background: "rgba(248,113,113,0.15)", color: "#f87171", borderRadius: 4, padding: "1px 5px", flexShrink: 0 }}>{criticalCount}</span>}
      {issueCount > 0 && criticalCount === 0 && <span style={{ fontSize: 10, color: "#1e3a5f", flexShrink: 0 }}>{issueCount}</span>}
    </div>
  );
}

function ReviewCard({ review, enabled, onToggle, onEdit, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(review.comment);
  const m = SEV[review.severity] || SEV.info;
  return (
    <div style={{ borderRadius: 8, border: `1px solid ${enabled ? "#1a2a3f" : "#0d1520"}`, background: enabled ? "#080e1a" : "#050810", marginBottom: 8, overflow: "hidden", opacity: enabled ? 1 : 0.4, transition: "opacity 0.15s, border-color 0.15s" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "11px 13px" }}>
        <input type="checkbox" checked={enabled} onChange={onToggle} style={{ marginTop: 2, flexShrink: 0, accentColor: "#3b82f6", cursor: "pointer", width: 13, height: 13 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, flexWrap: "wrap" }}>
            <SevBadge sev={review.severity} />
            <span style={{ fontSize: 11, color: "#1e3a5f", fontFamily: "monospace" }}>line {review.line}</span>
            <span style={{ fontSize: 10, color: m.color, background: m.bg, padding: "1px 6px", borderRadius: 3, border: `1px solid ${m.border}`, letterSpacing: "0.03em" }}>{review.category}</span>
          </div>
          {editing ? (
            <div>
              <textarea value={draft} onChange={e => setDraft(e.target.value)} autoFocus
                style={{ width: "100%", minHeight: 60, resize: "vertical", background: "#0a1628", border: "1px solid #1e3a5f", borderRadius: 6, color: "#c9d5e3", fontSize: 12, padding: "7px 9px", fontFamily: "inherit", outline: "none", boxSizing: "border-box", display: "block" }} />
              <div style={{ display: "flex", gap: 6, marginTop: 7 }}>
                <button onClick={() => { onEdit(draft); setEditing(false); }} style={{ padding: "4px 11px", fontSize: 11, background: "#0d1f3c", border: "1px solid #1d4ed8", borderRadius: 5, color: "#60a5fa", cursor: "pointer" }}>Save</button>
                <button onClick={() => { setDraft(review.comment); setEditing(false); }} style={{ padding: "4px 11px", fontSize: 11, background: "transparent", border: "1px solid #1a2a3f", borderRadius: 5, color: "#4b5563", cursor: "pointer" }}>Cancel</button>
              </div>
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.65, color: "#94a3b8" }}>{review.comment}</p>
          )}
        </div>
        <div style={{ display: "flex", gap: 1, flexShrink: 0 }}>
          {!editing && <button onClick={() => setEditing(true)} title="Edit" style={{ background: "none", border: "none", cursor: "pointer", color: "#1e3a5f", padding: "3px 5px", borderRadius: 4, fontSize: 13, lineHeight: 1, transition: "color 0.1s" }} onMouseEnter={e => e.target.style.color = "#64748b"} onMouseLeave={e => e.target.style.color = "#1e3a5f"}>✎</button>}
          <button onClick={onRemove} title="Remove" style={{ background: "none", border: "none", cursor: "pointer", color: "#1e3a5f", padding: "3px 5px", borderRadius: 4, fontSize: 15, lineHeight: 1, transition: "color 0.1s" }} onMouseEnter={e => e.target.style.color = "#f87171"} onMouseLeave={e => e.target.style.color = "#1e3a5f"}>×</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [step, setStep] = useState("upload");
  const [files, setFiles] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [aProgress, setAProgress] = useState({ msg: "", cur: 0, total: 0 });
  const [reviewsByFile, setReviewsByFile] = useState({});
  const [enabledMap, setEnabledMap] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);
  const [implementing, setImplementing] = useState(false);
  const [iProgress, setIProgress] = useState({ msg: "", cur: 0, total: 0 });
  const [resultFiles, setResultFiles] = useState({});
  const [viewMode, setViewMode] = useState("code");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const loadFiles = (fileList) => {
    const cs = Array.from(fileList).filter(f => f.name.endsWith(".cs"));
    if (!cs.length) return;
    Promise.all(cs.map(f => new Promise(res => { const r = new FileReader(); r.onload = ev => res({ name: f.name, content: ev.target.result }); r.readAsText(f); }))).then(loaded => {
      setFiles(loaded); setSelectedFile(loaded[0]?.name || null); setStep("ready");
      setReviewsByFile({}); setEnabledMap({}); setResultFiles({});
    });
  };

  const analyze = useCallback(async () => {
    setAnalyzing(true); setError("");
    const allReviews = {}, allEnabled = {};
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setAProgress({ msg: f.name, cur: i + 1, total: files.length });
      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 2000,
            system: `Senior C# code reviewer. Return a JSON array. Each item: { "line": number, "severity": "critical"|"warning"|"info", "category": string, "comment": string }. Return ONLY raw JSON array, no markdown.`,
            messages: [{ role: "user", content: `Review "${f.name}":\n\n${f.content}` }] }),
        });
        const data = await res.json();
        const raw = (data.content?.find(b => b.type === "text")?.text || "[]").replace(/^```[\w]*\n?/, "").replace(/\n?```$/, "").trim();
        let parsed = []; try { parsed = JSON.parse(raw); } catch {}
        allReviews[f.name] = parsed.map((r, idx) => ({ ...r, id: `${f.name}__${idx}` }));
        parsed.forEach((_, idx) => { allEnabled[`${f.name}__${idx}`] = true; });
      } catch { allReviews[f.name] = []; }
    }
    setReviewsByFile(allReviews); setEnabledMap(allEnabled);
    setAnalyzing(false); setAProgress({ msg: "", cur: 0, total: 0 }); setStep("triage");
  }, [files]);

  const implement = useCallback(async () => {
    setImplementing(true); setError("");
    const results = {};
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const active = (reviewsByFile[f.name] || []).filter(r => enabledMap[r.id]);
      setIProgress({ msg: f.name, cur: i + 1, total: files.length });
      if (!active.length) { results[f.name] = { updated: f.content, original: f.content, changed: false }; continue; }
      const comments = active.map(r => `Line ${r.line} [${r.severity}/${r.category}]: ${r.comment}`).join("\n");
      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 4096,
            system: "Expert C# developer. Implement ALL review comments. Return ONLY raw C# code, no markdown.",
            messages: [{ role: "user", content: `File: ${f.name}\n\n${f.content}\n\nComments:\n${comments}\n\nReturn updated C# only.` }] }),
        });
        const data = await res.json();
        const raw = (data.content?.find(b => b.type === "text")?.text || f.content).replace(/^```[\w]*\n?/, "").replace(/\n?```$/, "").trim();
        results[f.name] = { updated: raw, original: f.content, changed: true };
      } catch { results[f.name] = { updated: f.content, original: f.content, changed: false }; }
    }
    setResultFiles(results); setImplementing(false); setIProgress({ msg: "", cur: 0, total: 0 }); setStep("done");
  }, [files, reviewsByFile, enabledMap]);

  const downloadFile = (fname) => {
    const content = resultFiles[fname]?.updated || files.find(f => f.name === fname)?.content || "";
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([content], { type: "text/plain" })), download: fname });
    a.click(); URL.revokeObjectURL(a.href);
  };
  const reset = () => { setStep("upload"); setFiles([]); setReviewsByFile({}); setEnabledMap({}); setResultFiles({}); setSelectedFile(null); setError(""); };

  const totalIssues = Object.values(reviewsByFile).flat().length;
  const enabledCount = Object.values(enabledMap).filter(Boolean).length;
  const criticalCount = Object.values(reviewsByFile).flat().filter(r => r.severity === "critical").length;
  const changedCount = Object.values(resultFiles).filter(r => r.changed).length;
  const selFile = files.find(f => f.name === selectedFile);
  const selReviews = reviewsByFile[selectedFile] || [];
  const selResult = resultFiles[selectedFile];

  const stepOrd = { upload: 0, ready: 0, analyzing: 1, triage: 2, implementing: 3, done: 4 };
  const curOrd = stepOrd[step] || 0;

  const NAV_STEPS = [
    { key: "upload", label: "Upload", ord: 0 },
    { key: "triage", label: "Review issues", ord: 2 },
    { key: "done",   label: "Done", ord: 4 },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#020817", color: "#e2e8f0", fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button { cursor: pointer; transition: opacity 0.12s, transform 0.1s; font-family: inherit; }
        button:hover { opacity: 0.85; }
        button:active { transform: scale(0.97); }
        ::selection { background: #1d4ed8; color: #fff; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 3px; }
      `}</style>

      <header style={{ height: 54, borderBottom: "1px solid #0c1524", background: "#020817", display: "flex", alignItems: "center", padding: "0 24px", gap: 18, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: "#0d1f3c", border: "1px solid #1d4ed8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#60a5fa", letterSpacing: "-0.05em" }}>C#</div>
          <span style={{ fontWeight: 600, fontSize: 14, letterSpacing: "-0.02em", color: "#e2e8f0" }}>CSharp Reviewer</span>
          <span style={{ fontSize: 10, padding: "1px 6px", background: "#0d1f3c", border: "1px solid #1d4ed8", borderRadius: 4, color: "#3b82f6", fontWeight: 600, letterSpacing: "0.04em" }}>AI</span>
        </div>

        <div style={{ width: 1, height: 22, background: "#0c1524" }} />

        <nav style={{ display: "flex", alignItems: "center", gap: 2 }}>
          {NAV_STEPS.map(({ key, label, ord }, i, arr) => {
            const done = curOrd > ord + 0.5;
            const active = curOrd >= ord - 0.5 && curOrd <= ord + 1.4;
            return (
              <div key={key} style={{ display: "flex", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 9px", borderRadius: 6, background: active ? "rgba(29,78,216,0.12)" : "transparent" }}>
                  <div style={{ width: 17, height: 17, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, background: done ? "rgba(74,222,128,0.15)" : active ? "rgba(59,130,246,0.2)" : "#0c1524", color: done ? "#4ade80" : active ? "#60a5fa" : "#1e293b", border: `1px solid ${done ? "#166534" : active ? "#1d4ed8" : "#0c1524"}` }}>
                    {done ? "✓" : i + 1}
                  </div>
                  <span style={{ fontSize: 12, color: active ? "#93c5fd" : done ? "#34d399" : "#1e3a5f", fontWeight: active ? 500 : 400 }}>{label}</span>
                </div>
                {i < arr.length - 1 && <div style={{ width: 20, height: 1, background: "#0c1524", margin: "0 1px" }} />}
              </div>
            );
          })}
        </nav>

        {files.length > 0 && step !== "upload" && (
          <div style={{ marginLeft: "auto", display: "flex", gap: 5, alignItems: "center" }}>
            {files.map(f => (
              <span key={f.name} style={{ fontSize: 10, padding: "2px 7px", background: "#070f1c", border: "1px solid #0c1524", borderRadius: 4, color: "#1e3a5f", fontFamily: "monospace" }}>{f.name}</span>
            ))}
          </div>
        )}
      </header>

      <main style={{ maxWidth: 980, margin: "0 auto", padding: "40px 24px" }}>

        {step === "upload" && (
          <div style={{ maxWidth: 500, margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: 36 }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: "#0d1f3c", border: "1px solid #1d4ed8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, margin: "0 auto 16px" }}>🔍</div>
              <h1 style={{ fontSize: 22, fontWeight: 600, margin: "0 0 10px", letterSpacing: "-0.03em", color: "#f1f5f9" }}>Automated C# code review</h1>
              <p style={{ fontSize: 13.5, color: "#475569", lineHeight: 1.65 }}>Upload your entire project. Claude reads every file, surfaces issues by severity, and implements fixes — all in one automated pass.</p>
            </div>

            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); loadFiles(e.dataTransfer.files); }}
              onClick={() => fileRef.current?.click()}
              style={{ border: `2px dashed ${dragOver ? "#3b82f6" : "#0c1524"}`, borderRadius: 14, padding: "44px 24px", textAlign: "center", cursor: "pointer", background: dragOver ? "rgba(29,78,216,0.04)" : "#050d1a", transition: "all 0.15s", marginBottom: 14 }}
            >
              <div style={{ fontSize: 30, marginBottom: 12 }}>📁</div>
              <p style={{ fontWeight: 500, fontSize: 14, color: "#94a3b8", marginBottom: 5 }}>Drop .cs files here or click to browse</p>
              <p style={{ fontSize: 12, color: "#1e3a5f" }}>Hold Ctrl / Cmd to select multiple files</p>
              <input ref={fileRef} type="file" accept=".cs" multiple style={{ display: "none" }} onChange={e => loadFiles(e.target.files)} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div style={{ flex: 1, height: 1, background: "#0c1524" }} />
              <span style={{ fontSize: 11, color: "#1e293b", letterSpacing: "0.04em" }}>OR</span>
              <div style={{ flex: 1, height: 1, background: "#0c1524" }} />
            </div>

            <button onClick={() => { setFiles(SAMPLE_FILES); setSelectedFile(SAMPLE_FILES[0].name); setStep("ready"); }}
              style={{ width: "100%", padding: "11px", background: "#070f1c", border: "1px solid #0c1524", borderRadius: 9, color: "#64748b", fontSize: 13, fontWeight: 500 }}>
              Try with sample project (3 files: OrderProcessor · UserRepository · NotificationService)
            </button>
          </div>
        )}

        {step === "ready" && (
          <div style={{ maxWidth: 500, margin: "0 auto" }}>
            <div style={{ background: "#050d1a", border: "1px solid #0c1524", borderRadius: 12, overflow: "hidden", marginBottom: 20 }}>
              <div style={{ padding: "10px 16px", borderBottom: "1px solid #0c1524", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, color: "#1e3a5f", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em" }}>Project files</span>
                <span style={{ fontSize: 10, color: "#1e293b", marginLeft: "auto" }}>{files.length} file{files.length > 1 ? "s" : ""}</span>
              </div>
              {files.map((f, i) => (
                <div key={f.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderBottom: i < files.length - 1 ? "1px solid #0a1424" : "none" }}>
                  <span style={{ color: "#1d4ed8", fontSize: 10 }}>◆</span>
                  <span style={{ fontFamily: "monospace", fontSize: 13, color: "#93c5fd", flex: 1 }}>{f.name}</span>
                  <span style={{ fontSize: 11, color: "#1e3a5f" }}>{f.content.split("\n").length} lines</span>
                </div>
              ))}
            </div>
            <button onClick={analyze}
              style={{ width: "100%", padding: "13px", background: "#0d1f3c", border: "1px solid #1d4ed8", borderRadius: 10, color: "#60a5fa", fontSize: 14, fontWeight: 600, letterSpacing: "-0.01em", marginBottom: 10 }}>
              ✦ Analyze {files.length} file{files.length > 1 ? "s" : ""} with Claude
            </button>
            <button onClick={reset} style={{ width: "100%", padding: "9px", background: "transparent", border: "none", color: "#1e293b", fontSize: 12 }}>
              ← Upload different files
            </button>
          </div>
        )}

        {analyzing && (
          <div style={{ maxWidth: 380, margin: "60px auto", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}><Spinner size={28} /></div>
            <p style={{ fontWeight: 500, marginBottom: 5, fontSize: 15, color: "#f1f5f9" }}>Analyzing codebase...</p>
            <p style={{ color: "#1e3a5f", fontSize: 12, marginBottom: 20, fontFamily: "monospace" }}>{aProgress.msg}</p>
            <ProgressBar cur={aProgress.cur} total={aProgress.total} />
            <p style={{ fontSize: 11, color: "#1e293b", marginTop: 8 }}>{aProgress.cur} / {aProgress.total} files complete</p>
          </div>
        )}

        {step === "triage" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 22 }}>
              {[
                { label: "Files", value: files.length, color: "#60a5fa", dim: "#0d1f3c" },
                { label: "Issues found", value: totalIssues, color: "#e2e8f0", dim: "#0f172a" },
                { label: "Critical", value: criticalCount, color: "#f87171", dim: "#1a0f0f" },
                { label: "Selected", value: enabledCount, color: "#4ade80", dim: "#0a1a0f" },
              ].map(({ label, value, color, dim }) => (
                <div key={label} style={{ background: dim, border: "1px solid #0c1524", borderRadius: 10, padding: "14px 16px" }}>
                  <p style={{ fontSize: 10, color: "#1e3a5f", textTransform: "uppercase", letterSpacing: "0.07em", fontWeight: 700, marginBottom: 5 }}>{label}</p>
                  <p style={{ fontSize: 28, fontWeight: 600, color, letterSpacing: "-0.03em" }}>{value}</p>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 14, minHeight: 520 }}>
              <div style={{ width: 188, flexShrink: 0 }}>
                <p style={{ fontSize: 10, color: "#1e293b", margin: "0 0 8px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Project files</p>
                {files.map(f => {
                  const issues = (reviewsByFile[f.name] || []).length;
                  const crit = (reviewsByFile[f.name] || []).filter(r => r.severity === "critical").length;
                  return <FileTab key={f.name} name={f.name} active={selectedFile === f.name} changed={false} criticalCount={crit} issueCount={issues} onClick={() => setSelectedFile(f.name)} />;
                })}
              </div>

              <div style={{ flex: 1, minWidth: 0, background: "#040b16", border: "1px solid #0c1524", borderRadius: 12, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <div style={{ padding: "11px 16px", borderBottom: "1px solid #0c1524", background: "#050d1a", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span style={{ fontFamily: "monospace", fontSize: 13, color: "#60a5fa" }}>{selectedFile}</span>
                  <span style={{ fontSize: 11, color: "#1e3a5f" }}>{selReviews.length} issue{selReviews.length !== 1 ? "s" : ""}</span>
                  <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                    <button onClick={() => setEnabledMap(m => { const n = { ...m }; selReviews.forEach(r => { n[r.id] = true; }); return n; })} style={{ fontSize: 11, padding: "3px 8px", background: "transparent", border: "1px solid #0c1524", borderRadius: 5, color: "#1e293b" }}>All on</button>
                    <button onClick={() => setEnabledMap(m => { const n = { ...m }; selReviews.forEach(r => { n[r.id] = false; }); return n; })} style={{ fontSize: 11, padding: "3px 8px", background: "transparent", border: "1px solid #0c1524", borderRadius: 5, color: "#1e293b" }}>All off</button>
                  </div>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
                  {selReviews.length === 0 ? (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 70, color: "#0c1524" }}>
                      <div style={{ fontSize: 36, marginBottom: 10 }}>✓</div>
                      <p style={{ color: "#1e293b", fontSize: 13 }}>No issues detected in this file</p>
                    </div>
                  ) : selReviews.map((r, idx) => (
                    <ReviewCard key={r.id} review={r} enabled={!!enabledMap[r.id]}
                      onToggle={() => setEnabledMap(m => ({ ...m, [r.id]: !m[r.id] }))}
                      onEdit={text => setReviewsByFile(prev => { const arr = [...(prev[selectedFile] || [])]; arr[idx] = { ...arr[idx], comment: text }; return { ...prev, [selectedFile]: arr }; })}
                      onRemove={() => setReviewsByFile(prev => ({ ...prev, [selectedFile]: (prev[selectedFile] || []).filter((_, i) => i !== idx) }))}
                    />
                  ))}
                </div>
              </div>
            </div>

            {error && <div style={{ marginTop: 12, padding: "10px 14px", background: "rgba(248,113,113,0.07)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: 7, color: "#fca5a5", fontSize: 12 }}>{error}</div>}

            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button onClick={() => { setStep("ready"); setReviewsByFile({}); setEnabledMap({}); }} style={{ padding: "10px 16px", background: "#050d1a", border: "1px solid #0c1524", borderRadius: 8, color: "#4b5563", fontSize: 13 }}>↺ Re-analyze</button>
              <button onClick={implement} disabled={enabledCount === 0}
                style={{ flex: 1, padding: "11px", background: enabledCount > 0 ? "#0a1f12" : "#050d1a", border: `1px solid ${enabledCount > 0 ? "#166534" : "#0c1524"}`, borderRadius: 8, color: enabledCount > 0 ? "#4ade80" : "#1e293b", fontSize: 13, fontWeight: 600, opacity: enabledCount === 0 ? 0.5 : 1, cursor: enabledCount === 0 ? "not-allowed" : "pointer" }}>
                ✦ Implement {enabledCount} fix{enabledCount !== 1 ? "es" : ""} across {files.length} file{files.length > 1 ? "s" : ""}
              </button>
            </div>
          </div>
        )}

        {implementing && (
          <div style={{ maxWidth: 380, margin: "60px auto", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}><Spinner color="#4ade80" size={28} /></div>
            <p style={{ fontWeight: 500, marginBottom: 5, fontSize: 15, color: "#f1f5f9" }}>Implementing fixes...</p>
            <p style={{ color: "#1e3a5f", fontSize: 12, marginBottom: 20, fontFamily: "monospace" }}>{iProgress.msg}</p>
            <ProgressBar cur={iProgress.cur} total={iProgress.total} color="linear-gradient(90deg,#166534,#059669)" />
            <p style={{ fontSize: 11, color: "#1e293b", marginTop: 8 }}>{iProgress.cur} / {iProgress.total} files complete</p>
          </div>
        )}

        {step === "done" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 16px", marginBottom: 20, background: "rgba(74,222,128,0.05)", border: "1px solid #166534", borderRadius: 8 }}>
              <span style={{ color: "#4ade80", fontSize: 17 }}>✓</span>
              <span style={{ fontSize: 13, color: "#6ee7b7", fontWeight: 500 }}>{changedCount} file{changedCount !== 1 ? "s" : ""} updated — {enabledCount} fix{enabledCount !== 1 ? "es" : ""} applied</span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <button onClick={reset} style={{ fontSize: 11, padding: "5px 11px", background: "transparent", border: "1px solid #0c1524", borderRadius: 6, color: "#4b5563" }}>New project</button>
                <button onClick={() => files.forEach(f => downloadFile(f.name))} style={{ fontSize: 12, padding: "5px 14px", background: "#0a1f12", border: "1px solid #166534", borderRadius: 6, color: "#4ade80", fontWeight: 600 }}>↓ Download all</button>
              </div>
            </div>

            <div style={{ display: "flex", gap: 14 }}>
              <div style={{ width: 188, flexShrink: 0 }}>
                <p style={{ fontSize: 10, color: "#1e293b", margin: "0 0 8px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Updated files</p>
                {files.map(f => (
                  <FileTab key={f.name} name={f.name} active={selectedFile === f.name} changed={resultFiles[f.name]?.changed} criticalCount={0} issueCount={0} onClick={() => setSelectedFile(f.name)} />
                ))}
              </div>

              <div style={{ flex: 1, minWidth: 0, background: "#040b16", border: "1px solid #0c1524", borderRadius: 12, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <div style={{ padding: "11px 16px", borderBottom: "1px solid #0c1524", background: "#050d1a", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span style={{ fontFamily: "monospace", fontSize: 13, color: "#60a5fa" }}>{selectedFile}</span>
                  {selResult?.changed && <span style={{ fontSize: 10, fontWeight: 700, background: "rgba(74,222,128,0.1)", color: "#4ade80", border: "1px solid #166534", borderRadius: 4, padding: "2px 7px" }}>UPDATED</span>}
                  <div style={{ marginLeft: "auto", display: "flex", gap: 7 }}>
                    <button onClick={() => setViewMode(v => v === "code" ? "diff" : "code")} style={{ fontSize: 11, padding: "3px 9px", background: viewMode === "diff" ? "#0d1f3c" : "transparent", border: `1px solid ${viewMode === "diff" ? "#1d4ed8" : "#0c1524"}`, borderRadius: 5, color: viewMode === "diff" ? "#60a5fa" : "#1e293b" }}>
                      {viewMode === "diff" ? "Code view" : "Diff view"}
                    </button>
                    <button onClick={() => downloadFile(selectedFile)} style={{ fontSize: 11, padding: "3px 11px", background: "#0d1f3c", border: "1px solid #1d4ed8", borderRadius: 5, color: "#60a5fa", fontWeight: 500 }}>↓ .cs</button>
                  </div>
                </div>
                <div style={{ overflowY: "auto", maxHeight: 520, padding: "12px 0" }}>
                  {viewMode === "diff" && selResult ? <DiffPanel original={selResult.original} updated={selResult.updated} /> : <CodePanel code={selResult?.updated || selFile?.content || ""} />}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
