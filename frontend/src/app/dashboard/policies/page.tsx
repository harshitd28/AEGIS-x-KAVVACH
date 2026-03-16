"use client";

import { useEffect, useState, useRef } from "react";

import { API_BASE } from "@/lib/api";
const BASE = API_BASE;
const POLICIES_URL = `${BASE}/api/admin/policies`;

type Policy = {
  id: string;
  name: string;
  department: string;
  description: string;
  action: string;
  severity: string;
  active: boolean;
  rules?: unknown[];
};

const ACTION_COLOR: Record<string, { bg: string; text: string; border: string }> = {
  BLOCK: { bg: "rgba(239,68,68,0.1)", text: "#ef4444", border: "rgba(239,68,68,0.25)" },
  REDACT: { bg: "rgba(245,158,11,0.1)", text: "#f59e0b", border: "rgba(245,158,11,0.25)" },
  APPROVE: { bg: "rgba(16,185,129,0.1)", text: "#10b981", border: "rgba(16,185,129,0.25)" },
  ESCALATE: { bg: "rgba(249,115,22,0.1)", text: "#f97316", border: "rgba(249,115,22,0.25)" },
  TRANSFORM: { bg: "rgba(139,92,246,0.1)", text: "#8b5cf6", border: "rgba(139,92,246,0.25)" },
};
const SEV_COLOR: Record<string, string> = {
  CRITICAL: "#ef4444", HIGH: "#f97316", MEDIUM: "#f59e0b", LOW: "#10b981", INFO: "#3b82f6",
};

const DEPARTMENTS = ["*", "hr", "finance", "engineering", "sales", "legal", "marketing"];
const ACTIONS = ["APPROVE", "REDACT", "BLOCK", "ESCALATE"];
const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const DEFAULT_RULES_JSON = `[
  {"type": "entity_present", "entity_type": "EMAIL"},
  {"type": "keyword_match", "keywords": ["salary", "confidential"]},
  {"type": "entity_count_exceeds", "threshold": 5}
]`;

function loadPolicies(): Promise<Policy[]> {
  return fetch(POLICIES_URL).then((r) => r.json()).then((d) => (Array.isArray(d) ? d : Object.values(d).flat()) as Policy[]);
}

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Policy | null>(null);
  const [deptFilter, setDeptFilter] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = () => {
    setLoading(true);
    loadPolicies().then(setPolicies).catch(() => setPolicies([])).finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
  }, []);

  const depts = ["All", ...new Set(policies.map((p) => p.department))].filter(Boolean);
  const filtered = deptFilter === "All" ? policies : policies.filter((p) => p.department === deptFilter);
  const activeCount = policies.filter((p) => p.active).length;

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`${POLICIES_URL}/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Failed to delete`);
      }
      setDeleteConfirm(null);
      setSelected(null);
      refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete policy");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setUploadError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      setUploadError("Please select a .json file");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${POLICIES_URL}/upload`, { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Upload failed");
      refresh();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Policy Engine</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Prompts are evaluated against these policies. Add, remove, or upload company policies.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-center px-4 py-2 glass rounded-xl border border-green-500/20">
            <div className="text-lg font-black text-green-400">{activeCount}</div>
            <div className="text-xs text-gray-500">Active</div>
          </div>
          <div className="text-center px-4 py-2 glass rounded-xl border border-gray-700/50">
            <div className="text-lg font-black text-gray-300">{policies.length - activeCount}</div>
            <div className="text-xs text-gray-500">Inactive</div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/30 transition-all"
          >
            + Add policy
          </button>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-white/5 text-gray-300 border border-gray-600 hover:border-gray-500 hover:text-white transition-all"
            >
              Upload JSON
            </button>
          </div>
        </div>
      </div>

      {uploadError && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400">
          {uploadError}
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {depts.map((d) => (
          <button
            key={d}
            onClick={() => setDeptFilter(d)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
              deptFilter === d
                ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                : "text-gray-500 border border-gray-700/50 hover:border-gray-600 hover:text-gray-300"
            }`}
          >
            {d === "*" ? "All depts" : d}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {loading ? (
          [...Array(6)].map((_, i) => <div key={i} className="stat-card h-36 animate-shimmer" />)
        ) : filtered.length === 0 ? (
          <div className="col-span-2 text-center py-16 text-gray-500">
            No policies found. Add a policy or upload a JSON file with a &quot;policies&quot; array.
          </div>
        ) : (
          filtered.map((p) => {
            const ac = ACTION_COLOR[p.action] ?? {
              bg: "rgba(100,116,139,0.1)",
              text: "#94a3b8",
              border: "rgba(100,116,139,0.25)",
            };
            const sc = SEV_COLOR[p.severity] ?? "#6b7280";
            return (
              <div
                key={p.id}
                className="stat-card p-5 cursor-pointer hover:-translate-y-1 transition-all duration-200 relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: sc }} />
                <div onClick={() => setSelected(p)}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white text-sm truncate">{p.name}</h3>
                      <p className="text-xs text-gray-500 capitalize mt-0.5">
                        {p.department === "*" ? "All departments" : `${p.department} department`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`w-1.5 h-1.5 rounded-full ${p.active ? "bg-green-400" : "bg-gray-600"}`} />
                      <span
                        className="text-xs px-2 py-0.5 rounded-lg font-bold"
                        style={{ background: ac.bg, color: ac.text, border: `1px solid ${ac.border}` }}
                      >
                        {p.action}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">{p.description}</p>
                  <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-800/50 flex-wrap">
                    <span className="text-xs font-semibold" style={{ color: sc }}>
                      {p.severity}
                    </span>
                    <span className="text-xs text-gray-600">
                      {Array.isArray(p.rules) ? p.rules.length : 0} rules
                    </span>
                    <span className="text-xs text-gray-600">{p.active ? "Active" : "Inactive"}</span>
                    <span
                      className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(p.id)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20 border border-red-500/30 text-xs font-semibold"
                      >
                        Remove policy
                      </button>
                    </span>
                  </div>
                </div>
                {deleteConfirm === p.id && (
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-black/80 rounded-xl z-20 p-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-center">
                      <p className="text-sm text-white mb-3">Remove this policy?</p>
                      <div className="flex gap-2 justify-center">
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30"
                        >
                          Yes, remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-gray-300 border border-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Detail modal */}
      {selected && !deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          onClick={() => setSelected(null)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative receipt-card max-w-2xl w-full p-8 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-xl text-gray-500 hover:text-gray-300 hover:bg-white/5 flex items-center justify-center transition-all"
            >
              ✕
            </button>
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-xl font-black text-white">{selected.name}</h2>
                <span
                  className="text-xs px-2 py-0.5 rounded-lg font-bold"
                  style={{
                    ...(ACTION_COLOR[selected.action] ?? {}),
                    background: ACTION_COLOR[selected.action]?.bg,
                    color: ACTION_COLOR[selected.action]?.text,
                    border: `1px solid ${ACTION_COLOR[selected.action]?.border}`,
                  }}
                >
                  {selected.action}
                </span>
              </div>
              <p className="text-xs text-gray-500 capitalize">
                {selected.department === "*" ? "All departments" : selected.department} · {selected.severity} ·{" "}
                {selected.active ? "Active" : "Inactive"}
              </p>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-6">{selected.description}</p>
            {Array.isArray(selected.rules) && selected.rules.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                  Rules ({selected.rules.length})
                </h3>
                <div className="space-y-2">
                  {selected.rules.map((r, i) => (
                    <div key={i} className="p-3 glass rounded-xl text-xs text-gray-400 font-mono">
                      {typeof r === "object" ? JSON.stringify(r, null, 2) : String(r)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add policy modal */}
      {showAddModal && (
        <AddPolicyModal
          onClose={() => setShowAddModal(false)}
          onSaved={() => {
            setShowAddModal(false);
            refresh();
          }}
          departments={DEPARTMENTS}
          actions={ACTIONS}
          severities={SEVERITIES}
          defaultRulesJson={DEFAULT_RULES_JSON}
          policiesUrl={POLICIES_URL}
        />
      )}
    </div>
  );
}

function AddPolicyModal({
  onClose,
  onSaved,
  departments,
  actions,
  severities,
  defaultRulesJson,
  policiesUrl,
}: {
  onClose: () => void;
  onSaved: () => void;
  departments: string[];
  actions: string[];
  severities: string[];
  defaultRulesJson: string;
  policiesUrl: string;
}) {
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("*");
  const [description, setDescription] = useState("");
  const [action, setAction] = useState("REDACT");
  const [severity, setSeverity] = useState("MEDIUM");
  const [rulesJson, setRulesJson] = useState(defaultRulesJson);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    let rules: unknown[] = [];
    try {
      rules = JSON.parse(rulesJson || "[]");
      if (!Array.isArray(rules)) rules = [];
    } catch {
      setError("Rules must be a valid JSON array");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(policiesUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          department: department || "*",
          description: description.trim(),
          action,
          severity,
          rules,
          active: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Failed to save policy");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative receipt-card max-w-xl w-full p-8 animate-scale-in max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-black text-white mb-6">Add policy</h2>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SSN Protection"
              className="w-full px-4 py-2 rounded-xl bg-white/5 border border-gray-700 text-white placeholder-gray-500 focus:border-blue-500/50 outline-none text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
              Department (* = all)
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-4 py-2 rounded-xl bg-white/5 border border-gray-700 text-white focus:border-blue-500/50 outline-none text-sm"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === "*" ? "All departments" : d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What this policy enforces"
              rows={2}
              className="w-full px-4 py-2 rounded-xl bg-white/5 border border-gray-700 text-white placeholder-gray-500 focus:border-blue-500/50 outline-none text-sm resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Action when matched
              </label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-white/5 border border-gray-700 text-white focus:border-blue-500/50 outline-none text-sm"
              >
                {actions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-white/5 border border-gray-700 text-white focus:border-blue-500/50 outline-none text-sm"
              >
                {severities.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
              Rules (JSON array)
            </label>
            <textarea
              value={rulesJson}
              onChange={(e) => setRulesJson(e.target.value)}
              placeholder='[{"type": "entity_present", "entity_type": "SSN"}]'
              rows={6}
              className="w-full px-4 py-2 rounded-xl bg-white/5 border border-gray-700 text-gray-300 font-mono text-xs focus:border-blue-500/50 outline-none resize-y"
            />
            <p className="text-xs text-gray-500 mt-1">
              Types: entity_present (entity_type), keyword_match (keywords), entity_count_exceeds (threshold)
            </p>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save policy"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-white/5 text-gray-400 border border-gray-600 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
