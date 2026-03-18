import { useState, useEffect, useCallback } from "react";
import { supabase } from "./supabase.js";

const ADMIN_KEY = "wenxue2026"; // 管理密钥，可自行修改

const categories = ["古代文学", "现当代文学", "外国文学", "文学理论", "语言学", "其他"];

export default function App() {
  const [view, setView] = useState("home");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminInput, setAdminInput] = useState("");
  const [submitForm, setSubmitForm] = useState({ name: "", category: "古代文学", title: "", content: "" });
  const [answerDraft, setAnswerDraft] = useState({});
  const [filterCat, setFilterCat] = useState("全部");
  const [searchText, setSearchText] = useState("");
  const [toast, setToast] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2200);
  };

  // ========== 数据读取 ==========

  // 学生端：只拉取已发布的
  const loadPublished = useCallback(async () => {
    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .in("status", ["approved", "answered"])
      .order("created_at", { ascending: false });
    if (!error && data) setQuestions(prev => {
      // 合并管理端可能已有的数据
      const pubIds = new Set(data.map(q => q.id));
      const adminOnly = prev.filter(q => !pubIds.has(q.id) && q.status !== "approved" && q.status !== "answered");
      return [...adminOnly, ...data];
    });
    setLoading(false);
  }, []);

  // 管理端：拉取全部
  const loadAll = useCallback(async () => {
    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setQuestions(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (view === "admin" && adminAuth) {
      loadAll();
    } else {
      loadPublished();
    }
  }, [view, adminAuth, loadPublished, loadAll]);

  // ========== 学生提问 ==========
  const handleSubmit = async () => {
    if (!submitForm.title.trim() || !submitForm.content.trim()) {
      showToast("请填写标题和内容", "error");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("questions").insert({
      name: submitForm.name.trim() || "匿名同学",
      category: submitForm.category,
      title: submitForm.title.trim(),
      content: submitForm.content.trim(),
      status: "pending",
    });
    setSubmitting(false);
    if (error) {
      showToast("提交失败，请重试", "error");
      return;
    }
    setSubmitForm({ name: "", category: "古代文学", title: "", content: "" });
    showToast("提问成功，等待审核发布");
    setView("home");
  };

  // ========== 管理操作 ==========
  const updateStatus = async (id, status) => {
    const { error } = await supabase.from("questions").update({ status }).eq("id", id);
    if (!error) {
      setQuestions(qs => qs.map(q => q.id === id ? { ...q, status } : q));
      showToast(status === "approved" ? "已通过审核" : "已驳回");
    }
  };

  const handleAnswer = async (id) => {
    const text = answerDraft[id];
    if (!text?.trim()) return;
    const { error } = await supabase.from("questions").update({
      answer: text.trim(),
      answered_by: "蟾宫缀文",
      answered_at: new Date().toISOString(),
      status: "answered",
    }).eq("id", id);
    if (!error) {
      setQuestions(qs => qs.map(q => q.id === id ? {
        ...q, answer: text.trim(), answered_by: "蟾宫缀文",
        answered_at: new Date().toISOString(), status: "answered"
      } : q));
      setAnswerDraft(d => ({ ...d, [id]: "" }));
      showToast("回答已发布");
    }
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from("questions").delete().eq("id", id);
    if (!error) {
      setQuestions(qs => qs.filter(q => q.id !== id));
      showToast("已删除");
    }
  };

  // ========== 筛选逻辑 ==========
  const published = questions.filter(q => q.status === "approved" || q.status === "answered");
  const filtered = published.filter(q => {
    const catOk = filterCat === "全部" || q.category === filterCat;
    const searchOk = !searchText || q.title.includes(searchText) || q.content.includes(searchText);
    return catOk && searchOk;
  });
  const pending = questions.filter(q => q.status === "pending");

  const formatDate = (d) => {
    if (!d) return "";
    const dt = new Date(d);
    return `${dt.getMonth() + 1}月${dt.getDate()}日`;
  };

  const statusLabel = { pending: "待审核", approved: "已发布", answered: "已解答", rejected: "已驳回" };
  const statusColor = { pending: "#c59a3e", approved: "#4a8c6f", answered: "#3a6b9f", rejected: "#b5544a" };

  // ========== 渲染 ==========
  if (loading) return (
    <div style={s.loadingWrap}>
      <div style={s.spinner} />
      <p style={{ color: "#a09880", fontFamily: "'Noto Serif SC', serif", marginTop: 12 }}>加载中…</p>
    </div>
  );

  return (
    <div style={s.container}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;500;600;700&family=ZCOOL+XiaoWei&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; -webkit-font-smoothing: antialiased; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
        @keyframes toastIn { from { opacity:0; transform:translateY(-20px) } to { opacity:1; transform:translateY(0) } }
        @keyframes spin { to { transform: rotate(360deg) } }
        textarea:focus, input:focus, select:focus { outline: none; border-color: #8b6914 !important; }
        ::selection { background: #e8d5a3; }
      `}</style>

      {toast && (
        <div style={{ ...s.toast, background: toast.type === "error" ? "#b5544a" : "#4a8c6f" }}>
          {toast.msg}
        </div>
      )}

      {/* ===== Header ===== */}
      <header style={s.header}>
        <div style={s.headerInner}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <h1 style={s.logo} onClick={() => { setView("home"); setAdminAuth(false); }}>蟾宫问答</h1>
            <span style={s.subtitle}>文学考研互助平台</span>
          </div>
          <nav style={s.nav}>
            {[["home", "问答广场"], ["ask", "我要提问"], ["admin", "管理后台"]].map(([key, label]) => (
              <button key={key} onClick={() => setView(key)}
                style={view === key ? s.navActive : s.navBtn}>
                {label}
                {key === "admin" && pending.length > 0 && <span style={s.badge}>{pending.length}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main style={s.main}>

        {/* ===== 问答广场 ===== */}
        {view === "home" && (
          <div style={{ animation: "fadeUp .4s ease" }}>
            <div style={s.filterBar}>
              <div style={s.catTabs}>
                {["全部", ...categories].map(c => (
                  <button key={c} onClick={() => setFilterCat(c)}
                    style={filterCat === c ? s.catActive : s.catBtn}>{c}</button>
                ))}
              </div>
              <input placeholder="搜索问题…" value={searchText}
                onChange={e => setSearchText(e.target.value)} style={s.searchInput} />
            </div>

            {filtered.length === 0 ? (
              <div style={s.empty}>
                <p style={{ fontSize: 42 }}>📚</p>
                <p style={{ color: "#999", fontFamily: "'Noto Serif SC', serif" }}>暂无问答，快来提第一个问题吧</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {filtered.map((q, i) => (
                  <div key={q.id} style={{ ...s.card, animationDelay: `${i * 0.06}s` }}
                    onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}>
                    <div style={s.cardTop}>
                      <span style={{ ...s.catTag, background: q.status === "answered" ? "#e8f0f5" : "#faf3e0", color: q.status === "answered" ? "#3a6b9f" : "#8b6914" }}>
                        {q.category}
                      </span>
                      <span style={{ ...s.statusDot, background: statusColor[q.status] }}>{statusLabel[q.status]}</span>
                    </div>
                    <h3 style={s.cardTitle}>{q.title}</h3>
                    <p style={{ ...s.cardContent, WebkitLineClamp: expandedId === q.id ? 999 : 3 }}>{q.content}</p>
                    <div style={s.cardMeta}>
                      <span>{q.name}</span>
                      <span>{formatDate(q.created_at)}</span>
                    </div>
                    {q.status === "answered" && (
                      <div style={s.answerBox}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: "#8b6914" }}>✦ 解答</span>
                          <span style={{ fontSize: 12, color: "#999" }}>{q.answered_by} · {formatDate(q.answered_at)}</span>
                        </div>
                        <p style={{ ...s.answerText, WebkitLineClamp: expandedId === q.id ? 999 : 4 }}>{q.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== 提问页 ===== */}
        {view === "ask" && (
          <div style={{ ...s.formWrap, animation: "fadeUp .4s ease" }}>
            <h2 style={s.formTitle}>提交你的问题</h2>
            <p style={s.formDesc}>问题经审核后将在广场展示，我们会尽快解答</p>
            <div style={s.formRow}>
              <label style={s.label}>昵称（选填）</label>
              <input placeholder="匿名同学" value={submitForm.name}
                onChange={e => setSubmitForm(f => ({ ...f, name: e.target.value }))} style={s.input} />
            </div>
            <div style={s.formRow}>
              <label style={s.label}>分类</label>
              <select value={submitForm.category}
                onChange={e => setSubmitForm(f => ({ ...f, category: e.target.value }))} style={s.select}>
                {categories.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={s.formRow}>
              <label style={s.label}>问题标题 *</label>
              <input placeholder="一句话概括你的问题" value={submitForm.title}
                onChange={e => setSubmitForm(f => ({ ...f, title: e.target.value }))} style={s.input} />
            </div>
            <div style={s.formRow}>
              <label style={s.label}>详细描述 *</label>
              <textarea placeholder="描述你的困惑，尽量提供背景信息…" value={submitForm.content}
                onChange={e => setSubmitForm(f => ({ ...f, content: e.target.value }))} style={s.textarea} rows={6} />
            </div>
            <button onClick={handleSubmit} disabled={submitting}
              style={{ ...s.submitBtn, opacity: submitting ? 0.6 : 1 }}>
              {submitting ? "提交中…" : "提交问题"}
            </button>
          </div>
        )}

        {/* ===== 管理后台 ===== */}
        {view === "admin" && !adminAuth && (
          <div style={{ ...s.formWrap, animation: "fadeUp .4s ease", maxWidth: 380 }}>
            <h2 style={s.formTitle}>管理员验证</h2>
            <div style={s.formRow}>
              <label style={s.label}>请输入管理密钥</label>
              <input type="password" value={adminInput}
                onChange={e => setAdminInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && adminInput === ADMIN_KEY) { setAdminAuth(true); setAdminInput(""); } }}
                placeholder="••••••••" style={s.input} />
            </div>
            <button onClick={() => {
              if (adminInput === ADMIN_KEY) { setAdminAuth(true); setAdminInput(""); }
              else showToast("密钥错误", "error");
            }} style={s.submitBtn}>进入后台</button>
          </div>
        )}

        {view === "admin" && adminAuth && (
          <div style={{ animation: "fadeUp .4s ease" }}>
            <div style={s.adminHeader}>
              <h2 style={s.formTitle}>管理后台</h2>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={s.statChip}>📋 待审 {pending.length}</span>
                <span style={s.statChip}>✅ 已发布 {questions.filter(q => q.status === "approved").length}</span>
                <span style={s.statChip}>💬 已解答 {questions.filter(q => q.status === "answered").length}</span>
              </div>
            </div>

            {pending.length > 0 && (
              <>
                <h3 style={s.sectionTitle}>待审核 ({pending.length})</h3>
                {pending.map(q => (
                  <div key={q.id} style={s.adminCard}>
                    <div style={s.cardTop}>
                      <span style={{ ...s.catTag, background: "#faf3e0", color: "#8b6914" }}>{q.category}</span>
                      <span style={{ fontSize: 12, color: "#999" }}>{q.name} · {formatDate(q.created_at)}</span>
                    </div>
                    <h3 style={s.cardTitle}>{q.title}</h3>
                    <p style={{ ...s.cardContent, WebkitLineClamp: 999 }}>{q.content}</p>
                    <div style={s.actions}>
                      <button onClick={() => updateStatus(q.id, "approved")} style={s.approveBtn}>✓ 通过</button>
                      <button onClick={() => updateStatus(q.id, "rejected")} style={s.rejectBtn}>✗ 驳回</button>
                      <button onClick={() => handleDelete(q.id)} style={s.deleteBtn}>删除</button>
                    </div>
                  </div>
                ))}
              </>
            )}

            {questions.filter(q => q.status === "approved").length > 0 && (
              <>
                <h3 style={s.sectionTitle}>待解答</h3>
                {questions.filter(q => q.status === "approved").map(q => (
                  <div key={q.id} style={s.adminCard}>
                    <div style={s.cardTop}>
                      <span style={{ ...s.catTag, background: "#e8f0f5", color: "#3a6b9f" }}>{q.category}</span>
                      <span style={{ fontSize: 12, color: "#999" }}>{q.name} · {formatDate(q.created_at)}</span>
                    </div>
                    <h3 style={s.cardTitle}>{q.title}</h3>
                    <p style={{ ...s.cardContent, WebkitLineClamp: 999 }}>{q.content}</p>
                    <textarea placeholder="输入解答…" value={answerDraft[q.id] || ""}
                      onChange={e => setAnswerDraft(d => ({ ...d, [q.id]: e.target.value }))}
                      style={s.textarea} rows={4} />
                    <div style={s.actions}>
                      <button onClick={() => handleAnswer(q.id)} style={s.approveBtn}>发布解答</button>
                      <button onClick={() => handleDelete(q.id)} style={s.deleteBtn}>删除</button>
                    </div>
                  </div>
                ))}
              </>
            )}

            {questions.filter(q => q.status === "answered").length > 0 && (
              <>
                <h3 style={s.sectionTitle}>已解答</h3>
                {questions.filter(q => q.status === "answered").map(q => (
                  <div key={q.id} style={{ ...s.adminCard, opacity: 0.85 }}>
                    <div style={s.cardTop}>
                      <span style={{ ...s.catTag, background: "#e8f0f5", color: "#3a6b9f" }}>{q.category}</span>
                      <span style={{ fontSize: 12, color: "#999" }}>{q.name}</span>
                    </div>
                    <h3 style={s.cardTitle}>{q.title}</h3>
                    <div style={{ ...s.answerBox, marginTop: 8 }}>
                      <p style={s.answerText}>{q.answer}</p>
                    </div>
                    <div style={s.actions}>
                      <button onClick={() => handleDelete(q.id)} style={s.deleteBtn}>删除</button>
                    </div>
                  </div>
                ))}
              </>
            )}

            {questions.length === 0 && (
              <div style={s.empty}>
                <p style={{ color: "#999", fontFamily: "'Noto Serif SC', serif" }}>暂无任何问题</p>
              </div>
            )}
          </div>
        )}
      </main>

      <footer style={s.footer}>蟾宫缀文 · 文学考研问答平台</footer>
    </div>
  );
}

// ========== 样式 ==========
const s = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(170deg, #fdf8ef 0%, #f5efe3 40%, #eee8da 100%)",
    fontFamily: "'Noto Serif SC', 'Songti SC', serif",
    color: "#2c2416",
  },
  loadingWrap: {
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    minHeight: "100vh",
  },
  spinner: {
    width: 24, height: 24, border: "2.5px solid #e8dcc8", borderTopColor: "#8b6914",
    borderRadius: "50%", animation: "spin .8s linear infinite",
  },
  toast: {
    position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
    padding: "10px 24px", borderRadius: 8, color: "#fff", fontSize: 14,
    fontFamily: "'Noto Serif SC', serif", zIndex: 999,
    boxShadow: "0 4px 20px rgba(0,0,0,.15)", animation: "toastIn .3s ease",
  },
  header: {
    background: "rgba(253,248,239,.88)", backdropFilter: "blur(12px)",
    borderBottom: "1px solid #e8dcc8", position: "sticky", top: 0, zIndex: 50,
  },
  headerInner: {
    maxWidth: 800, margin: "0 auto", padding: "14px 20px",
    display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10,
  },
  logo: {
    fontSize: 22, fontWeight: 700, color: "#5a3e0a", cursor: "pointer",
    fontFamily: "'ZCOOL XiaoWei', 'Noto Serif SC', serif", letterSpacing: 2,
  },
  subtitle: { fontSize: 12, color: "#a08a5c", letterSpacing: 1 },
  nav: { display: "flex", gap: 4 },
  navBtn: {
    background: "transparent", border: "none", padding: "8px 14px", fontSize: 13,
    color: "#7a6940", cursor: "pointer", borderRadius: 6, fontFamily: "'Noto Serif SC', serif",
    position: "relative",
  },
  navActive: {
    background: "#8b6914", border: "none", padding: "8px 14px", fontSize: 13,
    color: "#fff", cursor: "pointer", borderRadius: 6, fontFamily: "'Noto Serif SC', serif", fontWeight: 500,
  },
  badge: {
    position: "absolute", top: 2, right: 2, width: 16, height: 16, borderRadius: "50%",
    background: "#b5544a", color: "#fff", fontSize: 10, display: "flex",
    alignItems: "center", justifyContent: "center", fontFamily: "system-ui",
  },
  main: { maxWidth: 800, margin: "0 auto", padding: "24px 20px 60px" },
  filterBar: { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" },
  catTabs: { display: "flex", gap: 4, flexWrap: "wrap", flex: 1 },
  catBtn: {
    background: "transparent", border: "1px solid #ddd3bf", padding: "5px 12px",
    fontSize: 12, color: "#7a6940", cursor: "pointer", borderRadius: 20, fontFamily: "'Noto Serif SC', serif",
  },
  catActive: {
    background: "#5a3e0a", border: "1px solid #5a3e0a", padding: "5px 12px",
    fontSize: 12, color: "#fff", cursor: "pointer", borderRadius: 20, fontFamily: "'Noto Serif SC', serif",
  },
  searchInput: {
    border: "1px solid #ddd3bf", borderRadius: 20, padding: "6px 16px",
    fontSize: 13, fontFamily: "'Noto Serif SC', serif", background: "rgba(255,255,255,.6)",
    width: 160, color: "#2c2416",
  },
  empty: { textAlign: "center", padding: "60px 20px" },
  card: {
    background: "rgba(255,255,255,.7)", borderRadius: 12, padding: "18px 20px",
    border: "1px solid #e8dcc8", cursor: "pointer", animation: "fadeUp .5s ease both",
  },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  catTag: { fontSize: 11, padding: "2px 10px", borderRadius: 12, fontWeight: 500, fontFamily: "'Noto Serif SC', serif" },
  statusDot: { fontSize: 11, color: "#fff", padding: "2px 8px", borderRadius: 10 },
  cardTitle: { fontSize: 16, fontWeight: 600, margin: "0 0 6px", color: "#2c2416", lineHeight: 1.5 },
  cardContent: {
    fontSize: 13.5, color: "#5a4e3a", lineHeight: 1.7, margin: "0 0 10px",
    display: "-webkit-box", WebkitBoxOrient: "vertical", overflow: "hidden",
  },
  cardMeta: { display: "flex", justifyContent: "space-between", fontSize: 12, color: "#a09880" },
  answerBox: {
    background: "#f8f4ec", borderRadius: 8, padding: "12px 16px", marginTop: 12,
    borderLeft: "3px solid #c59a3e",
  },
  answerText: {
    fontSize: 13.5, color: "#3a3020", lineHeight: 1.8, margin: 0,
    display: "-webkit-box", WebkitBoxOrient: "vertical", overflow: "hidden", whiteSpace: "pre-wrap",
  },
  formWrap: {
    background: "rgba(255,255,255,.75)", borderRadius: 14, padding: "28px 24px",
    border: "1px solid #e8dcc8", maxWidth: 560, margin: "0 auto",
  },
  formTitle: { fontSize: 20, fontWeight: 700, color: "#3a2e1a" },
  formDesc: { fontSize: 13, color: "#a09880", marginTop: 4, marginBottom: 20 },
  formRow: { marginBottom: 16 },
  label: { display: "block", fontSize: 13, fontWeight: 500, color: "#5a4e3a", marginBottom: 6 },
  input: {
    width: "100%", border: "1px solid #ddd3bf", borderRadius: 8, padding: "10px 14px",
    fontSize: 14, fontFamily: "'Noto Serif SC', serif", background: "rgba(255,255,255,.8)", color: "#2c2416",
  },
  select: {
    width: "100%", border: "1px solid #ddd3bf", borderRadius: 8, padding: "10px 14px",
    fontSize: 14, fontFamily: "'Noto Serif SC', serif", background: "rgba(255,255,255,.8)", color: "#2c2416", cursor: "pointer",
  },
  textarea: {
    width: "100%", border: "1px solid #ddd3bf", borderRadius: 8, padding: "10px 14px",
    fontSize: 14, fontFamily: "'Noto Serif SC', serif", background: "rgba(255,255,255,.8)",
    color: "#2c2416", resize: "vertical", lineHeight: 1.7,
  },
  submitBtn: {
    width: "100%", background: "#8b6914", color: "#fff", border: "none",
    borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 600, cursor: "pointer",
    fontFamily: "'Noto Serif SC', serif", letterSpacing: 1, marginTop: 4,
  },
  adminHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    flexWrap: "wrap", gap: 12, marginBottom: 20,
  },
  statChip: {
    fontSize: 12, padding: "4px 12px", borderRadius: 20, background: "rgba(255,255,255,.7)",
    border: "1px solid #e8dcc8", color: "#5a4e3a",
  },
  sectionTitle: {
    fontSize: 15, fontWeight: 600, color: "#5a3e0a", margin: "24px 0 12px",
    borderBottom: "1px solid #e8dcc8", paddingBottom: 8,
  },
  adminCard: {
    background: "rgba(255,255,255,.7)", borderRadius: 12, padding: "16px 20px",
    border: "1px solid #e8dcc8", marginBottom: 12, animation: "fadeUp .4s ease both",
  },
  actions: { display: "flex", gap: 8, marginTop: 12 },
  approveBtn: {
    background: "#4a8c6f", color: "#fff", border: "none", borderRadius: 6,
    padding: "7px 16px", fontSize: 13, cursor: "pointer", fontFamily: "'Noto Serif SC', serif",
  },
  rejectBtn: {
    background: "#b5544a", color: "#fff", border: "none", borderRadius: 6,
    padding: "7px 16px", fontSize: 13, cursor: "pointer", fontFamily: "'Noto Serif SC', serif",
  },
  deleteBtn: {
    background: "transparent", color: "#999", border: "1px solid #ddd",
    borderRadius: 6, padding: "7px 16px", fontSize: 13, cursor: "pointer", fontFamily: "'Noto Serif SC', serif",
  },
  footer: {
    textAlign: "center", padding: "20px", fontSize: 12, color: "#b5a880",
    fontFamily: "'Noto Serif SC', serif", letterSpacing: 1,
  },
};
