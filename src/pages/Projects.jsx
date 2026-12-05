import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, errMsg } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import RegisterTable from "@/components/RegisterTable";
import { PageHeader, Kpi, Badge, Btn, inputCls } from "@/components/common";
import { ClosureGate, BudgetTable } from "@/components/CustomTabs";
import { ProjectBOQStudio, ProjectTimeline } from "@/components/ProjectExtras";
import { useRegActions } from "@/pages/ModulePage";
import { inr, dmy, numf, crore } from "@/lib/fmt";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, BarChart, Bar } from "recharts";
import { toast } from "sonner";
import * as I from "lucide-react";

import { OngoingProjectsKpiSection } from "@/pages/Dashboard";
import PictorialTracker from "@/components/PictorialTracker";
import PredictiveForecastPanel from "@/components/PredictiveForecastPanel";
import PictorialDesignStudio from "@/pages/PictorialDesignStudio";

export function Projects() {
  const nav = useNavigate();
  const { cid } = useApp();
  const [dashData, setDashData] = useState(null);
  const [tab, setTab] = useState("kpi"); // kpi | register
  const [selectedProjId, setSelectedProjId] = useState("");

  useEffect(() => {
    if (cid) {
      api
        .get(`/c/${cid}/dashboard`)
        .then((r) => {
          setDashData(r.data);
          if (r.data?.projects?.[0]?.id) {
            setSelectedProjId(r.data.projects[0].id);
          }
        })
        .catch(() => {});
    }
  }, [cid]);

  const selectedProjObj =
    (dashData?.projects || []).find((p) => p.id === selectedProjId) ||
    dashData?.projects?.[0] ||
    null;

  return (
    <div className="fade-up space-y-4 max-w-[1600px] mx-auto">
      <PageHeader
        title="Award & EPC Projects"
        subtitle="Select a project on top to open its dedicated Project-Specific Pictorial Visual Tracker & A–Z Design Studio, or monitor ongoing EPC project KPIs."
      >
        {dashData?.projects?.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProjId}
              onChange={(e) => setSelectedProjId(e.target.value)}
              data-testid="projects-top-project-select"
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900"
            >
              {(dashData.projects || []).map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.code} — {pr.name}
                </option>
              ))}
            </select>
            <Btn
              variant="brand"
              onClick={() =>
                nav(`/projects/${selectedProjObj?.id || dashData.projects[0].id}`)
              }
              data-testid="open-selected-project-pictorial-btn"
            >
              <I.Layers className="w-3.5 h-3.5 mr-1" />
              Open {selectedProjObj?.code || "Project"} Pictorial View →
            </Btn>
          </div>
        )}
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setTab("kpi")}
            data-testid="projects-view-kpi"
            className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-all ${
              tab === "kpi" ? "brand-btn" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            Project KPI Dashboard
          </button>
          <button
            type="button"
            onClick={() => setTab("register")}
            data-testid="projects-view-register"
            className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-all ${
              tab === "register" ? "brand-btn" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            Projects Register (Add / Edit / Import)
          </button>
        </div>
      </PageHeader>

      {/* Universal Project Visual Representation Builder Banner */}
      {dashData?.projects?.length > 0 && (
        <div
          className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs"
          data-testid="projects-visual-composer-banner"
        >
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-900">
              <I.Layers className="w-4 h-4 text-blue-600" />
              <span>Universal Project Visual Representation Builder</span>
              <span className="rounded bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-800 border border-blue-200">
                O&M · Grid Substation · Transmission Line · Railway OHE · Civil Buildings · Civil Roads · Hybrid
              </span>
            </div>
            <div className="text-[11.5px] text-slate-500">
              Select & mix modular components to form any project: <b>Foundations</b>, <b>Masts</b>, <b>Electrification</b>, <b>SSP</b>, <b>TSS</b>, <b>Civil Track Laying</b>, <b>S&T</b>, Switchyard Bays, Towers & Civil Packages.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProjId}
              onChange={(e) => setSelectedProjId(e.target.value)}
              data-testid="projects-visual-composer-select"
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
            >
              {(dashData.projects || []).map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.code} — {pr.name}
                </option>
              ))}
            </select>
            <Btn
              variant="accent"
              onClick={() =>
                nav(`/pictorial-design/${selectedProjId || dashData.projects[0].id}`)
              }
              data-testid="projects-launch-design-studio-btn"
            >
              <I.Compass className="w-3.5 h-3.5 mr-1" />
              A–Z Pictorial Design Studio (Macro & Micro) →
            </Btn>
            <Btn
              onClick={() =>
                nav(`/projects/${selectedProjId || dashData.projects[0].id}?compose=1`)
              }
              data-testid="projects-launch-visual-composer-btn"
            >
              <I.Plus className="w-3.5 h-3.5 mr-1" />
              Build / Compose Visual Project →
            </Btn>
          </div>
        </div>
      )}

      {tab === "kpi" && dashData?.projects && (
        <OngoingProjectsKpiSection
          projects={dashData.projects}
          portfolioKpis={dashData.portfolio_kpis}
          defaultViewMode="cards"
          showCharts={false}
        />
      )}

      <div className={tab === "kpi" ? "pt-2" : ""}>
        <RegisterTable reg="projects" onRow={(r) => nav(`/projects/${r.id}`)} />
      </div>
    </div>
  );
}

function inferVisualTargetFromWbs(w) {
  if (w.visual_sheet_id || w.visual_component_key) {
    return {
      sheetId: w.visual_sheet_id,
      componentKey: w.visual_component_key,
      bayId: w.visual_bay_id || "all",
      itemId: w.visual_item_id || null,
      stepKey: w.visual_step_key || null,
      sheetType: "substation",
      spotlightStep: w.visual_step_key || "all",
      label: w.visual_link_label || "Visual Sheet",
    };
  }
  const nm = String(w.name || "").toLowerCase();
  if (
    nm.includes("line") ||
    nm.includes("tower") ||
    nm.includes("mast") ||
    nm.includes("ohe") ||
    nm.includes("electrification")
  ) {
    if (nm.includes("civil") || nm.includes("foundation")) {
      return { sheetType: "transmission_line", spotlightStep: "foundation", label: "Line · Foundations" };
    }
    if (nm.includes("erection") || nm.includes("stringing") || nm.includes("electrification")) {
      return { sheetType: "transmission_line", spotlightStep: "erection", label: "Line / OHE Chart" };
    }
    return { sheetType: "transmission_line", spotlightStep: "all", label: "Line / Mast Chart" };
  }
  if (nm.includes("s&t") || nm.includes("signalling") || nm.includes("o&m")) {
    return { sheetType: "om", spotlightStep: "all", label: "S&T / O&M Chevrons" };
  }
  if (nm.includes("civil") || nm.includes("track") || nm.includes("road") || nm.includes("foundation")) {
    return { sheetType: "civil", spotlightStep: "all", label: "Civil / Track Chevrons" };
  }
  return { sheetType: "substation", spotlightStep: "all", label: "Substation / TSS / SSP" };
}

function WbsTree({ cid, rows, project, onUpdated, onJumpToVisual }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [collapsed, setCollapsed] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [draftQty, setDraftQty] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [showManageTable, setShowManageTable] = useState(false);

  const byParent = {};
  rows.forEach((w) => {
    (byParent[w.parent_id || "root"] ||= []).push(w);
  });
  const s0 = new Date(project.start_date || Date.now()).getTime();
  const e0 = new Date(project.end_date || Date.now()).getTime();
  const span = Math.max(e0 - s0, 864e5);

  const out = [];
  const walk = (pid, depth) =>
    (byParent[pid] || [])
      .sort((a, b) => String(a.code).localeCompare(String(b.code), undefined, { numeric: true }))
      .forEach((w) => {
        out.push([w, depth]);
        if (!collapsed[w.id]) {
          walk(w.id, depth + 1);
        }
      });
  walk("root", 0);
  rows
    .filter((w) => w.parent_id && !rows.find((x) => x.id === w.parent_id))
    .forEach((w) => out.push([w, 0]));

  const filteredOut = out.filter(([w]) => {
    if (w.level === 1 && catFilter === "all" && !search.trim()) return true;
    const nm = `${w.code || ""} ${w.name || ""}`.toLowerCase();
    if (search.trim() && !nm.includes(search.trim().toLowerCase())) return false;
    if (catFilter === "substation")
      return nm.includes("substation") || nm.includes("gss") || nm.includes("tss") || nm.includes("sp") || nm.includes("traction");
    if (catFilter === "line")
      return nm.includes("line") || nm.includes("tower") || nm.includes("corridor") || nm.includes("gantry") || nm.includes("ohe");
    if (catFilter === "civil")
      return nm.includes("civil") || nm.includes("building") || nm.includes("foundation") || nm.includes("earth");
    if (catFilter === "bay_ict")
      return nm.includes("bay") || nm.includes("transformer") || nm.includes("ict") || nm.includes("scada") || nm.includes("rtu") || nm.includes("spare");
    return true;
  });

  const leafItems = rows.filter((w) => w.level !== 1 && Number(w.qty) > 0);
  const totalContract = leafItems.reduce(
    (s, w) => s + (Number(w.amount) || Number(w.qty) * Number(w.rate) || 0),
    0
  );
  const totalEarned = leafItems.reduce((s, w) => {
    const p = Number(w.qty) > 0 ? Math.min(1, Number(w.done_qty || 0) / Number(w.qty)) : 0;
    return s + p * (Number(w.amount) || Number(w.qty) * Number(w.rate) || 0);
  }, 0);
  const totalBilled = leafItems.reduce(
    (s, w) => s + Number(w.billed_qty || 0) * Number(w.rate || 0),
    0
  );

  const updateWbsProgress = async (w, payload) => {
    setSavingId(w.id);
    try {
      await api.put(`/c/${cid}/projects/${project.id}/wbs/${w.id}/progress`, payload);
      toast.success(`Updated ${w.code} — ${w.name}`);
      onUpdated?.();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSavingId(null);
      setEditingId(null);
    }
  };

  const handleExportPrimaveraP6 = async () => {
    try {
      const res = await api.get(`/c/${cid}/projects/${project.id}/p6-export`);
      const blob = new Blob([res.data.xml], { type: "application/xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.data.filename || `${project.code}_Primavera_P6.xml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${res.data.activity_count} WBS activities (${res.data.critical_count} Critical Path) to Primavera P6 XML`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="space-y-3" data-testid="wbs-gantt">
      {/* Compact Top Summary & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            ["all", `All WBS (${leafItems.length})`],
            ["substation", "Substation / TSS / SP"],
            ["line", "Line / Corridor Posts"],
            ["civil", "Civil & Buildings"],
            ["bay_ict", "Transformers, Bays & SCADA"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCatFilter(k)}
              data-testid={`wbs-filter-${k}`}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                catFilter === k
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="hidden sm:flex items-center gap-3 text-slate-600 tabular-nums">
            <span>
              Scope: <b className="text-slate-900">{inr(totalContract || project.contract_value)}</b>
            </span>
            <span>·</span>
            <span>
              Earned: <b className="text-emerald-700">{inr(totalEarned)}</b>
            </span>
            <span>·</span>
            <span>
              Billed: <b className="text-blue-700">{inr(totalBilled)}</b>
            </span>
          </div>

          <input
            type="text"
            placeholder="Filter WBS code or work..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-48 rounded-lg border border-slate-200 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />

          <button
            type="button"
            onClick={handleExportPrimaveraP6}
            data-testid="wbs-p6-export-btn"
            className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-900 text-xs font-semibold hover:bg-indigo-100 transition-colors"
          >
            Primavera P6 (.XML) Export
          </button>

          <button
            type="button"
            onClick={() => setShowManageTable((v) => !v)}
            data-testid="wbs-toggle-manage-btn"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              showManageTable
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {showManageTable ? "Hide Raw WBS Editor" : "Add / Import WBS"}
          </button>
        </div>
      </div>

      {/* Unified Interactive WBS & Gantt Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="erp-table w-full text-xs">
          <thead>
            <tr>
              <th>WBS Work Package</th>
              <th>CPM Predecessor · Float · AFC</th>
              <th className="text-right">Scope & Rate</th>
              <th className="text-right">Executed (Click to Edit)</th>
              <th className="text-right">Billed</th>
              <th className="w-[220px]">Interactive Progress</th>
              <th className="w-[22%]">Gantt · {dmy(project.start_date)} → {dmy(project.end_date)}</th>
              <th className="text-right">Visual Link</th>
            </tr>
          </thead>
          <tbody>
            {filteredOut.map(([w, d]) => {
              const hasChildren = Boolean(byParent[w.id]?.length);
              const isRoot = w.level === 1 || Number(w.qty) === 0;
              const ws = new Date(w.start_date || project.start_date).getTime();
              const we = new Date(w.end_date || project.end_date).getTime();
              const left = Math.max(0, ((ws - s0) / span) * 100);
              const width = Math.max(2, ((we - ws) / span) * 100);
              const pct =
                w.qty > 0
                  ? Math.min(100, Math.round((Number(w.done_qty || 0) / Number(w.qty)) * 1000) / 10)
                  : Number(project.physical_pct || 0);
              const todayMark = ((Date.now() - s0) / span) * 100;
              const visualTarget = inferVisualTargetFromWbs(w);

              return (
                <tr
                  key={w.id}
                  className={isRoot ? "bg-slate-50/80 font-semibold" : "hover:bg-slate-50/70"}
                >
                  <td style={{ paddingLeft: 12 + d * 16 }}>
                    <div className="flex items-center gap-1.5">
                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsed((prev) => ({ ...prev, [w.id]: !prev[w.id] }))
                          }
                          className="w-4 h-4 rounded hover:bg-slate-200 inline-flex items-center justify-center text-slate-600"
                        >
                          {collapsed[w.id] ? "▸" : "▾"}
                        </button>
                      )}
                      <span className="font-mono text-[11px] text-slate-500">
                        {w.code}
                      </span>
                      <span className="text-slate-900 font-medium">{w.name}</span>
                    </div>
                  </td>

                  <td>
                    {!isRoot ? (
                      <div className="flex flex-wrap items-center gap-1">
                        {w.predecessor_code && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                            {w.dependency_type || "FS"}:{w.predecessor_code}
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                            w.is_critical || Number(w.total_float_days ?? 0) === 0
                              ? "bg-rose-100 text-rose-800 border border-rose-300"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {w.is_critical || Number(w.total_float_days ?? 0) === 0
                            ? "CRITICAL (0d Float)"
                            : `+${w.total_float_days || 3}d Float`}
                        </span>
                        <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          {w.afc_status || "AFC"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10.5px] text-slate-400">Summary WBS</span>
                    )}
                  </td>

                  <td className="text-right tabular-nums">
                    {w.qty > 0 ? (
                      <div>
                        <div className="font-semibold text-slate-800">
                          {numf(w.qty)} {w.uom || ""}
                        </div>
                        <div className="text-[10.5px] text-slate-500">
                          {inr(Number(w.amount) || Number(w.qty) * Number(w.rate))}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-500">{inr(w.rate)}</span>
                    )}
                  </td>

                  <td className="text-right tabular-nums">
                    {!isRoot ? (
                      editingId === w.id ? (
                        <div className="inline-flex items-center gap-1 justify-end">
                          <input
                            type="number"
                            step="0.01"
                            autoFocus
                            value={draftQty}
                            onChange={(e) => setDraftQty(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                updateWbsProgress(w, { done_qty: Number(draftQty) });
                              } else if (e.key === "Escape") {
                                setEditingId(null);
                              }
                            }}
                            className="w-20 h-7 rounded border border-slate-300 px-1.5 text-right text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => updateWbsProgress(w, { done_qty: Number(draftQty) })}
                            className="rounded bg-slate-900 px-1.5 py-1 text-[10px] font-bold text-white"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(w.id);
                            setDraftQty(String(w.done_qty ?? 0));
                          }}
                          data-testid={`wbs-edit-done-${w.code}`}
                          className="group inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-100 font-semibold text-slate-900"
                          title="Click to edit executed quantity"
                        >
                          <span>{numf(w.done_qty)}</span>
                          <span className="text-[10px] text-slate-400 group-hover:text-slate-700">✎</span>
                        </button>
                      )
                    ) : (
                      "—"
                    )}
                  </td>

                  <td className="text-right tabular-nums text-slate-600">
                    {!isRoot ? numf(w.billed_qty || 0) : "—"}
                  </td>

                  <td>
                    {!isRoot ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          disabled={savingId === w.id}
                          value={Math.round(pct)}
                          onChange={(e) =>
                            updateWbsProgress(w, { pct: Number(e.target.value) })
                          }
                          data-testid={`wbs-slider-${w.code}`}
                          className="w-24 accent-slate-900 cursor-pointer"
                          title="Drag to update WBS completion %"
                        />
                        <span className="w-11 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {numf(pct, 1)}%
                        </span>
                        <button
                          type="button"
                          disabled={savingId === w.id || pct >= 100}
                          onClick={() =>
                            updateWbsProgress(w, { pct: Math.min(100, Math.round(pct + 10)) })
                          }
                          className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          title="Advance +10%"
                        >
                          +10%
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono font-bold text-slate-800 tabular-nums">
                        {numf(pct, 1)}%
                      </span>
                    )}
                  </td>

                  <td>
                    <div className="relative h-3.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="absolute h-3.5 rounded-full bg-slate-200"
                        style={{
                          left: `${left}%`,
                          width: `${Math.min(width, 100 - left)}%`,
                        }}
                      >
                        <div
                          className="h-3.5 rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            background: pct >= 100 ? "#16A34A" : "var(--brand-primary)",
                          }}
                        />
                      </div>
                      {todayMark > 0 && todayMark < 100 && (
                        <div
                          className="absolute top-0 h-3.5 w-0.5 bg-amber-500"
                          style={{ left: `${todayMark}%` }}
                        />
                      )}
                    </div>
                  </td>

                  <td className="text-right">
                    {!isRoot && onJumpToVisual && (
                      <button
                        type="button"
                        onClick={() => onJumpToVisual(visualTarget)}
                        data-testid={`wbs-jump-visual-${w.code}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800 hover:border-slate-400 hover:bg-white transition-colors whitespace-nowrap"
                      >
                        <span>{visualTarget.label}</span>
                        <span>→</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showManageTable && (
        <RegisterTable
          reg="wbs"
          filter={{ project_id: project.id }}
          title="Add, Import or Bulk Edit WBS Items"
        />
      )}
    </div>
  );
}

/**
 * Project-wise RA Bill Builder from Non-Billed DPRs (with selectable DPRs & editable combined lines)
 */
export function GenerateRaFromDprsModal({ open, onClose, projectId, onCreated }) {
  const { cid } = useApp();
  const [data, setData] = useState(null);
  const [selDprs, setSelDprs] = useState([]);
  const [lines, setLines] = useState([]);
  const [meta, setMeta] = useState({
    title: "",
    bill_date: new Date().toISOString().slice(0, 10),
    billing_schedule_mode: "composite",
    payable_milestone_pct: 100,
    escalation_pct: 0,
    pvc_index_notes: "IEEMA / FIDIC Price Variation (Copper +4.2%, EC Aluminium +3.1%, Steel +2.8%)",
    jms_certificate_hash: "",
    gst_pct: 18,
    retention_pct: 5,
    mob_recovery_pct: 10,
    tds_pct: 2,
    gst_tds_pct: 2,
    labour_cess_pct: 1,
    ld_amount: 0,
  });
  const [jmsClientRep, setJmsClientRep] = useState("Executive Engineer (Client EIC)");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!projectId || !open) return;
    try {
      const r = (await api.get(`/c/${cid}/projects/${projectId}/unbilled-dprs`)).data;
      setData(r);
      setSelDprs((r.dprs || []).map((d) => d.id));
      setLines(r.combined_lines || []);
      setMeta((m) => ({
        ...m,
        title: `RA Bill — ${r.project?.code || ""}`,
        retention_pct: r.project?.retention_pct ?? 5,
        mob_recovery_pct: r.project?.mob_advance ? 10 : 0,
        jms_certificate_hash: r.jms_signoffs?.[0]?.certificate_hash || "",
      }));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [open, projectId]);

  const handleScheduleModeChange = (mode) => {
    const pctMap = {
      composite: 100,
      schedule_1_supply_mdcc: 70,
      schedule_1_supply_grn: 20,
      schedule_2_erection: 90,
      schedule_toc_retention: 10,
    };
    setMeta((prev) => ({
      ...prev,
      billing_schedule_mode: mode,
      payable_milestone_pct: pctMap[mode] ?? 100,
    }));
  };

  const handleSignJms = async () => {
    try {
      const res = await api.post(`/c/${cid}/projects/${projectId}/jms-signoff`, {
        client_rep_name: jmsClientRep,
        billing_schedule_mode: meta.billing_schedule_mode,
        certified_value: totals.gross,
      });
      setMeta((m) => ({ ...m, jms_certificate_hash: res.data.signoff.certificate_hash }));
      toast.success(`Client Joint Measurement Sheet (JMS) Co-Signed: ${res.data.signoff.certificate_hash}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  // Recombine lines when selected DPRs change
  const recomputeFromSelectedDprs = (nextDprIds) => {
    setSelDprs(nextDprIds);
    if (!data) return;
    const chosenDprs = (data.dprs || []).filter((d) => nextDprIds.includes(d.id));
    const wbsMap = new Map((data.wbs || []).map((w) => [w.id, w]));
    const byWbs = new Map();

    for (const d of chosenDprs) {
      for (const it of d.items || []) {
        const q = Number(it.qty) || 0;
        if (!it.wbs_id || q <= 0) continue;
        const w = wbsMap.get(it.wbs_id) || {};
        const ex = byWbs.get(it.wbs_id);
        if (ex) {
          ex.current_qty += q;
          if (d.number && !ex.dpr_refs.includes(d.number)) ex.dpr_refs.push(d.number);
        } else {
          byWbs.set(it.wbs_id, {
            wbs_id: it.wbs_id,
            code: w.code || "",
            description: w.name || "",
            uom: w.uom || "Nos",
            rate: Number(w.rate) || 0,
            wo_qty: Number(w.qty) || 0,
            certified_qty: Number(w.done_qty) || 0,
            previous_qty: Number(w.billed_qty) || 0,
            current_qty: q,
            dpr_refs: d.number ? [d.number] : [],
          });
        }
      }
    }
    setLines(Array.from(byWbs.values()));
  };

  const totals = useMemo(() => {
    const milestoneFactor = (Number(meta.payable_milestone_pct) || 100) / 100;
    const baseGross =
      lines.reduce((s, l) => s + (Number(l.current_qty) || 0) * (Number(l.rate) || 0), 0) *
      milestoneFactor;
    const escalationAmt = (baseGross * (Number(meta.escalation_pct) || 0)) / 100;
    const gross = baseGross + escalationAmt;
    const gst = (gross * (Number(meta.gst_pct) || 0)) / 100;
    const invoiceTotal = gross + gst;
    const dedPct =
      (Number(meta.retention_pct) || 0) +
      (Number(meta.mob_recovery_pct) || 0) +
      (Number(meta.tds_pct) || 0) +
      (Number(meta.gst_tds_pct) || 0) +
      (Number(meta.labour_cess_pct) || 0);
    const totalDeductions = (gross * dedPct) / 100 + (Number(meta.ld_amount) || 0);
    const netPayable = invoiceTotal - totalDeductions;
    return { baseGross, escalationAmt, gross, gst, invoiceTotal, totalDeductions, netPayable };
  }, [lines, meta]);

  const updateLine = (idx, patch) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const addCustomLine = () => {
    const firstWbs = data?.wbs?.find((w) => w.qty > 0) || data?.wbs?.[0];
    setLines([
      ...lines,
      {
        wbs_id: firstWbs?.id || "",
        code: firstWbs?.code || "",
        description: firstWbs?.name || "Custom WBS Item",
        uom: firstWbs?.uom || "Nos",
        rate: Number(firstWbs?.rate) || 0,
        previous_qty: Number(firstWbs?.billed_qty) || 0,
        current_qty: 1,
        dpr_refs: ["Manual"],
      },
    ]);
  };

  const createBill = async () => {
    if (!lines.length) return toast.error("Add or select at least one line item");
    setBusy(true);
    try {
      const ra = (
        await api.post(`/c/${cid}/projects/${projectId}/ra-bills/from-dprs`, {
          ...meta,
          dpr_ids: selDprs,
          lines,
        })
      ).data;
      toast.success(`Generated ${ra.number} from ${selDprs.length} DPR(s)`);
      onCreated?.(ra);
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-white max-w-5xl max-h-[90vh] overflow-y-auto" data-testid="ra-from-dprs-dialog">
        <DialogHeader>
          <DialogTitle>Generate Project RA Bill from Non-Billed DPRs · {data?.project?.code}</DialogTitle>
        </DialogHeader>
        {!data ? (
          <div className="p-6 text-center text-slate-500">Loading non-billed DPRs…</div>
        ) : (
          <div className="space-y-4 text-[12px]">
            {/* Step 1: Select Non-Billed DPRs */}
            <div className="border rounded-lg p-3 bg-slate-50 space-y-2">
              <div className="font-semibold text-[13px] flex items-center justify-between">
                <span>1. Select Approved Non-Billed DPRs to Combine ({selDprs.length} of {data.dprs.length} selected)</span>
                <Badge t={data.dprs.length ? "green" : "amber"}>{data.dprs.length} unbilled DPR(s) available</Badge>
              </div>
              {data.dprs.length === 0 ? (
                <div className="text-slate-500 py-2">All approved DPRs have already been billed, or you can add/edit bill lines manually below.</div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {data.dprs.map((d) => (
                    <label key={d.id} className="flex items-start gap-2 bg-white border rounded p-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={selDprs.includes(d.id)}
                        onChange={(e) =>
                          recomputeFromSelectedDprs(e.target.checked ? [...selDprs, d.id] : selDprs.filter((x) => x !== d.id))
                        }
                        data-testid={`select-dpr-${d.id}`}
                      />
                      <div>
                        <div className="font-semibold">{d.number} · {dmy(d.date)}</div>
                        <div className="text-[11px] text-slate-500">{d.remarks || `${(d.items || []).length} WBS line(s)`}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Step 2: Edit & Combine Bill Lines */}
            <div className="border rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-[13px]">2. Combined WBS Bill Lines (Editable Quantities, Descriptions & Rates)</div>
                <Btn variant="outline" onClick={addCustomLine} data-testid="ra-builder-add-line">
                  <I.Plus className="w-3.5 h-3.5 mr-1" /> Add WBS Line
                </Btn>
              </div>
              <div className="overflow-x-auto">
                <table className="erp-table w-full text-[12px]" data-testid="ra-builder-lines-table">
                  <thead>
                    <tr>
                      <th>WBS Code</th>
                      <th>Description (Editable)</th>
                      <th>UOM</th>
                      <th className="text-right">Prev Billed</th>
                      <th className="text-right">Current Qty (Editable)</th>
                      <th className="text-right">Rate ₹ (Editable)</th>
                      <th className="text-right">Line Amount</th>
                      <th>Source DPRs</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((ln, idx) => (
                      <tr key={ln.wbs_id + idx}>
                        <td className="font-mono">{ln.code || "—"}</td>
                        <td>
                          <input
                            className="w-full h-7 border rounded px-1.5 text-[12px]"
                            value={ln.description || ""}
                            onChange={(e) => updateLine(idx, { description: e.target.value })}
                            data-testid={`ra-line-desc-${idx}`}
                          />
                        </td>
                        <td>{ln.uom}</td>
                        <td className="text-right">{numf(ln.previous_qty)}</td>
                        <td className="text-right">
                          <input
                            type="number"
                            className="w-24 h-7 border rounded px-1.5 text-right text-[12px]"
                            value={ln.current_qty}
                            onChange={(e) => updateLine(idx, { current_qty: Number(e.target.value) || 0 })}
                            data-testid={`ra-line-qty-${idx}`}
                          />
                        </td>
                        <td className="text-right">
                          <input
                            type="number"
                            className="w-28 h-7 border rounded px-1.5 text-right text-[12px]"
                            value={ln.rate}
                            onChange={(e) => updateLine(idx, { rate: Number(e.target.value) || 0 })}
                            data-testid={`ra-line-rate-${idx}`}
                          />
                        </td>
                        <td className="text-right font-semibold">{inr((Number(ln.current_qty) || 0) * (Number(ln.rate) || 0))}</td>
                        <td className="text-[11px] text-slate-500">{(ln.dpr_refs || []).join(", ")}</td>
                        <td>
                          <button
                            onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                            className="text-red-500 p-1"
                            title="Remove line"
                          >
                            <I.Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Step 3: International EPC Split-Billing Schedule, IEEMA Price Escalation (PVC) & Client JMS Co-Sign */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-lg border border-indigo-200 bg-indigo-50/40 p-3">
              <div className="md:col-span-5 space-y-1">
                <span className="font-bold text-indigo-950 block">
                  3A. EPC Progressive Split-Billing Schedule (Supply vs. Erection)
                </span>
                <select
                  className={inputCls}
                  value={meta.billing_schedule_mode}
                  onChange={(e) => handleScheduleModeChange(e.target.value)}
                  data-testid="ra-billing-schedule-select"
                >
                  <option value="composite">Composite Turnkey Execution (100% Certified Qty)</option>
                  <option value="schedule_1_supply_mdcc">
                    Schedule-1: Ex-Works Supply on MDCC / FAT Dispatch (70% Pro-Rata)
                  </option>
                  <option value="schedule_1_supply_grn">
                    Schedule-1: Site Receipt & Physical Verification GRN (20% Pro-Rata)
                  </option>
                  <option value="schedule_2_erection">
                    Schedule-2: Civil, Erection & Stringing Execution (90% Pro-Rata)
                  </option>
                  <option value="schedule_toc_retention">
                    Schedule-3: Taking-Over Certificate (TOC) & Commissioning Release (10%)
                  </option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <span className="font-bold text-indigo-950 block">
                  3B. IEEMA / FIDIC Price Escalation (PVC %)
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    className={inputCls}
                    value={meta.escalation_pct}
                    onChange={(e) => setMeta({ ...meta, escalation_pct: Number(e.target.value) })}
                    data-testid="ra-pvc-escalation-input"
                  />
                  <button
                    type="button"
                    onClick={() => setMeta({ ...meta, escalation_pct: 3.4 })}
                    className="rounded border border-indigo-300 bg-white px-2 py-1 text-[10px] font-bold text-indigo-900 whitespace-nowrap hover:bg-indigo-100"
                    title="Apply calculated IEEMA Copper/Aluminium/Steel index delta (+3.4%)"
                  >
                    Auto IEEMA (+3.4%)
                  </button>
                </div>
              </div>

              <div className="md:col-span-4 space-y-1">
                <span className="font-bold text-indigo-950 block">
                  3C. Digital Joint Measurement Sheet (JMS) Client Sign-Off
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    className={inputCls}
                    value={jmsClientRep}
                    onChange={(e) => setJmsClientRep(e.target.value)}
                    placeholder="Client EIC Name"
                  />
                  <Btn variant="outline" onClick={handleSignJms} data-testid="ra-jms-signoff-btn">
                    {meta.jms_certificate_hash ? `✓ ${meta.jms_certificate_hash}` : "Co-Sign JMS"}
                  </Btn>
                </div>
              </div>
            </div>

            {/* Step 4: Statutory Deductions & Summary */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2 bg-slate-50 border rounded-lg p-3">
              <label>Bill Date<input type="date" className={inputCls} value={meta.bill_date} onChange={(e) => setMeta({ ...meta, bill_date: e.target.value })} /></label>
              <label>GST / VAT %<input type="number" className={inputCls} value={meta.gst_pct} onChange={(e) => setMeta({ ...meta, gst_pct: Number(e.target.value) })} /></label>
              <label>Retention %<input type="number" className={inputCls} value={meta.retention_pct} onChange={(e) => setMeta({ ...meta, retention_pct: Number(e.target.value) })} /></label>
              <label>Mob. Recovery %<input type="number" className={inputCls} value={meta.mob_recovery_pct} onChange={(e) => setMeta({ ...meta, mob_recovery_pct: Number(e.target.value) })} /></label>
              <label>TDS / WHT %<input type="number" className={inputCls} value={meta.tds_pct} onChange={(e) => setMeta({ ...meta, tds_pct: Number(e.target.value) })} /></label>
              <label>Labour Cess %<input type="number" className={inputCls} value={meta.labour_cess_pct} onChange={(e) => setMeta({ ...meta, labour_cess_pct: Number(e.target.value) })} /></label>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Kpi label={`Base Work (${meta.payable_milestone_pct}%)`} value={inr(totals.baseGross)} />
              <Kpi label={`PVC Escalation (${meta.escalation_pct}%)`} value={inr(totals.escalationAmt)} />
              <Kpi label={`GST / VAT (${meta.gst_pct}%)`} value={inr(totals.gst)} />
              <Kpi label="Total Deductions" value={inr(totals.totalDeductions)} />
              <Kpi label="Net Payable" value={inr(totals.netPayable)} testid="ra-builder-net-payable" />
            </div>
          </div>
        )}
        <DialogFooter className="pt-2 pr-2">
          <Btn variant="outline" onClick={onClose}>Cancel</Btn>
          <Btn onClick={createBill} disabled={busy || !lines.length} data-testid="ra-builder-submit">
            <I.CheckCircle2 className="w-3.5 h-3.5 mr-1" /> {busy ? "Generating…" : "Generate Combined RA Bill"}
          </Btn>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ProjectDetail() {
  const { id } = useParams();
  const { cid } = useApp();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [wbs, setWbs] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [k, setK] = useState(0);
  const [raModalOpen, setRaModalOpen] = useState(false);
  const [projTab, setProjTab] = useState("pictorial");
  const [visualFocus, setVisualFocus] = useState(() =>
    typeof window !== "undefined" && window.location.search.includes("compose=1")
      ? { openComposer: true, ts: Date.now() }
      : null
  );
  const actions = useRegActions(cid);
  useEffect(() => {
    if (!cid) return;
    api
      .get(`/c/${cid}/projects`)
      .then((r) => setAllProjects(Array.isArray(r.data) ? r.data : r.data?.items || []))
      .catch(() => {});
  }, [cid]);
  useEffect(() => {
    api
      .get(`/c/${cid}/projects/${id}/overview`)
      .then((r) => setD(r.data))
      .catch(() => {});
    api
      .get(`/c/${cid}/r/wbs`, { params: { project_id: id } })
      .then((r) => setWbs(r.data))
      .catch(() => {});
  }, [id, cid, k]);
  if (!d) return "Loading project…";
  const p = d.project;
  const F = { project_id: id };
  const ev = [{ name: "Physical", v: d.physical_pct }, { name: "Billed", v: d.billed_pct }, { name: "Cost", v: d.cost_pct }];
  return (
    <div className="fade-up">
      <PageHeader title={`${p.code} · ${p.name}`} subtitle={`${p.client} · LOA ${p.loa_no || "-"} · ${dmy(p.start_date)} → ${dmy(p.end_date)}`}>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600">Select Project:</span>
          <select
            value={id}
            onChange={(e) => {
              if (e.target.value && e.target.value !== id) {
                nav(`/projects/${e.target.value}`);
              }
            }}
            data-testid="project-detail-top-project-select"
            className="h-8 max-w-[340px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-extrabold text-slate-900"
          >
            {(allProjects.length > 0 ? allProjects : [p]).map((pr) => (
              <option key={pr.id} value={pr.id}>
                {pr.code} — {pr.name}
              </option>
            ))}
          </select>
        </div>
        <Badge>{p.status}</Badge>{p.archived && <Badge t="grey">Archived read-only · margin frozen {p.frozen_margin_pct}%</Badge>}
        <Btn
          variant={projTab === "pictorial" ? "brand" : "outline"}
          onClick={() => setProjTab("pictorial")}
          data-testid="project-header-pictorial-btn"
        >
          <I.Layers className="w-3.5 h-3.5 mr-1" /> Pictorial Visual Tracker
        </Btn>
        <Btn
          variant={projTab === "design_studio" ? "brand" : "outline"}
          onClick={() => setProjTab("design_studio")}
          data-testid="project-header-design-studio-btn"
        >
          <I.Compass className="w-3.5 h-3.5 mr-1" /> A–Z Pictorial Design Studio
        </Btn>
        <Btn onClick={() => setRaModalOpen(true)} data-testid="project-generate-ra-btn">
          <I.FileSpreadsheet className="w-3.5 h-3.5 mr-1" /> Generate RA Bill from DPRs
        </Btn>
        {p.tender_id && <Btn variant="outline" onClick={() => nav(`/tenders/${p.tender_id}`)}>Source tender</Btn>}
      </PageHeader>

      <ProjectSeamlessWorkflowRibbon
        cid={cid}
        pid={id}
        project={p}
        reloadKey={k}
        onReload={() => setK((v) => v + 1)}
        onOpenRaModal={() => setRaModalOpen(true)}
        onJumpToPictorial={() => setProjTab("pictorial")}
      />

      <Tabs value={projTab} onValueChange={(val) => { setProjTab(val); setK(k + 1); }}>
        <TabsList className="bg-white border flex-wrap h-auto">
          {[
            ["pictorial", "Pictorial Visual Tracker"],
            ["design_studio", "A–Z Pictorial Design Studio"],
            ["overview", "Overview"],
            ["forecast", "Predictive Forecast (CI)"],
            ["tasks", "Project Tasks"],
            ["wbs", "WBS & Gantt"],
            ["dprs", "DPRs (Daily Progress)"],
            ["billing", "RA Bills & Invoices"],
            ["budget", "5-Head Budget vs Actual"],
            ["procurement", "Procurement Studio"],
            ["sites", "Sites"],
            ["timeline", "Timeline"],
            ["co", "Change Orders"],
            ["hindrance", "Hindrances"],
            ["bgs", "BGs"],
            ["docs", "Drawings & RFIs"],
            ["closure", "Closure Gate"],
          ].map(([v, l]) => <TabsTrigger key={v} value={v} data-testid={`project-tab-${v}`}>{l}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="forecast" className="space-y-4">
          <PredictiveForecastPanel
            cid={cid}
            pid={id}
            initialForecast={d.predictive_forecast}
            onMitigationApplied={() => setK((v) => v + 1)}
          />
        </TabsContent>
        <TabsContent value="pictorial" className="space-y-4">
          <PictorialTracker
            cid={cid}
            pid={id}
            project={p}
            visualFocus={visualFocus}
            onProjectUpdated={() => setK((v) => v + 1)}
            onNavigateTab={(tab) => {
              setProjTab(tab);
              setK((v) => v + 1);
            }}
            onOpenRaModal={() => setRaModalOpen(true)}
          />
        </TabsContent>
        <TabsContent value="design_studio" className="space-y-4">
          <PictorialDesignStudio
            embeddedPid={id}
            isEmbedded={true}
            onProjectChanged={() => setK((v) => v + 1)}
          />
        </TabsContent>
        <TabsContent value="overview" className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Pictorial Progress Tracking System Integrated
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                Interactive House-per-Tower Transmission Line / Railway Corridor, Substation Bay S1–S10 Equipment Tiles, Civil 6-Step Chevrons & SCADA/O&M Visual Tracker
              </div>
            </div>
            <Btn onClick={() => setProjTab("pictorial")} data-testid="overview-open-pictorial-btn">
              <I.Layers className="w-3.5 h-3.5 mr-1" /> Open Pictorial Visual Tracker →
            </Btn>
          </div>

          {p.award_summary?.documents?.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3" data-testid="project-attached-documents-panel">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-900">
                    Attached Contract & NIT Reference Documents · {p.award_summary.project_no}
                  </div>
                  <div className="text-xs text-slate-600">
                    {p.award_summary.tender_ref} · Total Turnkey Value: <b>{inr(p.award_summary.combined_turnkey_total || p.contract_value)}</b>
                  </div>
                </div>
                <Btn variant="outline" onClick={() => setProjTab("docs")}>
                  <I.FileText className="w-3.5 h-3.5 mr-1" /> View Drawings & Documents Register
                </Btn>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {p.award_summary.documents.map((doc, idx) => (
                  <a
                    key={idx}
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-blue-200 bg-white p-3 hover:border-blue-500 transition flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{doc.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{doc.ref} · {doc.pages} Pages</div>
                    </div>
                    <I.ExternalLink className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  </a>
                ))}
              </div>
              {p.award_summary.milestones_schedule_i?.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-1">
                  {p.award_summary.milestones_schedule_i.map((ms, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                      <div className="font-bold text-slate-900">{ms.milestone}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Min {ms.min_financial_pct}% · {crore(ms.target_amount)}
                      </div>
                      <div className="text-[10.5px] font-semibold text-emerald-700 mt-1">{ms.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* INTERNATIONAL EPC GOVERNANCE, MULTI-CURRENCY & PMI EARNED VALUE MANAGEMENT (EVM) PANEL */}
          <div className="rounded-xl border border-indigo-200 bg-white p-4 space-y-3" data-testid="project-international-evm-panel">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-indigo-950 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    FIDIC · PMI EVM · ISO 19650
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    International Contract Governance & Earned Value Management (EVM)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time Schedule Performance Index (SPI), Cost Performance Index (CPI), Estimate at Completion (EAC) & Multi-Currency FIDIC Controls
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
                  value={d.governance?.contract_standard || "FIDIC Silver Book (EPC/Turnkey)"}
                  onChange={async (e) => {
                    await api.put(`/c/${cid}/projects/${id}/governance`, {
                      contract_standard: e.target.value,
                    });
                    setK((v) => v + 1);
                    toast.success(`Updated governing contract standard to ${e.target.value}`);
                  }}
                  data-testid="project-contract-standard-select"
                >
                  <option value="FIDIC Silver Book (EPC/Turnkey)">FIDIC Silver Book (EPC / Turnkey)</option>
                  <option value="FIDIC Yellow Book (Plant & Design-Build)">FIDIC Yellow Book (Plant & Design-Build)</option>
                  <option value="FIDIC Red Book (Construction)">FIDIC Red Book (Measured BOQ)</option>
                  <option value="NEC4 ECC (Engineering & Construction)">NEC4 ECC Target Cost</option>
                  <option value="PGCIL / NTPC / CORE Turnkey">PGCIL / NTPC / CORE Railway Standard</option>
                </select>

                <select
                  className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
                  value={d.governance?.currency || "INR"}
                  onChange={async (e) => {
                    await api.put(`/c/${cid}/projects/${id}/governance`, {
                      currency: e.target.value,
                    });
                    setK((v) => v + 1);
                    toast.success(`Project reporting currency set to ${e.target.value}`);
                  }}
                  data-testid="project-currency-select"
                >
                  <option value="INR">INR (₹) · GST 18%</option>
                  <option value="USD">USD ($) · International</option>
                  <option value="EUR">EUR (€) · EU VAT</option>
                  <option value="AED">AED (د.إ) · GCC VAT 5%</option>
                  <option value="SAR">SAR (﷼) · KSA VAT 15%</option>
                  <option value="GBP">GBP (£) · UK NEC4</option>
                </select>
              </div>
            </div>

            {d.evm && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">SPI (EV / PV)</div>
                  <div className={`text-lg font-extrabold tabular-nums ${d.evm.spi >= 0.98 ? "text-emerald-700" : "text-amber-700"}`}>
                    {d.evm.spi}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {d.evm.spi >= 1 ? "Ahead of Schedule" : "Schedule Watch"}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">CPI (EV / AC)</div>
                  <div className={`text-lg font-extrabold tabular-nums ${d.evm.cpi >= 1 ? "text-emerald-700" : "text-rose-700"}`}>
                    {d.evm.cpi}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {d.evm.cpi >= 1 ? "Under Budget" : "Cost Overrun"}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">Planned Value (PV)</div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {crore(d.evm.pv)}
                  </div>
                  <div className="text-[10px] text-slate-500">BCWS ({d.planned_pct}%)</div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">Earned Value (EV)</div>
                  <div className="text-sm font-extrabold text-emerald-800 tabular-nums mt-0.5">
                    {crore(d.evm.ev)}
                  </div>
                  <div className="text-[10px] text-slate-500">BCWP ({d.physical_pct}%)</div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">Actual Cost (AC)</div>
                  <div className="text-sm font-extrabold text-blue-800 tabular-nums mt-0.5">
                    {crore(d.evm.ac)}
                  </div>
                  <div className="text-[10px] text-slate-500">ACWP Posted</div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">Est. at Completion (EAC)</div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {crore(d.evm.eac)}
                  </div>
                  <div className="text-[10px] text-slate-500">BAC {crore(d.evm.bac)}</div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                  <div className="text-[10.5px] text-slate-500 font-semibold">TCPI (To-Complete)</div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {d.evm.tcpi}
                  </div>
                  <div className="text-[10px] text-slate-500">Efficiency Req.</div>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-2.5">
                  <div className="text-[10.5px] text-rose-800 font-semibold">Critical Path & EOT</div>
                  <div className="text-sm font-extrabold text-rose-900 tabular-nums mt-0.5">
                    {d.evm.critical_wbs_count} Critical · +{d.evm.eot_days_claimed || 0}d
                  </div>
                  <div className="text-[10px] text-rose-700">FIDIC 20.1 Notice Bar: 28d</div>
                </div>
              </div>
            )}

            {/* Predictive Completion & Budget Overrun Confidence Interval Summary Strip */}
            {d.predictive_forecast && (
              <div
                className="rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-white to-amber-50/60 p-3.5 flex flex-wrap items-center justify-between gap-3"
                data-testid="overview-predictive-forecast-strip"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded bg-indigo-900 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                      MONTE CARLO PREDICTIVE FORECAST (P50 / P80 / P95 CI)
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      Completion Confidence Interval:{" "}
                      <span className="font-mono text-indigo-800">
                        {dmy(d.predictive_forecast.schedule_forecast?.intervals?.P50?.completion_date)} (P50) →{" "}
                        {dmy(d.predictive_forecast.schedule_forecast?.intervals?.P80?.completion_date)} (P80) →{" "}
                        {dmy(d.predictive_forecast.schedule_forecast?.intervals?.P95?.completion_date)} (P95)
                      </span>
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-4">
                    <span>
                      On-Time Prob:{" "}
                      <b className="text-emerald-700">
                        {d.predictive_forecast.schedule_forecast?.on_time_probability_pct}%
                      </b>
                    </span>
                    <span>
                      P80 Cost (80% CI):{" "}
                      <b className="text-slate-900">
                        {crore(d.predictive_forecast.cost_forecast?.intervals?.P80?.eac)}
                      </b>{" "}
                      (
                      <b
                        className={
                          (d.predictive_forecast.cost_forecast?.intervals?.P80?.overrun_amt || 0) > 0
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }
                      >
                        {(d.predictive_forecast.cost_forecast?.intervals?.P80?.overrun_amt || 0) > 0
                          ? `+${crore(d.predictive_forecast.cost_forecast?.intervals?.P80?.overrun_amt)} / +${d.predictive_forecast.cost_forecast?.intervals?.P80?.overrun_pct}% Overrun`
                          : "Within Budget"}
                      </b>
                      )
                    </span>
                    <span>
                      P95 Tail EAC:{" "}
                      <b className="text-rose-800">
                        {crore(d.predictive_forecast.cost_forecast?.intervals?.P95?.eac)}
                      </b>
                    </span>
                  </div>
                </div>
                <Btn onClick={() => setProjTab("forecast")} data-testid="overview-open-forecast-btn">
                  <I.TrendingUp className="w-3.5 h-3.5 mr-1" /> Open Monte Carlo Forecast Studio →
                </Btn>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <Kpi label="Contract value" value={crore(p.contract_value)} sub={`Original ${crore(p.original_value)}`} testid="kpi-contract" /><Kpi label="Physical progress" value={`${numf(d.physical_pct)}%`} testid="kpi-physical" />
            <Kpi label="Billed" value={`${numf(d.billed_pct)}%`} sub={inr(p.billed_value)} /><Kpi label="Cost incurred" value={`${numf(d.cost_pct)}%`} sub={inr(d.actual_total)} />
            <Kpi label="Projected margin" value={d.projected_margin_pct === null ? "-" : `${numf(d.projected_margin_pct, 1)}%`} /><Kpi label="Pending COs" value={d.pending_change_orders} tone={d.pending_change_orders ? "red" : ""} />
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="bg-white border rounded-lg p-3 lg:col-span-2"><div className="font-semibold text-[13px] mb-2">Earned Value S-curve: Planned (PV) vs Earned (EV) vs Actual Cost (AC) (%)</div>
              <ResponsiveContainer width="100%" height={240}><LineChart data={d.s_curve}><CartesianGrid strokeDasharray="3 3" stroke="#eef1f5" /><XAxis dataKey="month" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} domain={[0, 100]} /><Tooltip /><Legend /><Line dataKey="planned" name="Planned (PV %)" stroke="#98A2B3" strokeDasharray="5 4" dot={false} /><Line dataKey="actual" name="Earned (EV %)" stroke="var(--brand-primary)" strokeWidth={2} /><Line dataKey="ac_pct" name="Actual Cost (AC %)" stroke="#E11D48" strokeWidth={1.8} dot={false} /></LineChart></ResponsiveContainer></div>
            <div className="bg-white border rounded-lg p-3"><div className="font-semibold text-[13px] mb-2">Earned value</div>
              <ResponsiveContainer width="100%" height={240}><BarChart data={ev}><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="v" fill="var(--brand-accent)" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </div>
          <div className="bg-white border rounded-lg"><div className="p-3 font-semibold text-[13px] border-b">Multi-site comparison</div>
            <table className="erp-table w-full" data-testid="site-compare"><thead><tr><th>Site</th><th className="n">DPRs</th><th className="n">Work value</th><th className="n">Contribution</th><th>Last DPR</th><th /></tr></thead>
              <tbody>{d.sites.map((s) => <tr key={s.site_id}><td>{s.site}</td><td className="n">{s.dpr_count}</td><td className="n">{inr(s.work_value)}</td><td className="n">{numf(s.contribution_pct)}%</td><td>{dmy(s.last_dpr)}</td><td>{s.missing && <Badge t="red">Missing DPR</Badge>}</td></tr>)}</tbody></table></div>
        </TabsContent>
        <TabsContent value="tasks" className="space-y-3">
          <div className="bg-blue-50 border border-blue-200 rounded p-2.5 text-[12px]">
            <b>Execution Flow:</b> Every Task & Micro Sub-Task is linked to a Schedule-G <b>WBS Item</b> and its <b>Pictorial Visual Representation</b> → Site Engineers log daily progress in <b>DPRs</b> → Accounts combines non-billed DPRs into <b>Project RA Bills</b>.
          </div>
          <ProjectTasksPictorialBreakdown
            cid={cid}
            projectId={id}
            reloadKey={k}
            onJumpToVisual={(target) => {
              setVisualFocus({ ...target, ts: Date.now() });
              setProjTab("pictorial");
            }}
          />
          <RegisterTable reg="tasks" filter={F} title="Project Execution Tasks Register (Add / Edit)" reloadKey={k} />
        </TabsContent>
        <TabsContent value="wbs" className="space-y-3">
          <WbsTree
            cid={cid}
            rows={wbs}
            project={p}
            onUpdated={() => setK((v) => v + 1)}
            onJumpToVisual={(target) => {
              setVisualFocus({ ...target, ts: Date.now() });
              setProjTab("pictorial");
            }}
          />
        </TabsContent>
        <TabsContent value="sites"><RegisterTable reg="sites" filter={F} /></TabsContent>
        <TabsContent value="budget"><BudgetTable project={p} /></TabsContent>
        <TabsContent value="procurement"><ProjectBOQStudio projectId={id} /></TabsContent>
        <TabsContent value="timeline"><ProjectTimeline projectId={id} /></TabsContent>
        <TabsContent value="dprs" className="space-y-3">
          <div className="flex items-center justify-between bg-slate-50 border rounded p-2.5 text-[12px]">
            <span>Approved DPRs update WBS physical progress and remain queued as <b>Non-Billed</b> until combined into an RA Bill.</span>
            <Btn onClick={() => setRaModalOpen(true)} data-testid="dpr-tab-generate-ra">
              <I.FileSpreadsheet className="w-3.5 h-3.5 mr-1" /> Combine Non-Billed DPRs → RA Bill
            </Btn>
          </div>
          <RegisterTable reg="dprs" filter={F} reloadKey={k} />
        </TabsContent>
        <TabsContent value="billing" className="space-y-3">
          <div className="flex items-center justify-between bg-indigo-50 border border-indigo-200 rounded p-3 text-[12px]">
            <div>
              <b>Project-Wise RA Bill Generation:</b> Select non-billed DPRs for this project, combine & edit WBS line quantities/rates, and generate an RA Bill.
            </div>
            <Btn onClick={() => setRaModalOpen(true)} data-testid="billing-tab-generate-ra">
              <I.Plus className="w-3.5 h-3.5 mr-1" /> Generate RA Bill from Non-Billed DPRs
            </Btn>
          </div>
          <RegisterTable reg="ra_bills" filter={F} actions={actions.ra_bills} reloadKey={k} />
          <RegisterTable reg="invoices" filter={F} compact reloadKey={k} />
        </TabsContent>
        <TabsContent value="co"><RegisterTable reg="change_orders" filter={F} /></TabsContent>
        <TabsContent value="hindrance"><RegisterTable reg="hindrances" filter={F} /></TabsContent>
        <TabsContent value="bgs" className="space-y-3"><RegisterTable reg="bgs" filter={F} /><RegisterTable reg="mob_advances" filter={F} compact /></TabsContent>
        <TabsContent value="docs" className="space-y-3"><RegisterTable reg="drawings" filter={F} /><RegisterTable reg="rfis" filter={F} /></TabsContent>
        <TabsContent value="closure"><ClosureGate projectId={id} /></TabsContent>
      </Tabs>

      <GenerateRaFromDprsModal
        open={raModalOpen}
        onClose={() => setRaModalOpen(false)}
        projectId={id}
        onCreated={() => setK(k + 1)}
      />
    </div>
  );
}

function ProjectSeamlessWorkflowRibbon({ cid, pid, project, reloadKey, onReload, onOpenRaModal, onJumpToPictorial }) {
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [lastCascade, setLastCascade] = useState(null);

  const loadActions = async () => {
    if (!cid || !pid) return;
    try {
      const r = await api.get(`/c/${cid}/projects/${pid}/next-actions`);
      setData(r.data);
      if (r.data?.cascade_log?.[0] && !lastCascade) {
        setLastCascade(r.data.cascade_log[0]);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadActions();
  }, [cid, pid, reloadKey]);

  if (!data) return null;

  const triggerAction = async (act) => {
    if (act.action_type === "open_ra_modal") {
      onOpenRaModal?.();
      return;
    }
    setBusyAction(act.id);
    try {
      const r = (
        await api.post(`/c/${cid}/projects/${pid}/auto-cascade`, {
          action_type: act.action_type,
        })
      ).data;
      if (act.action_type === "run_cascade" && r.cascade) {
        setLastCascade(r.cascade);
        toast.success(
          `4-Way Auto-Cascade Complete: Visual Chart (${r.cascade.visual_element_updated}) → MAR Deducted (${r.cascade.mar_deduction_ref}) → Sub-Ledger Accrued → RA Bill Queued`
        );
      } else if (act.action_type === "release_all_afc") {
        toast.success(`Released ${r.released_count} drawings as ISO 19650 Code-1 AFC`);
      } else if (act.action_type === "run_kickoff_autopilot") {
        toast.success(
          `Execution Kickoff Autopilot Synced: ${r.wbs_linked} WBS items linked with MDL Code-1 AFC Drawings & Long-Lead PRs`
        );
      }
      await loadActions();
      onReload?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusyAction(null);
  };

  return (
    <div
      className="mb-3 rounded-xl border border-indigo-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-3.5 text-white shadow-xs space-y-2.5"
      data-testid="project-seamless-workflow-ribbon"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
            ZERO-RE-ENTRY AUTOPILOT
          </span>
          <span className="text-xs font-bold text-white">
            Guided Next-Best-Action Ribbon & 4-Way Cross-Module Auto-Cascading (DPR/GRN → Visual Chart → MAR Store → Sub-Ledger → Client RA Bill)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQrModal((v) => !v)}
            className="rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 px-2.5 py-1 text-[11px] font-bold text-sky-200"
            data-testid="open-qr-field-tags-btn"
          >
            QR Field Asset Tags ({data.qr_assets?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => nav(`/mobile/dpr?project_id=${pid}`)}
            className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-slate-200"
            data-testid="open-mobile-qr-scanner-btn"
          >
            Open Mobile QR Field DPR →
          </button>
        </div>
      </div>

      {/* 4 Guided Next-Best-Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        {(data.actions || []).map((act) => (
          <div
            key={act.id}
            className="rounded-lg border border-slate-700/90 bg-slate-950/80 p-2.5 flex flex-col justify-between gap-2"
            data-testid={`next-action-card-${act.id}`}
          >
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  {act.category}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                    act.priority === "HIGH"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {act.priority}
                </span>
              </div>
              <div className="font-bold text-white mt-1 leading-snug">{act.title}</div>
              <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">{act.subtitle}</div>
            </div>
            <button
              type="button"
              disabled={busyAction === act.id}
              onClick={() => triggerAction(act)}
              className="w-full rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-[11px] py-1.5 px-2 transition"
              data-testid={`next-action-btn-${act.id}`}
            >
              {busyAction === act.id ? "Cascading Across Modules…" : act.cta_label}
            </button>
          </div>
        ))}
      </div>

      {/* Latest 4-Way Auto-Cascade Live Audit Receipt */}
      {lastCascade && (
        <div
          className="rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
          data-testid="latest-cascade-receipt"
        >
          <div className="flex flex-wrap items-center gap-2 text-emerald-200">
            <span className="rounded bg-emerald-500 text-slate-950 font-extrabold px-1.5 py-0.5 text-[10px]">
              4-WAY CASCADE VERIFIED
            </span>
            <span>
              <b>1. Visual Chart:</b> {lastCascade.visual_element_updated} ({lastCascade.physical_pct}% Physical)
            </span>
            <span>→</span>
            <span>
              <b>2. MAR Inventory:</b> {lastCascade.mar_item} ({lastCascade.mar_deduction_ref})
            </span>
            <span>→</span>
            <span>
              <b>3. Sub-Ledger:</b> {inr(lastCascade.sub_accrued_value)} Accrued
            </span>
            <span>→</span>
            <span>
              <b>4. RA Bill Queue:</b> {inr(lastCascade.ra_bill_queued_value)} Ready
            </span>
          </div>
          <button
            type="button"
            onClick={onJumpToPictorial}
            className="underline text-emerald-300 hover:text-white font-semibold"
          >
            Inspect on Visual Chart →
          </button>
        </div>
      )}

      {/* Printable & Scannable QR Field Asset Tags Panel */}
      {showQrModal && (
        <div
          className="rounded-xl border border-sky-400/40 bg-slate-950 p-3 space-y-2.5"
          data-testid="project-qr-asset-tags-panel"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-sky-300">
                Printable & Scannable QR Field Asset Tags — Towers, OHE Masts, Conductor Drums & Switchyard Bays
              </div>
              <div className="text-[11px] text-slate-400">
                Field engineers scan any tag in the Mobile App to auto-load its Code-1 AFC Drawing, ITP Check-sheet, GPS coordinates & 1-Tap Photo DPR
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-[11px] px-2.5 py-1"
            >
              Print QR Tag Sheet
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            {(data.qr_assets || []).slice(0, 8).map((qa) => (
              <div
                key={qa.id}
                className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] text-sky-400 font-bold">{qa.qr_code}</div>
                  <div className="font-bold text-white">{qa.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {qa.afc_drawing} · {qa.itp_ref}
                  </div>
                  <div className="text-[10px] text-emerald-400">
                    GPS {qa.gps} · {qa.progress_pct}% Done
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => nav(`/mobile/dpr?qr=${encodeURIComponent(qa.qr_code)}&project_id=${pid}`)}
                  className="rounded bg-slate-800 hover:bg-sky-500 hover:text-slate-950 border border-slate-700 px-2 py-1.5 text-[10px] font-bold text-sky-300 whitespace-nowrap"
                  data-testid={`scan-qr-tag-${qa.tag_code}`}
                >
                  Simulate Scan →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectTasksPictorialBreakdown({ cid, projectId, reloadKey, onJumpToVisual }) {
  const [tasks, setTasks] = useState([]);

  const loadTasks = () => {
    if (!cid || !projectId) return;
    api
      .get(`/c/${cid}/r/tasks`, { params: { project_id: projectId } })
      .then((r) => setTasks(r.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadTasks();
  }, [cid, projectId, reloadKey]);

  const toggleSubtask = async (task, subIdx) => {
    const nextSubs = (task.subtasks || []).map((st, i) =>
      i === subIdx ? { ...st, done: !st.done } : st
    );
    const allDone = nextSubs.length > 0 && nextSubs.every((s) => s.done);
    try {
      await api.put(`/c/${cid}/r/tasks/${task.id}`, {
        ...task,
        subtasks: nextSubs,
        status: allDone ? "Completed" : "In Progress",
      });
      loadTasks();
      toast.success("Micro sub-task status updated");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  if (!tasks.length) return null;

  return (
    <div
      className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
      data-testid="project-tasks-pictorial-breakdown"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <div className="text-xs font-bold text-slate-900">
            Detailed Task & Micro Sub-Task Breakdown Linked to Pictorial Representations
          </div>
          <div className="text-[11px] text-slate-500">
            Click any micro sub-task checkbox to toggle completion, or click &ldquo;Open Pictorial Micro View&rdquo; to inspect its linked Substation Bay, Switching Post, Civil Building or SCADA package.
          </div>
        </div>
        <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
          {tasks.length} WBS-Linked Execution Tasks
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {tasks.map((t) => {
          const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
          const doneCount = subs.filter((s) => s.done).length;
          const pct = subs.length > 0 ? Math.round((doneCount / subs.length) * 100) : t.status === "Completed" ? 100 : 50;
          return (
            <div
              key={t.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 flex flex-col justify-between gap-2.5"
              data-testid={`task-pictorial-card-${t.id}`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {t.wbs_code && (
                        <span className="rounded bg-indigo-100 text-indigo-900 border border-indigo-200 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          WBS {t.wbs_code}
                        </span>
                      )}
                      <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        Assignee: {t.assignee || "Site Lead"}
                      </span>
                      <span className="rounded bg-emerald-100 text-emerald-900 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        {pct}% ({doneCount}/{subs.length} Micro Sub-Tasks)
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 leading-snug pt-0.5">
                      {t.title}
                    </div>
                  </div>
                </div>

                {subs.length > 0 && (
                  <div className="space-y-1 bg-white rounded-lg border border-slate-200/80 p-2">
                    {subs.map((st, idx) => (
                      <label
                        key={idx}
                        className="flex items-start gap-2 text-[11.5px] cursor-pointer hover:bg-slate-50 rounded px-1 py-0.5"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 accent-emerald-600"
                          checked={Boolean(st.done)}
                          onChange={() => toggleSubtask(t, idx)}
                        />
                        <span className={st.done ? "line-through text-slate-400" : "text-slate-800 font-medium"}>
                          {st.title}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-[11px]">
                <span className="text-slate-500">Due: {dmy(t.due_date)}</span>
                <button
                  type="button"
                  onClick={() =>
                    onJumpToVisual?.({
                      sheetId: t.visual_sheet_id || null,
                      bayId: t.visual_bay_id || "all",
                      itemId: t.visual_item_id || null,
                      sheetType: "substation",
                      spotlightStep: "all",
                    })
                  }
                  data-testid={`task-jump-pictorial-${t.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 text-[11px] font-bold transition"
                >
                  <span>Open Linked Pictorial Micro Representation</span>
                  <span>→</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

