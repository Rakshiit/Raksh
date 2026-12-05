import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { Kpi, PageHeader, Btn, Badge, SoothingThemePicker, inputCls } from "@/components/common";
import { crore, inr, numf, dmy } from "@/lib/fmt";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  Settings,
  TrendingUp,
  Clock,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Layers,
  LayoutGrid,
  Table as TableIcon,
  Search,
  Palette,
  Sparkles,
  CalendarClock,
  ShieldAlert,
  Compass,
} from "lucide-react";

const TIMELINE_BADGE_TONE = {
  Ahead: "green",
  "On Track": "green",
  Completed: "blue",
  Watch: "amber",
  Delayed: "red",
};

const BUDGET_BADGE_TONE = {
  Healthy: "green",
  Watch: "amber",
  "Overrun Risk": "red",
};

const BUDGET_BAR_COLOR = {
  Healthy: "#10B981",
  Watch: "#F59E0B",
  "Overrun Risk": "#E11D48",
};

const TIMELINE_BAR_COLOR = {
  Ahead: "#059669",
  "On Track": "#2563EB",
  Completed: "#0284C7",
  Watch: "#D97706",
  Delayed: "#E11D48",
};

export function OngoingProjectsKpiSection({
  projects = [],
  portfolioKpis = {},
  defaultViewMode = "cards",
  showCharts = true,
}) {
  const nav = useNavigate();
  const [scope, setScope] = useState("ongoing"); // ongoing | all | completed
  const [timelineFilter, setTimelineFilter] = useState("ALL");
  const [stateFilter, setStateFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState(defaultViewMode); // cards | table
  const [spotlightId, setSpotlightId] = useState("PORTFOLIO");

  const statesAvailable = useMemo(() => {
    const s = new Set();
    projects.forEach((p) => {
      if (p.state) s.add(p.state);
    });
    return Array.from(s);
  }, [projects]);

  const counts = useMemo(() => {
    const ongoing = projects.filter((p) => p.status === "Active" && !p.archived).length;
    const completed = projects.filter((p) => p.status === "Closed" || p.archived).length;
    return { ongoing, completed, all: projects.length };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (scope === "ongoing" && (p.status !== "Active" || p.archived)) return false;
      if (scope === "completed" && p.status !== "Closed" && !p.archived) return false;
      if (timelineFilter !== "ALL" && p.timeline_status !== timelineFilter) return false;
      if (stateFilter !== "ALL" && p.state !== stateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.code || ""} ${p.name || ""} ${p.client || ""} ${p.state || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, scope, timelineFilter, stateFilter, search]);

  const spotlightProject = useMemo(() => {
    if (spotlightId === "PORTFOLIO") return null;
    return projects.find((p) => p.id === spotlightId) || null;
  }, [projects, spotlightId]);

  const headChartData = useMemo(() => {
    if (spotlightProject?.head_breakdown?.length) {
      return spotlightProject.head_breakdown.map((h) => ({
        head: h.head,
        Budget: Math.round(h.budget / 1e5),
        Actual: Math.round(h.actual / 1e5),
        utilization_pct: h.utilization_pct,
      }));
    }
    return (portfolioKpis?.head_portfolio || []).map((h) => ({
      head: h.head,
      Budget: Math.round(h.budget / 1e5),
      Actual: Math.round(h.actual / 1e5),
      utilization_pct: h.utilization_pct,
    }));
  }, [spotlightProject, portfolioKpis]);

  const projectComparisonChartData = useMemo(() => {
    const list = filteredProjects.length ? filteredProjects : projects;
    return list.map((p) => ({
      code: p.code,
      name: p.name,
      Budget: Math.round((p.budget_total || p.budget || 0) / 1e5),
      Actual: Math.round((p.actual_total || p.actual || 0) / 1e5),
      budget_utilization_pct: p.budget_utilization_pct ?? 0,
      physical_pct: p.physical_pct ?? 0,
      time_elapsed_pct: p.time_elapsed_pct ?? 0,
    }));
  }, [filteredProjects, projects]);

  return (
    <div className="space-y-5" data-testid="project-kpi-dashboard">
      {/* Filter & View Mode Toolbar */}
      <div className="erp-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScope("ongoing")}
            data-testid="filter-scope-ongoing"
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
              scope === "ongoing"
                ? "brand-btn shadow-2xs"
                : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Ongoing EPC Projects ({counts.ongoing})
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            data-testid="filter-scope-all"
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
              scope === "all"
                ? "brand-btn shadow-2xs"
                : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            All Projects ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setScope("completed")}
            data-testid="filter-scope-completed"
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
              scope === "completed"
                ? "brand-btn shadow-2xs"
                : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Completed ({counts.completed})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by code, project or client…"
              className="h-8 w-52 pl-8 pr-2.5 rounded-lg border border-slate-200/90 bg-slate-50/60 text-[12px] focus:bg-white focus:outline-none"
              data-testid="filter-project-search"
            />
          </div>

          <select
            value={timelineFilter}
            onChange={(e) => setTimelineFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12px] text-slate-700"
            data-testid="filter-timeline-status"
          >
            <option value="ALL">All Timeline Statuses</option>
            <option value="On Track">On Track</option>
            <option value="Ahead">Ahead of Schedule</option>
            <option value="Watch">Schedule Watch</option>
            <option value="Delayed">Delayed</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200/90 bg-white px-2.5 text-[12px] text-slate-700"
            data-testid="filter-project-state"
          >
            <option value="ALL">All States</option>
            {statesAvailable.map((st) => (
              <option key={st} value={st}>
                State: {st}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-slate-200/90 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              data-testid="view-mode-cards"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
                viewMode === "cards" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> KPI Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              data-testid="view-mode-table"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
                viewMode === "table" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" /> Register Table
            </button>
          </div>
        </div>
      </div>

      {/* Ongoing EPC Project KPI Cards */}
      {viewMode === "cards" && (
        <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="project-kpi-cards-grid">
          {filteredProjects.map((p) => {
            const budgetBarColor = BUDGET_BAR_COLOR[p.budget_status] || "#10B981";
            const timelineBarColor = TIMELINE_BAR_COLOR[p.timeline_status] || "#2563EB";
            const isSpotlight = spotlightId === p.id;
            return (
              <div
                key={p.id}
                data-testid={`project-kpi-card-${p.code}`}
                className={`erp-card p-5 flex flex-col justify-between transition-all ${
                  isSpotlight ? "ring-2 ring-[var(--brand-primary)]" : ""
                }`}
              >
                <div>
                  {/* Card Top Metadata & Status Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[12px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200/80">
                        {p.code}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200/60">
                        {p.state}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <Badge t={TIMELINE_BADGE_TONE[p.timeline_status] || "blue"}>
                        {p.timeline_status || "On Track"}
                      </Badge>
                      <Badge t={BUDGET_BADGE_TONE[p.budget_status] || "green"}>
                        Budget: {p.budget_status || "Healthy"}
                      </Badge>
                    </div>
                  </div>

                  {/* Project Title & Client */}
                  <h3
                    onClick={() => nav(`/projects/${p.id}`)}
                    className="font-heading font-semibold text-[15px] text-slate-900 mt-2.5 leading-snug hover:text-[var(--brand-primary)] cursor-pointer transition-colors"
                  >
                    {p.name}
                  </h3>
                  <div className="text-[12px] text-slate-500 mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate">{p.client || "EPC Client"}</span>
                    <span className="num font-medium text-slate-700 shrink-0">
                      Contract {crore(p.contract_value)}
                    </span>
                  </div>

                  {/* KPI Block 1: Budget Utilization */}
                  <div
                    className="mt-4 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2.5"
                    data-testid={`budget-kpi-${p.code}`}
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-slate-700 flex items-center gap-1.5">
                        <Wallet className="w-3.5 h-3.5 text-slate-400" />
                        Budget Utilization
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 num">
                          CPI <b className="text-slate-800">{numf(p.cpi ?? 1, 2)}</b>
                        </span>
                        <span className="font-semibold text-[13px] num text-slate-900">
                          {numf(p.budget_utilization_pct, 1)}%
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.max(2, p.budget_utilization_pct || 0))}%`,
                          background: budgetBarColor,
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-0.5 text-[11px]">
                      <div>
                        <div className="text-slate-400">Actual Spend</div>
                        <div className="font-semibold text-slate-800 num">{crore(p.actual_total)}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">5-Head Budget</div>
                        <div className="font-semibold text-slate-800 num">{crore(p.budget_total)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-400">Remaining</div>
                        <div
                          className={`font-semibold num ${
                            (p.budget_remaining || 0) < 0 ? "text-rose-600" : "text-emerald-700"
                          }`}
                        >
                          {crore(p.budget_remaining)}
                        </div>
                      </div>
                    </div>

                    {/* 5 Cost Head Mini Breakdown */}
                    {Array.isArray(p.head_breakdown) && p.head_breakdown.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                        <div className="text-[10.5px] font-medium uppercase tracking-wider text-slate-400">
                          5-Cost-Head Utilization
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {p.head_breakdown.map((hb) => {
                            const shortHead =
                              {
                                Material: "Material",
                                Labour: "Labour",
                                Subcontractor: "Subcon",
                                Equipment: "Equip",
                                Overheads: "Ovhds",
                              }[hb.head] || hb.head;
                            return (
                              <div
                                key={hb.head}
                                className="bg-white rounded-md py-1.5 px-1 border border-slate-200/60 text-center"
                                title={`${hb.head}: ${inr(hb.actual)} / ${inr(hb.budget)} (${hb.utilization_pct}%)`}
                              >
                                <div className="text-[10px] text-slate-500 whitespace-nowrap">
                                  {shortHead}
                                </div>
                                <div
                                  className={`text-[11px] font-semibold num mt-0.5 ${
                                    hb.overrun ? "text-rose-600" : "text-slate-800"
                                  }`}
                                >
                                  {numf(hb.utilization_pct, 0)}%
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* KPI Block 2: Timeline & Schedule Status */}
                  <div
                    className="mt-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2.5"
                    data-testid={`timeline-kpi-${p.code}`}
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[12px]">
                      <span className="font-medium text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
                        <CalendarClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        Timeline Status
                      </span>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="text-[11px] text-slate-500 num">
                          SPI <b className="text-slate-800">{numf(p.spi ?? 1, 2)}</b>
                        </span>
                        <span
                          className={`text-[11.5px] font-semibold num ${
                            (p.schedule_variance_pct || 0) < -5
                              ? "text-rose-600"
                              : (p.schedule_variance_pct || 0) >= 0
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {(p.schedule_variance_pct || 0) >= 0 ? "+" : ""}
                          {numf(p.schedule_variance_pct, 1)}% vs plan
                        </span>
                      </div>
                    </div>

                    {/* Dual Progress Track: Physical Progress vs Time Elapsed */}
                    <div className="space-y-1.5">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500">Physical Completion</span>
                          <span className="font-semibold text-slate-800 num">
                            {numf(p.physical_pct, 1)}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, Math.max(2, p.physical_pct || 0))}%`,
                              background: timelineBarColor,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500">Schedule Time Elapsed</span>
                          <span className="font-medium text-slate-600 num">
                            {numf(p.time_elapsed_pct, 1)}% ({p.elapsed_days}d / {p.total_days}d)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-slate-400 transition-all duration-300"
                            style={{
                              width: `${Math.min(100, Math.max(2, p.time_elapsed_pct || 0))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                      <span className="num">
                        {dmy(p.start_date)} → {dmy(p.end_date)}
                      </span>
                      <span className="font-semibold text-slate-700 num">
                        {p.status === "Closed"
                          ? "Completed"
                          : `${p.days_remaining ?? 0} days remaining`}
                      </span>
                    </div>
                  </div>

                  {/* KPI Block 3: Predictive Completion & Budget Overrun Confidence Intervals (P50 / P80 / P95) */}
                  {p.forecast && (
                    <div
                      className="mt-3 p-3 rounded-xl bg-indigo-50/55 border border-indigo-200/75 space-y-2 text-[11px]"
                      data-testid={`forecast-kpi-${p.code}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-950 uppercase tracking-wider text-[10px]">
                          Predictive Forecast (80% CI Bound)
                        </span>
                        <span className="text-[10px] font-semibold text-slate-600">
                          On-Time Prob: <b className="text-emerald-700">{p.forecast.on_time_probability_pct}%</b>
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-white p-2 border border-indigo-100">
                          <div className="text-[10px] text-slate-400">Est. Finish [P50 → P80]</div>
                          <div className="font-bold text-slate-900 num mt-0.5">
                            {dmy(p.forecast.p80_completion_date)}
                          </div>
                          <div
                            className={`text-[10px] font-semibold num ${
                              p.forecast.p80_delay_days > 0 ? "text-amber-700" : "text-emerald-700"
                            }`}
                          >
                            P50 {dmy(p.forecast.p50_completion_date)} (
                            {p.forecast.p80_delay_days > 0
                              ? `+${p.forecast.p80_delay_days}d`
                              : `${p.forecast.p80_delay_days}d`}
                            )
                          </div>
                        </div>
                        <div className="rounded-lg bg-white p-2 border border-indigo-100">
                          <div className="text-[10px] text-slate-400">P80 Cost (EAC) & Overrun</div>
                          <div className="font-bold text-slate-900 num mt-0.5">
                            {crore(p.forecast.p80_eac)}
                          </div>
                          <div
                            className={`text-[10px] font-semibold num ${
                              p.forecast.p80_overrun_amt > 0 ? "text-rose-600" : "text-emerald-700"
                            }`}
                          >
                            {p.forecast.p80_overrun_amt > 0
                              ? `+${crore(p.forecast.p80_overrun_amt)} (+${p.forecast.p80_overrun_pct}%)`
                              : "Within Budget"}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer: Billing, Margin & Quick Actions */}
                <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-[11.5px]">
                    <div>
                      <span className="text-slate-400">Billed: </span>
                      <span className="font-semibold text-slate-800 num">
                        {numf(p.billed_pct, 0)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Est. Margin: </span>
                      <span className="font-semibold text-emerald-700 num">
                        {numf(p.projected_margin_pct, 1)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {showCharts && (
                      <button
                        type="button"
                        onClick={() => setSpotlightId(isSpotlight ? "PORTFOLIO" : p.id)}
                        data-testid={`spotlight-project-${p.code}`}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium border transition-colors ${
                          isSpotlight
                            ? "border-slate-800 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {isSpotlight ? "In Focus" : "5-Head Chart"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => nav(`/pictorial-design/${p.id}`)}
                      data-testid={`open-project-pictorial-studio-${p.code}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-medium border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-colors"
                    >
                      <Compass className="w-3.5 h-3.5" /> Pictorial Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => nav(`/projects/${p.id}`)}
                      data-testid={`open-project-${p.code}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-medium brand-btn"
                    >
                      Workspace <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Analytical Charts Row */}
      {showCharts && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="erp-card p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <div className="font-heading font-semibold text-[14px] text-slate-800">
                  Budget vs Actual Spend by Project (₹ Lakhs)
                </div>
                <div className="text-[11.5px] text-slate-500">
                  Allocated 5-head budget compared against actual certified spend across EPC projects
                </div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={projectComparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis
                  tickFormatter={(v) => `₹${v}L`}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <Tooltip formatter={(v) => `₹${numf(v)} Lakhs`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Budget" name="Allocated Budget (₹L)" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="Actual"
                  name="Actual Spend (₹L)"
                  fill="var(--brand-primary)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="erp-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="font-heading font-semibold text-[14px] text-slate-800">
                  5-Cost-Head Budget Utilization{" "}
                  {spotlightProject ? `· ${spotlightProject.code}` : "· Portfolio Total"}
                </div>
                <div className="text-[11.5px] text-slate-500">
                  Material, Labour, Subcontractor, Equipment & Overheads (₹ Lakhs)
                </div>
              </div>
              <select
                value={spotlightId}
                onChange={(e) => setSpotlightId(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[12px] text-slate-700"
                data-testid="head-chart-project-selector"
              >
                <option value="PORTFOLIO">All Ongoing Projects (Portfolio)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={headChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="head" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis
                  tickFormatter={(v) => `₹${v}L`}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <Tooltip formatter={(v) => `₹${numf(v)} Lakhs`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Budget" name="Head Budget (₹L)" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="Actual"
                  name="Head Actual (₹L)"
                  fill="var(--brand-accent)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Structured KPI Register Table (Always visible when viewMode === 'table' or as clean executive matrix) */}
      <div className="erp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200/70 flex items-center justify-between">
          <div>
            <span className="font-heading font-semibold text-[14px] text-slate-800">
              EPC Projects — Budget Utilization & Timeline Status Matrix
            </span>
            <span className="text-[11.5px] text-slate-500 ml-2">
              Click any project row to open its full execution & billing workspace
            </span>
          </div>
          <span className="text-[11.5px] text-slate-500 num">
            Showing {filteredProjects.length} of {projects.length} project(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="erp-table w-full">
            <thead>
              <tr>
                <th>Project Code</th>
                <th>Project & Client</th>
                <th>State</th>
                <th className="n">Contract</th>
                <th className="n">Budget Util %</th>
                <th className="n">Actual / Budget</th>
                <th>Budget Health</th>
                <th className="n">Physical vs Time</th>
                <th className="n">SPI / CPI</th>
                <th>Predicted Finish (P80 CI)</th>
                <th className="n">P80 EAC / Overrun</th>
                <th>Timeline Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map((p) => (
                <tr
                  key={p.id}
                  className="cursor-pointer"
                  onClick={() => nav(`/projects/${p.id}`)}
                  data-testid={`dash-project-${p.code}`}
                >
                  <td className="font-mono font-semibold text-slate-800">{p.code}</td>
                  <td className="max-w-[290px]">
                    <div className="font-medium text-slate-800 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {p.client} · {dmy(p.start_date)} → {dmy(p.end_date)}
                    </div>
                  </td>
                  <td>{p.state}</td>
                  <td className="n font-medium">{crore(p.contract_value)}</td>
                  <td className="n">
                    <span className="font-semibold">{numf(p.budget_utilization_pct, 1)}%</span>
                  </td>
                  <td className="n text-[11.5px]">
                    <span className="font-medium text-slate-800">{crore(p.actual_total)}</span>
                    <span className="text-slate-400"> / {crore(p.budget_total)}</span>
                  </td>
                  <td>
                    <Badge t={BUDGET_BADGE_TONE[p.budget_status] || "green"}>
                      {p.budget_status || "Healthy"}
                    </Badge>
                  </td>
                  <td className="n">
                    <span className="font-semibold text-slate-800">{numf(p.physical_pct, 1)}%</span>
                    <span className="text-slate-400 text-[11px]">
                      {" "}
                      / {numf(p.time_elapsed_pct, 0)}% time
                    </span>
                  </td>
                  <td className="n text-[11.5px]">
                    <span>{numf(p.spi ?? 1, 2)}</span>
                    <span className="text-slate-400"> · </span>
                    <span>{numf(p.cpi ?? 1, 2)}</span>
                  </td>
                  <td className="text-[11.5px] num">
                    {p.forecast ? (
                      <div>
                        <span className="font-semibold text-slate-900">
                          {dmy(p.forecast.p80_completion_date)}
                        </span>
                        <span
                          className={`ml-1 text-[10.5px] font-bold ${
                            p.forecast.p80_delay_days > 0 ? "text-amber-700" : "text-emerald-700"
                          }`}
                        >
                          ({p.forecast.p80_delay_days > 0 ? `+${p.forecast.p80_delay_days}d` : `${p.forecast.p80_delay_days}d`})
                        </span>
                      </div>
                    ) : (
                      dmy(p.end_date)
                    )}
                  </td>
                  <td className="n text-[11.5px] num">
                    {p.forecast ? (
                      <div>
                        <span className="font-semibold text-slate-900">{crore(p.forecast.p80_eac)}</span>
                        <span
                          className={`ml-1 text-[10.5px] font-bold ${
                            p.forecast.p80_overrun_amt > 0 ? "text-rose-600" : "text-emerald-700"
                          }`}
                        >
                          ({p.forecast.p80_overrun_pct >= 0 ? `+${p.forecast.p80_overrun_pct}%` : `${p.forecast.p80_overrun_pct}%`})
                        </span>
                      </div>
                    ) : (
                      crore(p.budget_total)
                    )}
                  </td>
                  <td>
                    <Badge t={TIMELINE_BADGE_TONE[p.timeline_status] || "blue"}>
                      {p.timeline_status || p.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { cid, company, user, can } = useApp();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [showThemeStudio, setShowThemeStudio] = useState(false);

  useEffect(() => {
    api
      .get(`/c/${cid}/dashboard`)
      .then((r) => setD(r.data))
      .catch(() => {});
  }, [cid]);

  if (!d) {
    return (
      <div className="p-8 text-center text-slate-500 text-[13px]">
        Loading EPC Project KPI Dashboard…
      </div>
    );
  }

  const pk = d.portfolio_kpis || {};
  const tc = pk.timeline_counts || {};

  return (
    <div className="fade-up space-y-5 max-w-[1600px] mx-auto">
      <PageHeader
        title={`${company.name} — Project KPI Dashboard`}
        subtitle={`Ongoing EPC budget utilization, schedule adherence & portfolio health · ${user.role_names?.join(", ")}`}
      >
        <Btn
          variant="outline"
          onClick={() => setShowThemeStudio((v) => !v)}
          data-testid="toggle-theme-studio-btn"
        >
          <Palette className="w-3.5 h-3.5" />
          Soothing Themes
        </Btn>
        <Btn variant="outline" onClick={() => nav("/projects")} data-testid="goto-projects-btn">
          <Layers className="w-3.5 h-3.5" />
          Projects Register
        </Btn>
        {can("ADMIN", "edit") && (
          <Btn
            variant="outline"
            onClick={() => nav(`/companies/${cid}/edit`)}
            data-testid="company-settings-btn"
          >
            <Settings className="w-3.5 h-3.5" />
            Company settings
          </Btn>
        )}
      </PageHeader>

      {/* Quick Soothing Theme Bar for any company */}
      <div className="erp-card p-3.5 space-y-3" data-testid="dashboard-theme-bar">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SoothingThemePicker targetCid={cid} currentTheme={company.theme} compact />
          <button
            type="button"
            onClick={() => setShowThemeStudio((v) => !v)}
            className="text-[11.5px] font-medium text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {showThemeStudio ? "Hide palette details" : "Inspect all 8 soothing palettes"}
          </button>
        </div>
        {showThemeStudio && (
          <div className="pt-2 border-t border-slate-200/70">
            <SoothingThemePicker targetCid={cid} currentTheme={company.theme} />
          </div>
        )}
      </div>

      {/* Primary Executive KPI Strip — 4 Calm, High-Signal Portfolio Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi
          label="Active EPC Order Book"
          value={crore(d.order_book)}
          sub={`${d.projects_active} ongoing EPC projects · Billed ${crore(d.billed)}`}
          testid="kpi-order-book"
          icon={TrendingUp}
        />
        <Kpi
          label="Portfolio Budget Utilization"
          value={`${numf(pk.portfolio_budget_utilization_pct ?? 0, 1)}%`}
          sub={`${crore(pk.portfolio_actual_total)} spent of ${crore(pk.portfolio_budget_total)} budget · Avg CPI ${numf(pk.avg_cpi ?? 1, 2)}`}
          testid="kpi-portfolio-budget"
          tone={(pk.portfolio_budget_utilization_pct || 0) > 95 ? "amber" : "green"}
          icon={Wallet}
        />
        <Kpi
          label="Timeline & Schedule Status"
          value={`${numf(pk.avg_physical_pct ?? 0, 1)}% Avg Progress`}
          sub={`${tc.on_track ?? 0} On Track/Ahead · ${tc.watch ?? 0} Watch · ${tc.delayed ?? 0} Delayed · Avg SPI ${numf(pk.avg_spi ?? 1, 2)}`}
          testid="kpi-portfolio-timeline"
          tone={(tc.delayed || 0) > 0 ? "amber" : "green"}
          icon={Clock}
        />
        <Kpi
          label="Approvals, WIP & Alerts"
          value={`${d.pending_approvals} Pending`}
          sub={`Unbilled WIP ${crore(pk.portfolio_unbilled_value)} · Receivables ${crore(d.receivables)} · ${d.alerts} Alerts`}
          testid="kpi-approvals"
          tone={d.alerts > 0 ? "amber" : ""}
          icon={CheckCircle2}
        />
      </div>

      {/* Unified Command Center Morning Briefing & Exception Digest + Vendor/Client Magic Links */}
      <CommandCenterMorningDigest cid={cid} onReload={() => api.get(`/c/${cid}/dashboard`).then((r) => setD(r.data))} />

      {/* Portfolio Predictive Completion & Overrun Confidence Strip */}
      {pk.portfolio_p80_eac !== undefined && (
        <div
          className="rounded-xl border border-indigo-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3"
          data-testid="portfolio-predictive-forecast-strip"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded bg-indigo-950 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                PORTFOLIO MONTE CARLO FORECAST · P50 / P80 / P95 CONFIDENCE INTERVALS
              </span>
              <span className="text-xs font-bold text-slate-900">
                Projected Portfolio Cost at Completion:{" "}
                <span className="font-mono text-indigo-800">
                  {crore(pk.portfolio_p50_eac)} (P50) → {crore(pk.portfolio_p80_eac)} (P80 80% CI) →{" "}
                  {crore(pk.portfolio_p95_eac)} (P95 95% CI)
                </span>
              </span>
            </div>
            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-4">
              <span>
                Allocated 5-Head Budget: <b className="text-slate-900">{crore(pk.portfolio_budget_total)}</b>
              </span>
              <span>
                P80 Portfolio Overrun Exposure:{" "}
                <b className={(pk.portfolio_p80_overrun_amt || 0) > 0 ? "text-rose-600" : "text-emerald-700"}>
                  {(pk.portfolio_p80_overrun_amt || 0) > 0
                    ? `+${crore(pk.portfolio_p80_overrun_amt)}`
                    : "Within Portfolio Budget"}
                </b>
              </span>
              <span>
                Avg On-Time Completion Probability:{" "}
                <b className="text-emerald-700">{pk.avg_on_time_probability_pct}%</b>
              </span>
              <span>
                Avg Overrun Risk Probability:{" "}
                <b className="text-amber-700">{pk.avg_overrun_probability_pct}%</b>
              </span>
            </div>
          </div>
          {d.projects?.[0] && (
            <Btn onClick={() => nav(`/projects/${d.projects[0].id}`)} data-testid="portfolio-open-first-forecast">
              <TrendingUp className="w-3.5 h-3.5" /> Open Project Predictive Forecast Studio →
            </Btn>
          )}
        </div>
      )}

      {/* Ongoing EPC Projects — Budget Utilization & Timeline Status View */}
      <OngoingProjectsKpiSection
        projects={d.projects || []}
        portfolioKpis={pk}
        defaultViewMode="cards"
        showCharts={true}
      />
    </div>
  );
}

function CommandCenterMorningDigest({ cid, onReload }) {
  const nav = useNavigate();
  const [cc, setCc] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const loadCc = async () => {
    if (!cid) return;
    try {
      const r = await api.get(`/c/${cid}/command-center`);
      setCc(r.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCc();
  }, [cid]);

  if (!cc) return null;

  const resolveException = async (exc) => {
    setBusyKey(exc.id);
    try {
      const r = (
        await api.post(`/c/${cid}/command-center/resolve`, {
          action_key: exc.action_key,
          project_id: exc.project_id,
        })
      ).data;
      const { toast } = await import("sonner");
      toast.success(r.message || "Exception resolved");
      await loadCc();
      onReload?.();
    } catch {
      // ignore
    }
    setBusyKey(null);
  };

  return (
    <div
      className="rounded-xl border border-indigo-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-xs space-y-3"
      data-testid="command-center-morning-digest"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
              EXECUTIVE COMMAND CENTER · MORNING EXCEPTION DIGEST
            </span>
            <h3 className="text-sm font-bold text-white">
              Zero-Click Cross-Module Bottlenecks & Self-Service Partner Portals
            </h3>
          </div>
          <p className="text-xs text-slate-300 mt-0.5">
            Actionable daily exceptions across BG/EMD expiry, Subcontractor 95% BOQ Ceiling, Critical Path (0d Float) & FIDIC 28-Day Notices
          </p>
        </div>

        {/* Client & Vendor Self-Service Magic Links */}
        {cc.magic_links && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => nav(cc.magic_links.vendor_expediting_url)}
              className="rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 px-2.5 py-1.5 text-[11px] font-bold text-sky-200"
              data-testid="open-vendor-expediting-magic-link"
            >
              Vendor Expediting Portal Link (GTP/FAT/ASN) →
            </button>
            <button
              type="button"
              onClick={() => nav(cc.magic_links.client_jms_url)}
              className="rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200"
              data-testid="open-client-jms-magic-link"
            >
              Client Resident Engineer Co-Sign Link (JMS/ITP) →
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        {(cc.exceptions || []).map((exc) => (
          <div
            key={exc.id}
            className="rounded-lg border border-slate-700/90 bg-slate-950/80 p-3 flex flex-col justify-between gap-2.5"
            data-testid={`cc-exception-${exc.id}`}
          >
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-sky-300">{exc.module}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                    exc.severity === "CRITICAL"
                      ? "bg-rose-500/25 text-rose-300 border border-rose-400/30"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {exc.severity}
                </span>
              </div>
              <div className="font-bold text-white mt-1 leading-snug">{exc.title}</div>
              <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">{exc.detail}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busyKey === exc.id}
                onClick={() => resolveException(exc)}
                className="flex-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] py-1.5 px-2 transition"
                data-testid={`cc-resolve-${exc.id}`}
              >
                {busyKey === exc.id ? "Executing…" : exc.cta_label}
              </button>
              {exc.project_id && (
                <button
                  type="button"
                  onClick={() => nav(`/projects/${exc.project_id}`)}
                  className="rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2 py-1.5 text-[11px] text-slate-300"
                  title="Open Project"
                >
                  Open
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

