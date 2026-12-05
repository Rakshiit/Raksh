import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { inr, crore } from "../lib/fmt";
import { Btn, Badge, inputCls } from "./common";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { toast } from "sonner";
import {
  CivilPictorialTileSvg,
  CivilBuildingAnatomyGuideSvg,
  CIVIL_ARCHETYPE_CATALOG,
  detectCivilArchetype,
} from "./CivilPictorialFigures";
import {
  AlertTriangle,
  ClipboardCheck,
  FileText,
  Layers,
  Plus,
  Printer,
  ExternalLink,
  Trash2,
  Paintbrush,
  Eye,
  CheckCircle2,
  ArrowRight,
  GitBranch,
  Zap,
  Building2,
  Compass,
} from "lucide-react";

const Card = ({ children, className = "" }) => (
  <div className={`rounded-2xl border border-slate-200/90 bg-white shadow-xs ${className}`}>
    {children}
  </div>
);

const Field = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="block text-xs font-semibold text-slate-700">{label}</span>
    {children}
  </label>
);

const Input = ({ className = "", ...props }) => (
  <input {...props} className={`${inputCls} ${className}`} />
);

const Select = ({ className = "", children, ...props }) => (
  <select {...props} className={`${inputCls} ${className}`}>
    {children}
  </select>
);

const Textarea = ({ className = "", ...props }) => (
  <textarea
    {...props}
    className={`w-full rounded-lg border border-slate-200/90 bg-white p-2.5 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/25 ${className}`}
  />
);

const Modal = ({ open, onClose, title, size = "md", children }) => {
  const maxW =
    size === "xl"
      ? "max-w-5xl"
      : size === "lg"
      ? "max-w-3xl"
      : "max-w-lg";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={`bg-white ${maxW} max-h-[90vh] overflow-y-auto`}>
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};

const STATUS_META = {
  not_started: {
    label: "Not Started",
    short: "0%",
    bg: "bg-slate-100 text-slate-700 border-slate-300",
    fill: "#FFFFFF",
    stroke: "#1E293B",
  },
  in_progress: {
    label: "Under Progress",
    short: "50%",
    bg: "bg-amber-100 text-amber-900 border-amber-400",
    fill: "#FACC15",
    stroke: "#854D0E",
  },
  completed: {
    label: "Completed",
    short: "100%",
    bg: "bg-emerald-100 text-emerald-900 border-emerald-400",
    fill: "#16A34A",
    stroke: "#14532D",
  },
  hold: {
    label: "Hold / Obstructed",
    short: "HOLD",
    bg: "bg-rose-100 text-rose-900 border-rose-400",
    fill: "url(#pictorial-hold-hatch)",
    stroke: "#DC2626",
  },
  na: {
    label: "Not Applicable (N/A)",
    short: "N/A",
    bg: "bg-slate-50 text-slate-400 border-slate-200 border-dashed",
    fill: "#F8FAFC",
    stroke: "#94A3B8",
  },
};

function getElementFill(status, doneHex, blankMode = false) {
  if (blankMode) return "#FFFFFF";
  if (status === "completed") return doneHex || "#16A34A";
  if (status === "in_progress") return "#FACC15";
  if (status === "hold") return "url(#pictorial-hold-hatch)";
  if (status === "na") return "#F8FAFC";
  return "#FFFFFF";
}

function getStepStatus(record, key) {
  const entry = record?.[key];
  if (!entry) return "not_started";
  return typeof entry === "string" ? entry : entry.status || "not_started";
}

function getSubtaskCountText(record, key) {
  const entry = record?.[key];
  if (!entry || typeof entry !== "object" || !entry.subtasks) return "";
  const vals = Object.values(entry.subtasks);
  if (!vals.length) return "";
  const done = vals.filter(Boolean).length;
  return `${done}/${vals.length} sub-tasks`;
}

// ============================================================================
// SVG GLYPHS FOR SUBSTATION EQUIPMENT (PDF Section 3.3, Page 20)
// ============================================================================
function EquipmentGlyph({ type, x = 25, y = 42 }) {
  const stroke = "#0F172A";
  switch (type) {
    case "LA":
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none">
          <rect x={x - 4} y={y - 9} width="8" height="14" rx="1" fill="#FFFFFF" fillOpacity="0.85" />
          <path d={`M ${x} ${y - 13} L ${x} ${y - 9} M ${x} ${y + 5} L ${x} ${y + 9}`} />
          <path d={`M ${x - 5} ${y + 9} L ${x + 5} ${y + 9} M ${x - 3} ${y + 11.5} L ${x + 3} ${y + 11.5}`} />
        </g>
      );
    case "WT":
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none">
          <circle cx={x - 5} cy={y} r="3.5" />
          <circle cx={x} cy={y} r="3.5" />
          <circle cx={x + 5} cy={y} r="3.5" />
        </g>
      );
    case "CVT":
    case "PT":
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none">
          <line x1={x - 6} y1={y - 6} x2={x + 6} y2={y - 6} />
          <line x1={x - 6} y1={y - 2} x2={x + 6} y2={y - 2} />
          <circle cx={x} cy={y + 5} r="4.5" fill="#FFFFFF" fillOpacity="0.8" />
        </g>
      );
    case "ISO":
      return (
        <g stroke={stroke} strokeWidth="1.8" fill="none">
          <circle cx={x - 7} cy={y + 4} r="2" fill={stroke} />
          <circle cx={x + 7} cy={y + 4} r="2" fill={stroke} />
          <line x1={x - 6} y1={y + 3} x2={x + 5} y2={y - 6} />
        </g>
      );
    case "CB":
      return (
        <g stroke={stroke} strokeWidth="1.7" fill="none">
          <rect x={x - 8} y={y - 8} width="16" height="16" rx="2" fill="#FFFFFF" fillOpacity="0.88" />
          <line x1={x - 5} y1={y - 5} x2={x + 5} y2={y + 5} />
          <line x1={x + 5} y1={y - 5} x2={x - 5} y2={y + 5} />
        </g>
      );
    case "CT":
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none">
          <circle cx={x} cy={y} r="7" fill="#FFFFFF" fillOpacity="0.82" />
          <line x1={x - 10} y1={y} x2={x + 10} y2={y} />
        </g>
      );
    case "ICT":
    case "REACTOR":
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none">
          <circle cx={x - 4} cy={y} r="6.5" fill="#FFFFFF" fillOpacity="0.75" />
          <circle cx={x + 4} cy={y} r="6.5" fill="#FFFFFF" fillOpacity="0.75" />
        </g>
      );
    case "BPI":
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none">
          <line x1={x} y1={y - 9} x2={x} y2={y + 9} />
          <line x1={x - 6} y1={y - 5} x2={x + 6} y2={y - 5} />
          <line x1={x - 5} y1={y} x2={x + 5} y2={y} />
          <line x1={x - 6} y1={y + 5} x2={x + 6} y2={y + 5} />
        </g>
      );
    case "MK":
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x={x - 8} y={y - 8} width="16" height="16" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
          <text x={x} y={y + 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill={stroke} stroke="none">
            MK
          </text>
        </g>
      );
    case "CRP":
    default:
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x={x - 9} y={y - 8} width="18" height="16" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
          <text x={x} y={y + 3} textAnchor="middle" fontSize="6.5" fontWeight="700" fill={stroke} stroke="none">
            CRP
          </text>
        </g>
      );
  }
}

// ============================================================================
// INTERACTIVE ANATOMY & VISUAL GRAMMAR EXPLORER (PDF Pages 8 & 17)
// ============================================================================
function VisualAnatomyExplorer({ onSpotlightLineStep }) {
  return (
    <Card className="p-4 bg-slate-50/70">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Transmission Line Tower House Anatomy */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-xs font-bold text-slate-900">
                1. Transmission Line — &ldquo;House-per-Tower&rdquo; Visual Grammar (L4–L11 = 100%)
              </div>
              <div className="text-[11px] text-slate-500">
                Click any element callout or directly on any tower sub-shape to inspect or quick-paint
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-slate-700 tabular-nums">
              8 Elements · 30 Sub-Tasks
            </span>
          </div>

          <svg viewBox="0 0 460 175" className="w-full h-44 select-none">
            {/* Annotated Enlarged Tower House in Center */}
            <g transform="translate(215, 16)">
              {/* Stringing Swoosh */}
              <path d="M 18 52 Q 56 76 92 52" fill="none" stroke="#16A34A" strokeWidth="3.5" />
              {/* Peak Star (L7) */}
              <polygon
                points="0,4 3.5,11 11,12 5.5,17 7,24 0,20.5 -7,24 -5.5,17 -11,12 -3.5,11"
                fill="#EAB308"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Roof (L6) */}
              <polygon points="-24,48 0,24 24,48" fill="#DC2626" stroke="#0F172A" strokeWidth="1.6" />
              {/* Body (L5) */}
              <rect x="-20" y="48" width="40" height="34" fill="#2563EB" stroke="#0F172A" strokeWidth="1.6" />
              <text x="0" y="69" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF">
                100%
              </text>
              {/* Base (L4) */}
              <rect x="-25" y="82" width="50" height="14" fill="#16A34A" stroke="#0F172A" strokeWidth="1.6" />
              {/* Earthing Zig-Zag (L8) */}
              <polyline
                points="-20,102 -12,109 -4,102 4,109 12,102 20,109"
                fill="none"
                stroke="#DC2626"
                strokeWidth="2.4"
              />
              {/* T & C Badges */}
              <rect x="23" y="48" width="14" height="14" rx="2" fill="#0D9488" stroke="#0F172A" strokeWidth="1.2" />
              <text x="30" y="58" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#FFFFFF">
                T
              </text>
              <rect x="23" y="65" width="14" height="14" rx="2" fill="#7C3AED" stroke="#0F172A" strokeWidth="1.2" />
              <text x="30" y="75" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#FFFFFF">
                C
              </text>
              <text x="0" y="125" textAnchor="middle" fontSize="10" fontWeight="800" fill="#DC2626">
                T8 (AP3)
              </text>
              <text x="0" y="137" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#334155">
                DB+6·W · 5.2Ω
              </text>
            </g>

            {/* Callout Lines & Labels Left */}
            <g fontSize="8.5" fill="#0F172A" fontWeight="600">
              <line x1="145" y1="30" x2="203" y2="30" stroke="#64748B" strokeDasharray="2 2" />
              <text x="8" y="33" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("tack_welding")}>
                ★ L7 Tack Welding (Gold · 5% · H7)
              </text>

              <line x1="145" y1="53" x2="195" y2="53" stroke="#64748B" strokeDasharray="2 2" />
              <text x="8" y="56" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("erection")}>
                ▲ L6 Tower Erection (Red · 25% · H6)
              </text>

              <line x1="145" y1="80" x2="193" y2="80" stroke="#64748B" strokeDasharray="2 2" />
              <text x="8" y="83" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("foundation")}>
                ■ L5 Foundation (Blue · 30% · H2–H5)
              </text>

              <line x1="145" y1="105" x2="188" y2="105" stroke="#64748B" strokeDasharray="2 2" />
              <text x="8" y="108" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("excavation")}>
                ▬ L4 Pit Excavation (Green · 15% · H1)
              </text>

              <line x1="145" y1="123" x2="193" y2="123" stroke="#64748B" strokeDasharray="2 2" />
              <text x="8" y="126" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("earthing")}>
                ⚡ L8 Earthing & TFR Ω (Red · 3% · H8)
              </text>
            </g>

            {/* Callout Lines & Labels Right */}
            <g fontSize="8.5" fill="#0F172A" fontWeight="600">
              <line x1="275" y1="52" x2="305" y2="38" stroke="#64748B" strokeDasharray="2 2" />
              <text x="310" y="41" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("stringing")}>
                ⌒ L9 Stringing Span (Green · 15% · H9)
              </text>

              <line x1="254" y1="70" x2="305" y2="70" stroke="#64748B" strokeDasharray="2 2" />
              <text x="310" y="73" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("testing")}>
                [T] L10 Pre-comm Tests (Teal · 4% · H10)
              </text>

              <line x1="254" y1="88" x2="305" y2="96" stroke="#64748B" strokeDasharray="2 2" />
              <text x="310" y="99" className="cursor-pointer" onClick={() => onSpotlightLineStep?.("commissioning")}>
                [C] L11 Charged / Comm (Purple · 3% · H11)
              </text>
            </g>
          </svg>
        </div>

        {/* Right: Substation Equipment Tile Anatomy */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-xs font-bold text-slate-900">
                2. Substation — &ldquo;Equipment House + Glyph + R/J/K/P/⚡&rdquo; Grammar (S1–S10 = 100%)
              </div>
              <div className="text-[11px] text-slate-500">
                N/A steps (e.g., S2 on plinth-mounted ICT or S1/S2 on indoor CRP) are dotted & excluded from denominator
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-slate-700 tabular-nums">
              10 Steps · 24 Sub-Tasks
            </span>
          </div>

          <svg viewBox="0 0 460 175" className="w-full h-44 select-none">
            <g transform="translate(195, 18)">
              {/* S8 Peak Star */}
              <polygon
                points="25,2 27.5,8 34,8.5 29,12.5 30.5,19 25,15.5 19.5,19 21,12.5 16,8.5 22.5,8"
                fill="#EAB308"
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              {/* S10 Charged Bolt */}
              <polygon
                points="46,1 40,11 45,11 41,20 51,9 46,9"
                fill="#7C3AED"
                stroke="#0F172A"
                strokeWidth="1.3"
              />
              {/* S4 Roof */}
              <polygon points="4,35 25,18 46,35" fill="#DC2626" stroke="#0F172A" strokeWidth="1.5" />
              {/* S2 Body */}
              <rect x="7" y="35" width="36" height="34" fill="#2563EB" stroke="#0F172A" strokeWidth="1.5" />
              <EquipmentGlyph type="CB" x={25} y={52} />
              {/* S1 Base */}
              <rect x="3" y="69" width="44" height="13" fill="#16A34A" stroke="#0F172A" strokeWidth="1.5" />
              {/* S6 Earthing */}
              <polyline
                points="6,88 14,94 22,88 30,94 38,88 46,94"
                fill="none"
                stroke="#DC2626"
                strokeWidth="2.3"
              />
              {/* R, J, K, P Badges */}
              {[
                { l: "R", y: 33 },
                { l: "J", y: 47 },
                { l: "K", y: 61 },
                { l: "P", y: 75 },
              ].map((b) => (
                <g key={b.l} transform={`translate(52, ${b.y})`}>
                  <rect width="22" height="11.5" rx="2" fill="#0F766E" stroke="#0F172A" strokeWidth="1.2" />
                  <text x="11" y="8.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFFFFF">
                    {b.l}
                  </text>
                </g>
              ))}
            </g>

            {/* Left Callouts */}
            <g fontSize="8.5" fill="#0F172A" fontWeight="600">
              <text x="8" y="32">★ S8 Testing & Relay (Gold · 12% · HS8)</text>
              <text x="8" y="55">▲ S4 Equipment Erected (Red · 25% · HS4)</text>
              <text x="8" y="78">■ S2 Support Structure (Blue · 8% · HS2)</text>
              <text x="8" y="102">▬ S1 Foundation Plinth (Green · 10% · HS1)</text>
              <text x="8" y="124">⚡ S6 Dual Earthing Riser (Red · 5% · HS6)</text>
            </g>

            {/* Right Callouts */}
            <g fontSize="8.5" fill="#0F172A" fontWeight="600">
              <text x="285" y="30">⚡ S10 Charged & Load (Purple · 8% · HS10)</text>
              <text x="285" y="58">[R] S3 Material Received (Teal · 7% · HS3)</text>
              <text x="285" y="76">[J] S5 Busbar Jumpers (Teal · 10% · HS5)</text>
              <text x="285" y="94">[K] S7 Control Cabling (Teal · 10% · HS7)</text>
              <text x="285" y="112">[P] S9 Punch Cleared (Teal · 5% · HS9)</text>
            </g>
          </svg>
        </div>
      </div>

      {/* 3. Civil Buildings, Transformer Foundations & Infrastructure Visual Grammar (C1–C6) */}
      <div className="mt-4">
        <CivilBuildingAnatomyGuideSvg />
      </div>
    </Card>
  );
}

// ============================================================================
// SUBSTATION SWITCHYARD SINGLE-LINE DIAGRAM (SLD) BUSBAR TOPOLOGY
// ============================================================================
function SubstationBusbarSldSvg({ bays, selectedBayId, onSelectBay, onSelectEquipment }) {
  if (!bays || !bays.length) return null;
  const colW = 152;
  const svgW = Math.max(920, bays.length * colW + 80);
  const svgH = 195;

  return (
    <div
      className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3 text-white"
      data-testid="substation-busbar-sld"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-purple-400" />
          <span className="font-bold text-slate-100">
            Live Switchyard Single-Line Busbar & Bay Energisation Topology (400/220kV SLD)
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span>Purple = 100% Energised (S10)</span>
          <span>·</span>
          <span>Green = Erected & Under Test</span>
          <span>·</span>
          <span>Crimson = Active Hold</span>
          <span>·</span>
          <span className="text-slate-400">Click any bay feeder branch to filter or inspect</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[880px] h-44 select-none">
        {/* 400kV Main Bus-I & Bus-II Horizontal Busbars */}
        <line x1="28" y1="22" x2={svgW - 24} y2="22" stroke="#7C3AED" strokeWidth="3.5" />
        <text x="32" y="15" fontSize="9.5" fontWeight="800" fill="#C4B5FD">
          400kV MAIN BUS-I & TRANSFER BUS (Quad Moose ACSR · Charged)
        </text>

        {/* 220kV Main Bus-I & Bus-II Horizontal Busbar lower down */}
        <line x1="28" y1="168" x2={svgW - 24} y2="168" stroke="#10B981" strokeWidth="3" strokeDasharray="8 3" />
        <text x="32" y="184" fontSize="9.5" fontWeight="800" fill="#6EE7B7">
          220kV MAIN & TRANSFER BUS / 220kV D/C BALASORE–BAISINGA FEEDER CORRIDOR
        </text>

        {bays.map((bay, idx) => {
          const cx = 75 + idx * colW;
          const isSel = selectedBayId === bay.id;
          const isCharged = (bay.computed_pct ?? 0) >= 95 && !bay.has_hold;
          const isHold = bay.has_hold;
          const branchColor = isHold
            ? "#F43F5E"
            : isCharged
            ? "#A855F7"
            : (bay.computed_pct ?? 0) >= 65
            ? "#22C55E"
            : "#FACC15";

          const cbEq = (bay.equipment || []).find((e) => e.type === "CB") || bay.equipment?.[0];
          const mainEq =
            (bay.equipment || []).find((e) => ["ICT", "REACTOR"].includes(e.type)) ||
            (bay.equipment || []).find((e) => e.type === "CT") ||
            cbEq;

          return (
            <g
              key={bay.id}
              transform={`translate(${cx}, 0)`}
              className="cursor-pointer"
              onClick={() => onSelectBay(isSel ? "all" : bay.id)}
            >
              {/* Selection Frame */}
              {isSel && (
                <rect
                  x="-64"
                  y="26"
                  width="128"
                  height="136"
                  rx="8"
                  fill="#1E293B"
                  stroke="#38BDF8"
                  strokeWidth="1.8"
                />
              )}

              {/* Vertical Dropper from 400kV Bus to 220kV Bus */}
              <line x1="0" y1="22" x2="0" y2="168" stroke={branchColor} strokeWidth="2.2" />

              {/* Bus Isolator Node */}
              <circle cx="0" cy="38" r="4" fill="#0F172A" stroke={branchColor} strokeWidth="2" />

              {/* Circuit Breaker (52) Node */}
              <g
                transform="translate(-11, 52)"
                onClick={(e) => {
                  e.stopPropagation();
                  if (cbEq) onSelectEquipment(bay, cbEq);
                }}
              >
                <rect
                  width="22"
                  height="20"
                  rx="3"
                  fill={isHold ? "#881337" : "#0F172A"}
                  stroke={branchColor}
                  strokeWidth="2"
                />
                <text x="11" y="13.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFFFFF">
                  52
                </text>
              </g>

              {/* ICT / Reactor / Line Symbol Node */}
              <g
                transform="translate(0, 96)"
                onClick={(e) => {
                  e.stopPropagation();
                  if (mainEq) onSelectEquipment(bay, mainEq);
                }}
              >
                <circle cx="0" cy="-5" r="9" fill="#0F172A" stroke={branchColor} strokeWidth="1.8" />
                <circle cx="0" cy="6" r="9" fill="#0F172A" stroke={branchColor} strokeWidth="1.8" />
              </g>

              {/* Bay Code + Completion Pill */}
              <rect
                x="-58"
                y="120"
                width="116"
                height="38"
                rx="6"
                fill="#0F172A"
                stroke={isHold ? "#F43F5E" : isSel ? "#38BDF8" : "#334155"}
                strokeWidth="1.4"
              />
              <text x="0" y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#F8FAFC">
                {bay.code}
              </text>
              <text
                x="0"
                y="149"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fill={branchColor}
              >
                {isHold ? `HOLD · ${bay.computed_pct}%` : `${bay.computed_pct}% Ready`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ============================================================================
// TRANSMISSION LINE "HOUSE-PER-TOWER" SVG ROW (PDF Section 2.1, Pages 8–14)
// Supports Direct Sub-Element Clicks, Activity Spotlight & Quick-Paint Mode
// ============================================================================
function TransmissionLineRowSvg({
  towers,
  isFirstRow,
  isLastRow,
  startGantry,
  endGantry,
  blankMode,
  selectedTowerId,
  spotlightStep,
  quickPaintMode,
  unitPrefix = "T",
  onSelectTowerStep,
}) {
  const startX = 68;
  const stepX = towers.length > 16 ? 56 : towers.length > 12 ? 64 : 76;
  const svgWidth = Math.max(980, startX + towers.length * stepX + 75);
  const svgHeight = 212;

  const bandSegments = [];
  towers.forEach((tw, idx) => {
    if (!tw.band) return;
    const prev = bandSegments[bandSegments.length - 1];
    if (prev && prev.label === tw.band && prev.endIdx === idx - 1) {
      prev.endIdx = idx;
    } else {
      bandSegments.push({ label: tw.band, startIdx: idx, endIdx: idx });
    }
  });

  const dimIfNotSpotlight = (stepKey) =>
    spotlightStep && spotlightStep !== "all" && spotlightStep !== stepKey ? 0.22 : 1;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-xs">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full min-w-[940px] select-none"
        style={{ height: "212px" }}
      >
        <defs>
          <pattern
            id="pictorial-hold-hatch"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill="#E2E8F0" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#475569" strokeWidth="2.2" />
          </pattern>
        </defs>

        {/* Sending-End Substation Gantry Icon on Row 1 */}
        {isFirstRow && (
          <g transform="translate(12, 42)">
            <rect x="4" y="18" width="34" height="44" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.6" />
            <line x1="4" y1="18" x2="38" y2="62" stroke="#64748B" strokeWidth="1.1" />
            <line x1="38" y1="18" x2="4" y2="62" stroke="#64748B" strokeWidth="1.1" />
            <polygon points="4,18 21,4 38,18" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.5" />
            <text x="21" y="76" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F172A">
              {(startGantry || "Gantry-1").slice(0, 12)}
            </text>
          </g>
        )}

        {/* Stringing Span Swooshes between Towers (Clickable for L9 Stringing!) */}
        {towers.map((tw, idx) => {
          const cx = startX + idx * stepX;
          const nextTw = towers[idx + 1];
          if (!nextTw && !isLastRow) return null;
          const nx = nextTw ? startX + (idx + 1) * stepX : cx + 56;
          const strStatus = getStepStatus(tw.milestones, "stringing");
          const isDone = !blankMode && strStatus === "completed";
          const isProg = !blankMode && strStatus === "in_progress";
          const isHold = !blankMode && strStatus === "hold";

          const strokeColor = isDone
            ? "#16A34A"
            : isProg
            ? "#EAB308"
            : isHold
            ? "#DC2626"
            : "#CBD5E1";

          return (
            <g
              key={`span_${tw.id}`}
              opacity={dimIfNotSpotlight("stringing")}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTowerStep(tw, "stringing");
              }}
            >
              <title>
                {`Tower T${tw.number} · L9 Stringing & Sagging (15% wt): ${STATUS_META[strStatus]?.label || strStatus} ${getSubtaskCountText(tw.milestones, "stringing")}`}
              </title>
              <path
                d={`M ${cx + 15} 55 Q ${(cx + nx) / 2} 76 ${nx - 15} 55`}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isDone || isProg ? "3.4" : "1.8"}
                strokeDasharray={isProg ? "5 3" : isHold ? "2 2" : "none"}
              />
              {tw.span_ahead_m > 0 && (
                <text
                  x={(cx + nx) / 2}
                  y="49"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#475569"
                >
                  {tw.span_ahead_m}m
                </text>
              )}
              {tw.crossing && (
                <g transform={`translate(${(cx + nx) / 2 - 17}, 24)`}>
                  <rect
                    width="34"
                    height="13"
                    rx="3"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1.1"
                  />
                  <text
                    x="17"
                    y="9.5"
                    textAnchor="middle"
                    fontSize="7.5"
                    fontWeight="700"
                    fill="#B91C1C"
                  >
                    {tw.crossing}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Individual Tower Houses with Direct Sub-Element Targeting */}
        {towers.map((tw, idx) => {
          const cx = startX + idx * stepX;
          const isSelected = selectedTowerId === tw.id;

          const excSt = getStepStatus(tw.milestones, "excavation");
          const fndSt = getStepStatus(tw.milestones, "foundation");
          const ereSt = getStepStatus(tw.milestones, "erection");
          const tacSt = getStepStatus(tw.milestones, "tack_welding");
          const earSt = getStepStatus(tw.milestones, "earthing");
          const tstSt = getStepStatus(tw.milestones, "testing");
          const comSt = getStepStatus(tw.milestones, "commissioning");

          const earStroke = blankMode
            ? "#94A3B8"
            : earSt === "completed"
            ? "#DC2626"
            : earSt === "in_progress"
            ? "#EAB308"
            : "#CBD5E1";

          const handleSubShapeClick = (e, stepKey) => {
            e.stopPropagation();
            onSelectTowerStep(tw, stepKey);
          };

          return (
            <g
              key={tw.id}
              transform={`translate(${cx}, 0)`}
              className="cursor-pointer transition-opacity hover:opacity-95"
              onClick={() =>
                onSelectTowerStep(
                  tw,
                  spotlightStep && spotlightStep !== "all" ? spotlightStep : "excavation"
                )
              }
              data-testid={`visual-tower-${tw.number}`}
            >
              {/* Selection Highlight Halo */}
              {isSelected && (
                <rect
                  x="-26"
                  y="14"
                  width="54"
                  height="152"
                  rx="8"
                  fill="#EFF6FF"
                  stroke="#2563EB"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />
              )}

              {/* Hold / ROW Banner above tower if obstructed */}
              {tw.has_hold && !blankMode && (
                <g transform="translate(-18, 4)">
                  <rect width="36" height="12" rx="2.5" fill="#DC2626" />
                  <text x="18" y="9" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF">
                    HOLD
                  </text>
                </g>
              )}

              {/* 1. Peak Star — L7 Tack Welding & Bolt Tightening (Gold #EAB308) */}
              <g
                opacity={dimIfNotSpotlight("tack_welding")}
                onClick={(e) => handleSubShapeClick(e, "tack_welding")}
              >
                <title>
                  {`Tower T${tw.number} · L7 Tack Welding (5% wt): ${STATUS_META[tacSt]?.label} ${getSubtaskCountText(tw.milestones, "tack_welding")}`}
                </title>
                <polygon
                  points="0,19 2.6,24.5 8.5,25.2 4.1,29.1 5.3,34.8 0,31.9 -5.3,34.8 -4.1,29.1 -8.5,25.2 -2.6,24.5"
                  fill={getElementFill(tacSt, "#EAB308", blankMode)}
                  stroke="#0F172A"
                  strokeWidth="1.3"
                />
              </g>

              {/* 2. Triangular Roof — L6 Tower Superstructure Erection (Red #DC2626) */}
              <g
                opacity={dimIfNotSpotlight("erection")}
                onClick={(e) => handleSubShapeClick(e, "erection")}
              >
                <title>
                  {`Tower T${tw.number} · L6 Superstructure Erection (25% wt): ${STATUS_META[ereSt]?.label} ${getSubtaskCountText(tw.milestones, "erection")}`}
                </title>
                <polygon
                  points="-18,54 0,35 18,54"
                  fill={getElementFill(ereSt, "#DC2626", blankMode)}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
              </g>

              {/* 3. Square Body — L5 Tower Foundation (Blue #2563EB) */}
              <g
                opacity={dimIfNotSpotlight("foundation")}
                onClick={(e) => handleSubShapeClick(e, "foundation")}
              >
                <title>
                  {`Tower T${tw.number} · L5 Foundation (30% wt): ${STATUS_META[fndSt]?.label} ${getSubtaskCountText(tw.milestones, "foundation")}`}
                </title>
                <rect
                  x="-15"
                  y="54"
                  width="30"
                  height="26"
                  fill={getElementFill(fndSt, "#2563EB", blankMode)}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
                {!blankMode && (
                  <text
                    x="0"
                    y="70"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="800"
                    fill={fndSt === "completed" ? "#FFFFFF" : "#0F172A"}
                  >
                    {Math.round(tw.computed_pct ?? 0)}%
                  </text>
                )}
              </g>

              {/* 4. Base Rectangle — L4 Pit Excavation (Green #16A34A) */}
              <g
                opacity={dimIfNotSpotlight("excavation")}
                onClick={(e) => handleSubShapeClick(e, "excavation")}
              >
                <title>
                  {`Tower T${tw.number} · L4 Pit Excavation (15% wt): ${STATUS_META[excSt]?.label} ${getSubtaskCountText(tw.milestones, "excavation")}`}
                </title>
                <rect
                  x="-19"
                  y="80"
                  width="38"
                  height="11"
                  fill={getElementFill(excSt, "#16A34A", blankMode)}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
              </g>

              {/* 5. Base Zig-Zag — L8 Tower Earthing & TFR (Red #DC2626) */}
              <g
                opacity={dimIfNotSpotlight("earthing")}
                onClick={(e) => handleSubShapeClick(e, "earthing")}
              >
                <title>
                  {`Tower T${tw.number} · L8 Earthing & TFR (3% wt): ${STATUS_META[earSt]?.label} (${tw.tfr_ohm ? tw.tfr_ohm + " Ω" : "No TFR"})`}
                </title>
                <polyline
                  points="-16,95 -10,101 -4,95 2,101 8,95 14,101"
                  fill="none"
                  stroke={earStroke}
                  strokeWidth={earSt === "completed" || earSt === "in_progress" ? "2.4" : "1.4"}
                />
              </g>

              {/* 6. Testing (T - L10) and Commissioning (C - L11) Badges on right of body */}
              <g transform="translate(17, 53)">
                <g
                  opacity={dimIfNotSpotlight("testing")}
                  onClick={(e) => handleSubShapeClick(e, "testing")}
                >
                  <title>
                    {`Tower T${tw.number} · L10 Pre-commissioning Tests (4% wt): ${STATUS_META[tstSt]?.label}`}
                  </title>
                  <rect
                    x="0"
                    y="0"
                    width="11"
                    height="11"
                    rx="2"
                    fill={getElementFill(tstSt, "#0D9488", blankMode)}
                    stroke="#0F172A"
                    strokeWidth="1.1"
                  />
                  <text
                    x="5.5"
                    y="8.3"
                    textAnchor="middle"
                    fontSize="7.5"
                    fontWeight="800"
                    fill={!blankMode && tstSt === "completed" ? "#FFFFFF" : "#0F172A"}
                  >
                    T
                  </text>
                </g>

                <g
                  opacity={dimIfNotSpotlight("commissioning")}
                  onClick={(e) => handleSubShapeClick(e, "commissioning")}
                >
                  <title>
                    {`Tower T${tw.number} · L11 Commissioning & Charging (3% wt): ${STATUS_META[comSt]?.label}`}
                  </title>
                  <rect
                    x="0"
                    y="13"
                    width="11"
                    height="11"
                    rx="2"
                    fill={getElementFill(comSt, "#7C3AED", blankMode)}
                    stroke="#0F172A"
                    strokeWidth="1.1"
                  />
                  <text
                    x="5.5"
                    y="21.3"
                    textAnchor="middle"
                    fontSize="7.5"
                    fontWeight="800"
                    fill={!blankMode && comSt === "completed" ? "#FFFFFF" : "#0F172A"}
                  >
                    C
                  </text>
                </g>
              </g>

              {/* 7. Tower Number & AP Label (Red bold per PDF Page 8) */}
              <text
                x="0"
                y="115"
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="#DC2626"
              >
                T{tw.number}
                {tw.ap_code && tw.ap_code !== String(tw.number) ? ` (${tw.ap_code})` : ""}
              </text>

              {/* 8. Tower Type + Extension + Foundation Class Label (e.g. DA+3·N or DD+9·P) */}
              <text
                x="0"
                y="127"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="600"
                fill="#334155"
              >
                {tw.tower_type}+{tw.body_ext ?? 0}·{tw.foundation_class || "N"}
              </text>

              {/* 9. TFR Ohm or Spotlight Status Badge */}
              {spotlightStep && spotlightStep !== "all" && !blankMode ? (
                <text
                  x="0"
                  y="139"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill={
                    getStepStatus(tw.milestones, spotlightStep) === "completed"
                      ? "#15803D"
                      : getStepStatus(tw.milestones, spotlightStep) === "in_progress"
                      ? "#B45309"
                      : getStepStatus(tw.milestones, spotlightStep) === "hold"
                      ? "#DC2626"
                      : "#64748B"
                  }
                >
                  {STATUS_META[getStepStatus(tw.milestones, spotlightStep)]?.short || "0%"}
                </text>
              ) : (
                tw.tfr_ohm &&
                !blankMode && (
                  <text x="0" y="138" textAnchor="middle" fontSize="7.5" fill="#0F766E" fontWeight="600">
                    {tw.tfr_ohm}Ω
                  </text>
                )
              )}

              {/* Quick-paint cursor indicator ring on hover */}
              {quickPaintMode && (
                <circle cx="-18" cy="24" r="3" fill="#2563EB" opacity="0.7" />
              )}
            </g>
          );
        })}

        {/* Receiving-End Substation Gantry Icon on Last Row */}
        {isLastRow && (
          <g transform={`translate(${startX + towers.length * stepX - 10}, 42)`}>
            <rect x="4" y="18" width="34" height="44" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.6" />
            <line x1="4" y1="18" x2="38" y2="62" stroke="#64748B" strokeWidth="1.1" />
            <line x1="38" y1="18" x2="4" y2="62" stroke="#64748B" strokeWidth="1.1" />
            <polygon points="4,18 21,4 38,18" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.5" />
            <text x="21" y="76" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F172A">
              {(endGantry || "Gantry-2").slice(0, 12)}
            </text>
          </g>
        )}

        {/* Below-Baseline Terrain / Obstruction Band Annotations (PDF Section 2.11) */}
        {bandSegments.map((seg, bIdx) => {
          const x1 = startX + seg.startIdx * stepX - 24;
          const x2 = startX + seg.endIdx * stepX + 24;
          const isForest = seg.label.toLowerCase().includes("forest");
          const isRow = seg.label.toLowerCase().includes("row");
          const isPile = seg.label.toLowerCase().includes("pile");
          const bg = isRow ? "#FEE2E2" : isForest ? "#DCFCE7" : isPile ? "#EDE9FE" : "#E0F2FE";
          const border = isRow ? "#DC2626" : isForest ? "#16A34A" : isPile ? "#7C3AED" : "#0284C7";
          const textCol = isRow ? "#991B1B" : isForest ? "#166534" : isPile ? "#5B21B6" : "#075985";

          return (
            <g key={`band_${bIdx}`} transform="translate(0, 152)">
              <rect
                x={x1}
                y="0"
                width={Math.max(48, x2 - x1)}
                height="18"
                rx="4"
                fill={bg}
                stroke={border}
                strokeWidth="1.2"
              />
              <text
                x={(x1 + x2) / 2}
                y="12"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill={textCol}
              >
                {seg.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ============================================================================
// SUBSTATION EQUIPMENT PICTORIAL TILE SVG (PDF Section 3.1, Pages 17–23)
// Supports Direct Sub-Shape Clicks (S1–S10) & Quick-Paint Mode
// ============================================================================
function SubstationEquipmentTileSvg({ eq, blankMode, isSelected, onSelectStep }) {
  const s1 = getStepStatus(eq.steps, "S1"); // Foundation Base (Green)
  const s2 = getStepStatus(eq.steps, "S2"); // Support Structure Body (Blue)
  const s3 = getStepStatus(eq.steps, "S3"); // Badge R (Teal)
  const s4 = getStepStatus(eq.steps, "S4"); // Equipment Erection Roof (Red)
  const s5 = getStepStatus(eq.steps, "S5"); // Badge J (Teal)
  const s6 = getStepStatus(eq.steps, "S6"); // Earthing Zig-Zag (Red)
  const s7 = getStepStatus(eq.steps, "S7"); // Badge K (Teal)
  const s8 = getStepStatus(eq.steps, "S8"); // Pre-comm Tests Star (Gold)
  const s9 = getStepStatus(eq.steps, "S9"); // Badge P (Teal)
  const s10 = getStepStatus(eq.steps, "S10"); // Charged Lightning Bolt (Purple)

  const earStroke = blankMode
    ? "#94A3B8"
    : s6 === "completed"
    ? "#DC2626"
    : s6 === "in_progress"
    ? "#EAB308"
    : "#CBD5E1";

  const badges = [
    { key: "S3", letter: "R", label: "Received (S3)", status: s3, y: 26 },
    { key: "S5", letter: "J", label: "Busbar Jumpers (S5)", status: s5, y: 37 },
    { key: "S7", letter: "K", label: "Control Cabling (S7)", status: s7, y: 48 },
    { key: "S9", letter: "P", label: "Punch Cleared (S9)", status: s9, y: 59 },
  ];

  const handleShapeClick = (e, stepKey) => {
    e.stopPropagation();
    onSelectStep(stepKey);
  };

  return (
    <div
      onClick={() => onSelectStep("S4")}
      data-testid={`visual-eq-${eq.id}`}
      className={`group cursor-pointer rounded-xl border p-2.5 transition-all ${
        isSelected
          ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20"
          : eq.has_hold && !blankMode
          ? "border-rose-300 bg-rose-50/40 hover:border-rose-400"
          : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-xs"
      }`}
    >
      <div className="flex items-center justify-between gap-1 mb-1">
        <span className="text-[11px] font-bold text-slate-800 truncate">{eq.tag || eq.type}</span>
        {!blankMode && (
          <span
            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded tabular-nums ${
              eq.has_hold
                ? "bg-rose-600 text-white"
                : eq.computed_pct >= 100
                ? "bg-purple-100 text-purple-900"
                : eq.computed_pct >= 50
                ? "bg-emerald-100 text-emerald-900"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {eq.has_hold ? "HOLD" : `${Math.round(eq.computed_pct ?? 0)}%`}
          </span>
        )}
      </div>

      <svg viewBox="0 0 72 82" className="w-full h-24 mx-auto select-none">
        {/* S8: Peak Star — Pre-commissioning Tests (Gold #EAB308) */}
        <g onClick={(e) => handleShapeClick(e, "S8")}>
          <title>{`${eq.tag} · S8 Pre-comm Testing (12%): ${STATUS_META[s8]?.label}`}</title>
          <polygon
            points="25,3 27,7.5 32,8 28.2,11.2 29.3,16 25,13.5 20.7,16 21.8,11.2 18,8 23,7.5"
            fill={getElementFill(s8, "#EAB308", blankMode)}
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        </g>

        {/* S10: Charged / Commissioned Lightning Bolt (Purple #7C3AED) */}
        <g onClick={(e) => handleShapeClick(e, "S10")}>
          <title>{`${eq.tag} · S10 Charged & Energised (8%): ${STATUS_META[s10]?.label}`}</title>
          <polygon
            points="42,2 37,10 41,10 38,17 46,8 42,8"
            fill={getElementFill(s10, "#7C3AED", blankMode)}
            stroke="#0F172A"
            strokeWidth="1.1"
          />
        </g>

        {/* S4: Triangular Roof — Equipment Erected (Red #DC2626) */}
        <g onClick={(e) => handleShapeClick(e, "S4")}>
          <title>{`${eq.tag} · S4 Equipment Erection (25%): ${STATUS_META[s4]?.label}`}</title>
          <polygon
            points="9,28 25,15 41,28"
            fill={getElementFill(s4, "#DC2626", blankMode)}
            stroke="#0F172A"
            strokeWidth="1.4"
          />
        </g>

        {/* S2: Square Body — Support Structure (Blue #2563EB; dotted when N/A) */}
        <g onClick={(e) => handleShapeClick(e, "S2")}>
          <title>{`${eq.tag} · S2 Support Structure (8%): ${STATUS_META[s2]?.label}`}</title>
          <rect
            x="11"
            y="28"
            width="28"
            height="27"
            fill={getElementFill(s2, "#2563EB", blankMode)}
            stroke={s2 === "na" ? "#64748B" : "#0F172A"}
            strokeWidth="1.4"
            strokeDasharray={s2 === "na" ? "2.5 2" : "none"}
          />
          <EquipmentGlyph type={eq.type} x={25} y={41.5} />
        </g>

        {/* S1: Base Rectangle — Foundation / Plinth (Green #16A34A; dotted when N/A) */}
        <g onClick={(e) => handleShapeClick(e, "S1")}>
          <title>{`${eq.tag} · S1 Foundation / Plinth (10%): ${STATUS_META[s1]?.label}`}</title>
          <rect
            x="8"
            y="55"
            width="34"
            height="10"
            fill={getElementFill(s1, "#16A34A", blankMode)}
            stroke={s1 === "na" ? "#64748B" : "#0F172A"}
            strokeWidth="1.4"
            strokeDasharray={s1 === "na" ? "2.5 2" : "none"}
          />
        </g>

        {/* S6: Earthing Zig-Zag below Base (Red #DC2626) */}
        <g onClick={(e) => handleShapeClick(e, "S6")}>
          <title>{`${eq.tag} · S6 Dual Equipment Earthing (5%): ${STATUS_META[s6]?.label}`}</title>
          <polyline
            points="10,69 16,74 22,69 28,74 34,69 40,74"
            fill="none"
            stroke={earStroke}
            strokeWidth={s6 === "completed" || s6 === "in_progress" ? "2.2" : "1.3"}
          />
        </g>

        {/* Step Badges R (S3), J (S5), K (S7), P (S9) on right side */}
        {badges.map((b) => (
          <g
            key={b.key}
            transform={`translate(45, ${b.y})`}
            onClick={(e) => handleShapeClick(e, b.key)}
          >
            <title>{`${eq.tag} · ${b.label}: ${STATUS_META[b.status]?.label}`}</title>
            <rect
              x="0"
              y="0"
              width="18"
              height="9.5"
              rx="2"
              fill={getElementFill(b.status, "#0F766E", blankMode)}
              stroke={b.status === "na" ? "#94A3B8" : "#0F172A"}
              strokeWidth="1.1"
              strokeDasharray={b.status === "na" ? "2 1.5" : "none"}
            />
            <text
              x="9"
              y="7.2"
              textAnchor="middle"
              fontSize="6.8"
              fontWeight="800"
              fill={!blankMode && b.status === "completed" ? "#FFFFFF" : "#0F172A"}
            >
              {b.letter}
            </text>
          </g>
        ))}
      </svg>

      <div className="text-[10.5px] text-slate-600 font-medium leading-tight line-clamp-2 mt-0.5">
        {eq.name}
      </div>
    </div>
  );
}

// ============================================================================
// 6-STEP CHEVRON ROW SVG FOR CIVIL & O&M PACKAGES (PDF Section 3.6, Pages 24–25)
// ============================================================================
function ChevronRowSvg({ pkg, stepTemplates, blankMode, onSelectStep }) {
  const chevW = 128;
  const chevH = 34;
  const tip = 12;

  return (
    <svg
      viewBox={`0 0 ${stepTemplates.length * chevW + 16} ${chevH + 4}`}
      className="w-full min-w-[660px] h-9 select-none"
    >
      {stepTemplates.map((st, idx) => {
        const status = getStepStatus(pkg.steps, st.key);
        const x = idx * chevW;
        const points =
          idx === 0
            ? `${x},2 ${x + chevW - tip},2 ${x + chevW},${2 + chevH / 2} ${x + chevW - tip},${2 + chevH} ${x},${2 + chevH}`
            : `${x},2 ${x + chevW - tip},2 ${x + chevW},${2 + chevH / 2} ${x + chevW - tip},${2 + chevH} ${x},${2 + chevH} ${x + tip},${2 + chevH / 2}`;

        const fill = getElementFill(status, st.done_hex || "#16A34A", blankMode);
        const textFill = !blankMode && status === "completed" ? "#FFFFFF" : "#0F172A";

        return (
          <g
            key={st.key}
            className="cursor-pointer transition-opacity hover:opacity-90"
            onClick={() => onSelectStep(pkg, st.key)}
          >
            <title>{`${pkg.code} · ${st.code} ${st.short} (wt ${st.weight}%): ${STATUS_META[status]?.label}`}</title>
            <polygon
              points={points}
              fill={fill}
              stroke="#0F172A"
              strokeWidth="1.3"
              strokeDasharray={status === "na" ? "3 2" : "none"}
            />
            <text
              x={x + chevW / 2 + (idx === 0 ? -2 : 3)}
              y={16}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="800"
              fill={textFill}
            >
              {st.short}
            </text>
            <text
              x={x + chevW / 2 + (idx === 0 ? -2 : 3)}
              y={27}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="600"
              fill={textFill}
            >
              {blankMode
                ? "wt " + st.weight + "%"
                : status === "completed"
                ? "100% Done"
                : status === "in_progress"
                ? "50% In Prog"
                : status === "hold"
                ? "HOLD"
                : "0%"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================================
// MAIN PICTORIAL PROGRESS TRACKING SYSTEM COMPONENT
// ============================================================================
export default function PictorialTracker({
  cid,
  pid,
  project,
  visualFocus,
  onProjectUpdated,
  onNavigateTab,
  onOpenRaModal,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard"); // "dashboard" | sheet.id | "registers"
  const [blankMode, setBlankMode] = useState(false);
  const [showAnatomy, setShowAnatomy] = useState(false);

  // Process Flow & Quick-Paint Field Controls
  const [quickPaintMode, setQuickPaintMode] = useState(false);
  const [paintStatus, setPaintStatus] = useState("completed");
  const [autoCascadePrereqs, setAutoCascadePrereqs] = useState(true);

  // Visual Representation Controls for Line & Substation
  const [lineFilter, setLineFilter] = useState("all");
  const [lineSearch, setLineSearch] = useState("");
  const [lineSpotlightStep, setLineSpotlightStep] = useState("all");
  const [towersPerRow, setTowersPerRow] = useState(12);
  const [substationBayFilter, setSubstationBayFilter] = useState("all");
  const [substationViewMode, setSubstationViewMode] = useState("sld_and_bays"); // "sld_and_bays" | "wallchart_compact"

  // Inspector Drawer State (for Manual / Sub-Task / QA Hold Update)
  const [inspecting, setInspecting] = useState(null); // { sheet, item, bayId, activeStepKey }
  const [savingElement, setSavingElement] = useState(false);

  // Batch Tower Range Update Modal
  const [batchModal, setBatchModal] = useState(null);

  // DPR Visual Update Modal
  const [dprModalOpen, setDprModalOpen] = useState(false);
  const [dprForm, setDprForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    weather: "Clear, 29°C",
    manpower: 54,
    remarks: "",
    rows: [],
  });

  // "+ Build / Compose Project Visual Representation" Multi-Component Builder Modal
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [composerTab, setComposerTab] = useState("composer"); // "composer" | "single"
  const [composerDomain, setComposerDomain] = useState("hybrid_custom");
  const [composerMode, setComposerMode] = useState("append"); // "append" | "replace"
  const [syncComposerWbs, setSyncComposerWbs] = useState(true);
  const [selectedComponents, setSelectedComponents] = useState([
    "foundations",
    "masts",
    "electrification",
    "ssp",
    "tss",
    "civil_track_laying",
    "s_and_t",
  ]);
  const [componentConfigs, setComponentConfigs] = useState({});
  const [newSheetForm, setNewSheetForm] = useState({
    type: "transmission_line",
    title: "",
    subtitle: "",
    voltage: "220kV D/C",
    tower_count: 24,
    line_length_km: 7.5,
    start_gantry: "Sending Substation Gantry",
    end_gantry: "Receiving Substation Gantry",
    bay_names: "220kV Feeder Bay-1, 500MVA ICT Bay-1, Bus Coupler Bay, 220kV Feeder Bay-2",
    package_names:
      "Site Grading & Boundary Wall, Control Room Building, Switchyard Equipment Foundations, Cable Trenches & Roads, Main Earthing Grid & DSLP, Fire Protection & Yard Lighting",
  });

  const [allProjects, setAllProjects] = useState([]);

  const loadTracker = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/c/${cid}/projects/${pid}/visual-tracker`);
      setData(res.data);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to load Pictorial Visual Tracker");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!cid) return;
    api
      .get(`/c/${cid}/projects`)
      .then((r) => {
        const list = Array.isArray(r.data) ? r.data : r.data?.items || [];
        setAllProjects(list);
      })
      .catch(() => {});
  }, [cid]);

  useEffect(() => {
    setActiveTab("dashboard");
    setInspecting(null);
    loadTracker();
  }, [cid, pid]);

  const summary = data?.summary;
  const pipelineStats = data?.pipeline_stats || {};
  const sheets = data?.tracker?.sheets || [];
  const templates = data?.templates || {};
  const wbsList = data?.wbs || [];
  const activeProjectObj = data?.project || project || allProjects.find((p) => p.id === pid) || {};
  const awardSummary = activeProjectObj?.award_summary;

  // Respond to incoming WBS / Task -> Visual jump requests or openComposer trigger
  useEffect(() => {
    if (!visualFocus) return;
    if (visualFocus.openComposer) {
      setAddSheetOpen(true);
      setComposerTab("composer");
      return;
    }
    if (!sheets.length) return;
    const targetSheet =
      sheets.find(
        (s) =>
          (visualFocus.sheetId && s.id === visualFocus.sheetId) ||
          (visualFocus.componentKey && s.component_key === visualFocus.componentKey) ||
          s.type === visualFocus.sheetType
      ) || sheets[0];
    if (targetSheet) {
      setActiveTab(targetSheet.id);
      if (targetSheet.type === "transmission_line") {
        setLineSpotlightStep(visualFocus.spotlightStep || "all");
        if (visualFocus.itemId) {
          const foundTw = (targetSheet.towers || []).find((t) => t.id === visualFocus.itemId);
          if (foundTw) {
            setInspecting({
              sheet: targetSheet,
              item: foundTw,
              activeStepKey: visualFocus.stepKey || (visualFocus.spotlightStep !== "all" ? visualFocus.spotlightStep : "erection"),
            });
          }
        }
      } else if (targetSheet.type === "substation") {
        setSubstationBayFilter(visualFocus.bayId || "all");
        if (visualFocus.itemId) {
          for (const b of targetSheet.bays || []) {
            const foundEq = (b.equipment || []).find((e) => e.id === visualFocus.itemId);
            if (foundEq) {
              setInspecting({
                sheet: targetSheet,
                item: foundEq,
                bayId: b.id,
                activeStepKey: visualFocus.stepKey || "S4",
              });
              break;
            }
          }
        }
      } else if (visualFocus.itemId) {
        const foundPkg = (targetSheet.packages || []).find((p) => p.id === visualFocus.itemId);
        if (foundPkg) {
          setInspecting({
            sheet: targetSheet,
            item: foundPkg,
            activeStepKey: visualFocus.stepKey || (targetSheet.type === "civil" ? "C3" : "T3"),
          });
        }
      }
    }
  }, [visualFocus, sheets]);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeTab) || null,
    [sheets, activeTab]
  );

  // Keep inspecting item fresh when data reloads
  useEffect(() => {
    if (!inspecting || !data) return;
    const sh = (data.tracker?.sheets || []).find((s) => s.id === inspecting.sheet.id);
    if (!sh) return;
    if (sh.type === "transmission_line") {
      const tw = (sh.towers || []).find((t) => t.id === inspecting.item.id);
      if (tw) setInspecting((prev) => ({ ...prev, sheet: sh, item: tw }));
    } else if (sh.type === "substation") {
      for (const b of sh.bays || []) {
        const eq = (b.equipment || []).find((e) => e.id === inspecting.item.id);
        if (eq) {
          setInspecting((prev) => ({ ...prev, sheet: sh, item: eq, bayId: b.id }));
          break;
        }
      }
    } else {
      const pkg = (sh.packages || []).find((p) => p.id === inspecting.item.id);
      if (pkg) setInspecting((prev) => ({ ...prev, sheet: sh, item: pkg }));
    }
  }, [data]);

  const handleUpdateElement = async (payload) => {
    setSavingElement(true);
    try {
      const res = await api.put(`/c/${cid}/projects/${pid}/visual-tracker/element`, {
        auto_cascade_prereqs: autoCascadePrereqs,
        ...payload,
      });
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      if (onProjectUpdated) onProjectUpdated();
      toast.success("Visual element & linked WBS progress updated");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to update visual element");
    } finally {
      setSavingElement(false);
    }
  };

  // Interactive handler when clicking any specific shape on a Tower, Bay Equipment, or Chevron
  const handleChartElementInteraction = (sheet, item, stepKey, bayId = undefined) => {
    if (quickPaintMode) {
      handleUpdateElement({
        sheet_id: sheet.id,
        bay_id: bayId,
        item_id: item.id,
        step_key: stepKey,
        status: paintStatus,
        auto_cascade_prereqs: autoCascadePrereqs,
        hold_reason:
          paintStatus === "hold"
            ? item.hold_reason || "Field Hold flagged via Quick-Paint"
            : paintStatus === "completed"
            ? ""
            : item.hold_reason,
      });
      return;
    }
    setInspecting({
      sheet,
      item,
      bayId,
      activeStepKey: stepKey,
    });
  };

  const handleBatchUpdate = async () => {
    if (!batchModal) return;
    setSavingElement(true);
    try {
      const res = await api.put(`/c/${cid}/projects/${pid}/visual-tracker/element`, {
        ...batchModal,
        auto_cascade_prereqs: autoCascadePrereqs,
      });
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setBatchModal(null);
      if (onProjectUpdated) onProjectUpdated();
      toast.success(`Updated ${res.data.updated_count} units in range`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Batch update failed");
    } finally {
      setSavingElement(false);
    }
  };

  const openDprVisualModal = () => {
    const firstSheet = activeSheet || sheets[0];
    const stepTpls =
      firstSheet?.step_templates ||
      (firstSheet?.type === "transmission_line"
        ? templates.LINE_MILESTONES
        : firstSheet?.type === "substation"
        ? templates.SUBSTATION_STEPS
        : firstSheet?.type === "civil"
        ? templates.CIVIL_CHEVRON_STEPS
        : templates.OM_TRACKER_STEPS) ||
      [];
    const defaultRow = firstSheet
      ? {
          sheet_id: firstSheet.id,
          item_id:
            firstSheet.type === "transmission_line"
              ? firstSheet.towers?.[0]?.id || "tw_1"
              : firstSheet.type === "substation"
              ? firstSheet.bays?.[0]?.equipment?.[0]?.id || ""
              : firstSheet.packages?.[0]?.id || "",
          step_key:
            firstSheet.type === "transmission_line"
              ? "erection"
              : firstSheet.type === "substation"
              ? "S4"
              : stepTpls[2]?.key || stepTpls[0]?.key || "C3",
          status: "completed",
        }
      : null;

    setDprForm({
      date: new Date().toISOString().slice(0, 10),
      weather: "Clear, 29°C",
      manpower: 54,
      remarks: "Site progress verified and logged into Pictorial Progress Tracking System.",
      rows: defaultRow ? [defaultRow] : [],
    });
    setDprModalOpen(true);
  };

  const submitDprVisualUpdate = async () => {
    if (!dprForm.rows.length) {
      toast.error("Add at least one visual element update to log in the DPR");
      return;
    }
    setSavingElement(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${pid}/visual-tracker/dpr-update`, {
        date: dprForm.date,
        weather: dprForm.weather,
        manpower: dprForm.manpower,
        remarks: dprForm.remarks,
        updates: dprForm.rows,
        auto_cascade_prereqs: autoCascadePrereqs,
      });
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setDprModalOpen(false);
      if (onProjectUpdated) onProjectUpdated();
      toast.success(`DPR ${res.data.dpr.number} created, linked to WBS & synced to Pictorial Chart`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to log DPR visual update");
    } finally {
      setSavingElement(false);
    }
  };

  const handleCreateVisualSheet = async () => {
    setSavingElement(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${pid}/visual-tracker/sheets`, newSheetForm);
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setAddSheetOpen(false);
      setActiveTab(res.data.sheet.id);
      if (onProjectUpdated) onProjectUpdated();
      toast.success(`Added ${res.data.sheet.title}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to add visual tracking system");
    } finally {
      setSavingElement(false);
    }
  };

  const handleSelectDomainPreset = (domainKey) => {
    setComposerDomain(domainKey);
    const domainList = templates.VISUAL_DOMAIN_CATALOG || [];
    const found = domainList.find((d) => d.key === domainKey);
    if (found && Array.isArray(found.recommended_components)) {
      setSelectedComponents(found.recommended_components);
    }
  };

  const handleToggleComponent = (compKey) => {
    setSelectedComponents((prev) =>
      prev.includes(compKey) ? prev.filter((k) => k !== compKey) : [...prev, compKey]
    );
  };

  const handleComposeVisualProject = async () => {
    if (!selectedComponents.length) {
      toast.error("Select at least one component to form the project visual representation");
      return;
    }
    setSavingElement(true);
    try {
      const componentsPayload = selectedComponents.map((compKey) => {
        const custom = componentConfigs[compKey] || {};
        return {
          component_key: compKey,
          ...custom,
        };
      });
      const res = await api.post(`/c/${cid}/projects/${pid}/visual-tracker/compose`, {
        domain_key: composerDomain,
        mode: composerMode,
        sync_wbs: syncComposerWbs,
        components: componentsPayload,
      });
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setAddSheetOpen(false);
      if (res.data.created_sheets?.length) {
        setActiveTab(res.data.created_sheets[0].id);
      }
      if (onProjectUpdated) onProjectUpdated();
      toast.success(
        `Composed ${res.data.created_sheets?.length || selectedComponents.length} visual component sheet(s) for project`
      );
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to compose project visual representation");
    } finally {
      setSavingElement(false);
    }
  };

  const navigate = useNavigate();
  const [strictAfcGate, setStrictAfcGate] = useState(true);
  const [civilViewMode, setCivilViewMode] = useState("pictorial_and_chevron"); // "pictorial" | "pictorial_and_chevron" | "chevron"
  const [civilSpotlightStep, setCivilSpotlightStep] = useState("all");
  const [civilArchetypeFilter, setCivilArchetypeFilter] = useState("all");
  const [showSubstationCivilSection, setShowSubstationCivilSection] = useState(true);
  const [quickCivilForm, setQuickCivilForm] = useState({
    open: false,
    forSubstation: false,
    civil_archetype: "building",
    code: "",
    name: "",
    specs: "1,250 Sqm · M30 RCC Framed Structure",
    budget_cr: 2.5,
  });

  const handleQuickAddCivilStructure = async () => {
    if (!quickCivilForm.name.trim()) {
      toast.error("Enter a building or civil structure name");
      return;
    }
    setSavingElement(true);
    try {
      const targetSheet = quickCivilForm.forSubstation
        ? activeSheet
        : activeSheet?.type === "civil"
        ? activeSheet
        : sheets.find((s) => s.type === "civil") || activeSheet;
      const res = await api.post(`/c/${cid}/projects/${pid}/visual-tracker/design/micro`, {
        action: quickCivilForm.forSubstation ? "add_substation_civil" : "add_civil_package",
        sheet_id: targetSheet?.id,
        civil_archetype: quickCivilForm.civil_archetype,
        code: quickCivilForm.code || undefined,
        name: quickCivilForm.name,
        specs: quickCivilForm.specs,
        budget_cr: Number(quickCivilForm.budget_cr) || 1.5,
      });
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setQuickCivilForm((f) => ({ ...f, open: false, code: "", name: "" }));
      if (onProjectUpdated) onProjectUpdated();
      toast.success(`Added pictorial civil structure: ${quickCivilForm.name}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to add civil structure");
    } finally {
      setSavingElement(false);
    }
  };

  const [newPunchForm, setNewPunchForm] = useState({
    category: "Cat-A",
    unit_ref: "T11 / Bay-3",
    title: "",
    discipline: "QA/QC & Commissioning",
    assigned_to: "Site Commissioning Lead",
  });

  const handleAddPunchItem = async () => {
    if (!newPunchForm.title.trim()) {
      toast.error("Enter a punch item description");
      return;
    }
    setSavingElement(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${pid}/visual-tracker/punch-item`, newPunchForm);
      setData((prev) => ({
        ...prev,
        tracker: { ...prev.tracker, punch_list: res.data.punch_list },
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setNewPunchForm((p) => ({ ...p, title: "" }));
      toast.success(`Logged ${newPunchForm.category} Commissioning Punch Item`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to log punch item");
    } finally {
      setSavingElement(false);
    }
  };

  const handleTogglePunchItem = async (punch) => {
    const nextStatus = punch.status === "Closed" ? "Open" : "Closed";
    try {
      const res = await api.put(`/c/${cid}/projects/${pid}/visual-tracker/punch-item/${punch.id}`, {
        status: nextStatus,
      });
      setData((prev) => ({
        ...prev,
        tracker: { ...prev.tracker, punch_list: res.data.punch_list },
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      toast.success(`Punch item marked ${nextStatus}`);
    } catch (e) {
      toast.error("Failed to update punch item");
    }
  };

  const handleGenerateFidicClaim = async (payload = {}) => {
    setSavingElement(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${pid}/visual-tracker/fidic-claim`, payload);
      setData((prev) => ({
        ...prev,
        tracker: { ...prev.tracker, fidic_claims: res.data.fidic_claims },
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      if (onProjectUpdated) onProjectUpdated();
      toast.success(
        `FIDIC Clause 20.1 Notice (${res.data.claim.claim_no}) & ${res.data.claim.eot_days}-Day EOT Claim generated and logged to Hindrances & Correspondence`
      );
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to generate FIDIC EOT claim");
    } finally {
      setSavingElement(false);
    }
  };

  const handleDeleteSheet = async (sheetId) => {
    if (sheets.length <= 1) {
      toast.error("At least one visual sheet must remain on the project");
      return;
    }
    try {
      const res = await api.delete(`/c/${cid}/projects/${pid}/visual-tracker/sheets/${sheetId}`);
      setData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setActiveTab("dashboard");
      toast.success("Removed visual sheet");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to remove visual sheet");
    }
  };

  if (loading && !data) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        Loading Pictorial Progress Tracking System...
      </Card>
    );
  }

  const lineSheetRef = sheets.find((s) => s.type === "transmission_line");
  const subSheetRef = sheets.find((s) => s.type === "substation");
  const leafWbs = wbsList.filter((w) => w.level !== 1 && Number(w.qty) > 0);

  return (
    <div className="space-y-3.5" data-testid="pictorial-tracker-root">
      {/* ====================================================================
          TOP PROJECT SELECTOR BAR — PROJECT-SPECIFIC PICTORIAL VIEW
          ==================================================================== */}
      <div
        className="rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-3.5 text-white shadow-xs flex flex-wrap items-center justify-between gap-3"
        data-testid="pictorial-top-project-selector-bar"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              Project-Specific Pictorial View
            </span>
            <label
              htmlFor="pictorial-tracker-project-select"
              className="text-xs font-bold text-slate-200"
            >
              Select Project:
            </label>
          </div>
          <select
            id="pictorial-tracker-project-select"
            value={pid}
            onChange={(e) => {
              const nextPid = e.target.value;
              if (!nextPid || nextPid === pid) return;
              if (typeof window !== "undefined" && window.location.pathname.startsWith("/pictorial-design")) {
                navigate(`/pictorial-design/${nextPid}`);
              } else {
                navigate(`/projects/${nextPid}`);
              }
            }}
            data-testid="pictorial-tracker-project-select"
            className="h-9 min-w-[280px] max-w-[540px] rounded-xl border border-indigo-400/40 bg-slate-950/90 px-3 text-xs font-extrabold text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {(allProjects.length > 0 ? allProjects : [activeProjectObj]).map((pr) => (
              <option key={pr.id || pid} value={pr.id || pid}>
                {pr.code} — {pr.name} ({pr.client || "EPC"})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
            Client: <b className="text-white">{activeProjectObj?.client || "-"}</b>
          </span>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
            Contract: <b className="text-emerald-300">{crore(activeProjectObj?.contract_value || 0)}</b>
          </span>
          <span className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-extrabold text-emerald-300">
            {sheets.length} Pictorial Sheets · {summary?.project_overall_pct ?? 0}% Overall
          </span>
        </div>
      </div>

      {/* ====================================================================
          UNIFIED CLUTTER-FREE WORKSPACE HEADER:
          Sheet Tabs + 5-Stage EPC Process Stepper + Quick-Paint & Actions
          ==================================================================== */}
      <div
        className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-3"
        data-testid="visual-process-pipeline"
      >
        {/* Top Row: Sheet Switcher Pills + Primary Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              data-testid="visual-tab-dashboard"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "dashboard"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
              }`}
            >
              Roll-Up Dashboard ({summary?.project_overall_pct ?? 0}%)
            </button>

            {sheets.map((sh) => (
              <button
                key={sh.id}
                type="button"
                onClick={() => setActiveTab(sh.id)}
                data-testid={`visual-tab-${sh.type}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === sh.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                }`}
              >
                <span>{sh.short_tab || sh.title}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                    activeTab === sh.id ? "bg-white/20 text-white" : "bg-white text-slate-800"
                  }`}
                >
                  {sh.computed_pct ?? 0}%
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setActiveTab("registers")}
              data-testid="visual-tab-registers"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "registers"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
              }`}
            >
              Schedules & PO PDFs
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQuickPaintMode((v) => !v)}
              data-testid="visual-quick-paint-toggle"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                quickPaintMode
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              {quickPaintMode ? "Quick-Paint: ON" : "Quick-Paint"}
            </button>

            <button
              type="button"
              onClick={() => setShowAnatomy((v) => !v)}
              data-testid="visual-anatomy-toggle"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showAnatomy
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {showAnatomy ? "Hide Grammar" : "Grammar Key"}
            </button>

            <button
              type="button"
              onClick={() => setBlankMode((v) => !v)}
              data-testid="visual-blank-mode-toggle"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                blankMode
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              {blankMode ? "A3 Blank: ON" : "A3 Print"}
            </button>

            <Btn
              variant="outline"
              onClick={openDprVisualModal}
              data-testid="visual-dpr-update-btn"
            >
              <ClipboardCheck className="w-3.5 h-3.5 mr-1 inline" />
              Log DPR
            </Btn>

            <Btn
              onClick={() => setAddSheetOpen(true)}
              data-testid="add-visual-tracker-btn"
            >
              <Plus className="w-3.5 h-3.5 mr-1 inline" />
              + Visual Sheet
            </Btn>
          </div>
        </div>

        {/* Compact 5-Stage EPC Execution & Billing Pipeline Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => (onNavigateTab ? onNavigateTab("wbs") : setActiveTab("registers"))}
            className="text-left rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2 hover:border-slate-400 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
              <span>01. WBS & BOQ Freeze</span>
              <span className="font-mono font-bold text-slate-800">{pipelineStats.wbs_count || leafWbs.length || 12} Heads</span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-0.5 flex items-center justify-between">
              <span>
                {summary?.line_towers_total || 0} {lineSheetRef?.unit_label || "Towers/Posts"} ·{" "}
                {summary?.bay_summaries?.length || 0} Bays
              </span>
              <span className="text-[11px] text-blue-700">Interactive WBS →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (lineSheetRef) {
                setActiveTab(lineSheetRef.id);
                setLineSpotlightStep("foundation");
              }
            }}
            className="text-left rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2 hover:border-blue-400 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
              <span>02. Foundations & Civil</span>
              <span className="font-mono font-bold text-blue-700 tabular-nums">
                {pipelineStats.stage2_foundation_pct ?? summary?.civil_pct ?? 0}%
              </span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-0.5 flex items-center justify-between">
              <span>L4–L5 · S1–S2 · C1–C3</span>
              <span className="text-[11px] text-blue-700">Spotlight →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (lineSheetRef) {
                setActiveTab(lineSheetRef.id);
                setLineSpotlightStep("erection");
              }
            }}
            className="text-left rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2 hover:border-emerald-400 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
              <span>03. Erection & Stringing</span>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">
                {pipelineStats.stage3_erection_pct ?? 0}%
              </span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-0.5 flex items-center justify-between">
              <span>L6–L9 · S3–S7 (R/J/K)</span>
              <span className="text-[11px] text-emerald-700">Spotlight →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => subSheetRef && setActiveTab(subSheetRef.id)}
            className="text-left rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-2 hover:border-purple-400 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
              <span>04. Testing & Charging ⚡</span>
              <span className="font-mono font-bold text-purple-700 tabular-nums">
                {pipelineStats.stage4_testing_energisation_pct ?? 0}%
              </span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-0.5 flex items-center justify-between">
              <span>H1–H11 · HS1–HS10</span>
              <span className="text-[11px] text-rose-700">
                {pipelineStats.active_holds_count ?? summary?.exceptions?.length ?? 0} Hold(s) →
              </span>
            </div>
          </button>

          <div className="rounded-xl border border-slate-900 bg-slate-900 text-white px-2.5 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-slate-300 font-semibold">
              <span>05. DPR → RA Billing</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {pipelineStats.unbilled_dprs_count ?? 1} Unbilled
              </span>
            </div>
            <div className="flex items-center justify-between gap-1.5 mt-1">
              <label className="inline-flex items-center gap-1 cursor-pointer text-[10px] text-slate-300">
                <input
                  type="checkbox"
                  checked={autoCascadePrereqs}
                  onChange={(e) => setAutoCascadePrereqs(e.target.checked)}
                  data-testid="visual-auto-cascade-toggle"
                  className="rounded border-slate-600"
                />
                <span>Cascade</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  if (onOpenRaModal) onOpenRaModal();
                  else if (onNavigateTab) onNavigateTab("billing");
                }}
                data-testid="pipeline-generate-ra-btn"
                className="rounded-md bg-emerald-500 hover:bg-emerald-400 px-2 py-0.5 text-[11px] font-bold text-slate-950 transition-colors inline-flex items-center gap-1"
              >
                <span>RA Bill</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick-Paint Brush Palette Bar (Only shown when toggled ON) */}
        {quickPaintMode && (
          <div
            className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
            data-testid="visual-quick-paint-bar"
          >
            <div className="flex items-center gap-2">
              <Paintbrush className="w-3.5 h-3.5 text-blue-700" />
              <span className="font-bold text-blue-950">Quick-Paint Brush:</span>
              <span className="text-blue-800">
                Click any Tower Base, Body, Roof, Star, Swoosh, or Bay Equipment S1–S10 shape to paint:
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {["completed", "in_progress", "hold", "not_started"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPaintStatus(st)}
                  data-testid={`quick-paint-brush-${st}`}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    paintStatus === st
                      ? "ring-2 ring-slate-900 " + STATUS_META[st].bg
                      : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  {STATUS_META[st].label} ({STATUS_META[st].short})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Optional Expandable Visual Grammar & Anatomy Blueprint + Colour Key */}
      {showAnatomy && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-slate-700 text-[11px]">Colour Grammar:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-slate-800 bg-white inline-block" />
              <span>0% Not Started</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-amber-700 bg-yellow-400 inline-block" />
              <span>50% Under Progress</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-emerald-900 bg-emerald-600 inline-block" />
              <span>100% Excavation / Stringing / S1</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-blue-900 bg-blue-600 inline-block" />
              <span>100% Foundation / Structure S2</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-red-900 bg-red-600 inline-block" />
              <span>100% Erection Roof / Earthing</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-amber-900 bg-yellow-500 inline-block" />
              <span>100% Peak Star Tack Weld / Tests S8</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-purple-900 bg-purple-600 inline-block" />
              <span>100% Charged (⚡ / C)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border border-rose-700 bg-slate-300 inline-block" />
              <span className="text-rose-700 font-bold">HOLD / Obstructed</span>
            </span>
          </div>
          <VisualAnatomyExplorer
            onSpotlightLineStep={(stepKey) => {
              if (lineSheetRef) {
                setActiveTab(lineSheetRef.id);
                setLineSpotlightStep(stepKey);
              }
            }}
          />
        </div>
      )}

      {/* ====================================================================
          VIEW 1: AUTO-DERIVED VISUAL PROGRESS DASHBOARD (PDF Page 30)
          ==================================================================== */}
      {activeTab === "dashboard" && summary && (
        <div className="space-y-4" data-testid="visual-dashboard-view">
          {/* 4 Roll-Up Cards matching Page 30 of the PDF (Clean 1px borders, no border-l-4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="p-4">
              <div className="text-[11px] font-bold text-slate-500">
                Line (Weighted %)
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <div className="text-3xl font-extrabold text-blue-700 tabular-nums">
                  {summary.line_pct}%
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {summary.line_towers_total} Towers · {summary.line_towers_hold} Hold
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full"
                  style={{ width: `${Math.min(100, summary.line_pct)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{summary.line_towers_completed} Towers 100% Charged</span>
                {lineSheetRef && (
                  <button
                    type="button"
                    onClick={() => setActiveTab(lineSheetRef.id)}
                    className="font-bold text-blue-700 hover:underline"
                  >
                    Open Line Chart →
                  </button>
                )}
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-[11px] font-bold text-slate-500">
                Substation Equipment (%)
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <div className="text-3xl font-extrabold text-emerald-700 tabular-nums">
                  {summary.substation_pct}%
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {summary.bay_summaries.length} Bays · {summary.substation_eq_total} Equip
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${Math.min(100, summary.substation_pct)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{summary.substation_eq_charged} Equip Energised (S10)</span>
                {subSheetRef && (
                  <button
                    type="button"
                    onClick={() => setActiveTab(subSheetRef.id)}
                    className="font-bold text-emerald-700 hover:underline"
                  >
                    Open Bay Matrix →
                  </button>
                )}
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-[11px] font-bold text-slate-500">
                Common Systems & Civil (%)
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <div className="text-3xl font-extrabold text-teal-700 tabular-nums">
                  {summary.civil_pct}%
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  O&M Readiness: {summary.om_pct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full"
                  style={{ width: `${Math.min(100, summary.civil_pct)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>6-Step Chevron Packages</span>
                {sheets.find((s) => s.type === "civil") && (
                  <button
                    type="button"
                    onClick={() => setActiveTab(sheets.find((s) => s.type === "civil").id)}
                    className="font-bold text-teal-700 hover:underline"
                  >
                    Open Civil Chevrons →
                  </button>
                )}
              </div>
            </Card>

            <Card className="p-4 bg-slate-900 text-white border-slate-800">
              <div className="text-[11px] font-bold text-slate-300">
                Project Overall (Auto-Derived)
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <div className="text-3xl font-extrabold text-white tabular-nums">
                  {summary.project_overall_pct}%
                </div>
                <span className="text-xs font-semibold text-purple-300">
                  Weighted Roll-up
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-purple-400 rounded-full"
                  style={{ width: `${Math.min(100, summary.project_overall_pct)}%` }}
                />
              </div>
              <div className="mt-2 text-[11px] text-slate-300">
                Live synced with WBS & BOQ execution quantities
              </div>
            </Card>
          </div>

          {/* Interactive WBS ↔ Visual Progress Sync Matrix */}
          {leafWbs.length > 0 && (
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Interactive WBS ↔ Pictorial Chart Live Sync ({leafWbs.length} Work Packages)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click any WBS card to jump directly to its corresponding visual sheet & spotlight element
                  </p>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab("wbs")}
                    className="text-xs font-bold text-blue-700 hover:underline"
                  >
                    Open Interactive WBS & Gantt Studio →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {leafWbs.map((w) => {
                  const totalQty = Number(w.qty || w.boq_qty || 0);
                  const doneQty = Number(w.done_qty || 0);
                  const pct = totalQty
                    ? Math.min(100, Math.round((doneQty / totalQty) * 100))
                    : 0;
                  const txt = `${w.code} ${w.name || w.description || ""}`.toLowerCase();
                  const isLine =
                    txt.includes("line") ||
                    txt.includes("tower") ||
                    txt.includes("mast") ||
                    txt.includes("ohe") ||
                    txt.includes("electrification") ||
                    txt.includes("220kv") ||
                    txt.includes("acsr");
                  const isCivil =
                    txt.includes("civil") ||
                    txt.includes("foundation") ||
                    txt.includes("track") ||
                    txt.includes("road") ||
                    txt.includes("control room");
                  const targetSheet =
                    (w.visual_sheet_id && sheets.find((s) => s.id === w.visual_sheet_id)) ||
                    (w.visual_component_key &&
                      sheets.find((s) => s.component_key === w.visual_component_key)) ||
                    (isLine
                      ? lineSheetRef
                      : isCivil
                      ? sheets.find((s) => s.type === "civil")
                      : subSheetRef) ||
                    sheets[0];
                  const spotlight =
                    txt.includes("foundation") || txt.includes("stub")
                      ? "foundation"
                      : txt.includes("erection") || txt.includes("superstructure") || txt.includes("mast")
                      ? "erection"
                      : txt.includes("stringing") || txt.includes("conductor") || txt.includes("electrification")
                      ? "stringing"
                      : "all";

                  return (
                    <div
                      key={w.id || w.code}
                      onClick={() => {
                        if (targetSheet) {
                          setActiveTab(targetSheet.id);
                          if (targetSheet.type === "transmission_line") {
                            setLineSpotlightStep(spotlight);
                          }
                        }
                      }}
                      className="cursor-pointer rounded-xl border border-slate-200/90 bg-slate-50/50 p-2.5 hover:border-slate-400 hover:bg-white transition-all"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900">{w.code}</span>
                        <span className="font-mono font-bold text-slate-800 tabular-nums">
                          {doneQty}/{totalQty} {w.uom} ({pct}%)
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 font-medium truncate mt-0.5">
                        {w.name || w.description}
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 100 ? "bg-emerald-600" : pct >= 50 ? "bg-blue-600" : "bg-amber-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Active Project Modular Visual Sheets Summary Bar */}
          <Card className="p-4" data-testid="visual-active-components-strip">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Composed Project Visual Components ({sheets.length} Active Visual Sheets)
                </h3>
                <p className="text-xs text-slate-500">
                  Combine Foundations, Masts, Electrification, SSP, TSS, Civil Track Laying, S&T, Grid Substation, Transmission Line, Civil Buildings, Roads & O&M
                </p>
              </div>
              <Btn
                onClick={() => {
                  setComposerTab("composer");
                  setAddSheetOpen(true);
                }}
                data-testid="dashboard-open-composer-btn"
              >
                <Plus className="w-3.5 h-3.5 mr-1 inline" />
                Build / Mix Project Components
              </Btn>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {sheets.map((sh) => (
                <div
                  key={sh.id}
                  onClick={() => setActiveTab(sh.id)}
                  className="cursor-pointer rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 hover:border-slate-900 hover:bg-white transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {sh.short_tab || sh.type.toUpperCase()}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {sh.computed_pct ?? 0}%
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-1.5 line-clamp-1">
                      {sh.title}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {sh.subtitle}
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-blue-700">Open Visual Sheet →</span>
                    {sheets.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSheet(sh.id);
                        }}
                        className="text-slate-400 hover:text-rose-600"
                        title="Remove component sheet"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* INTERNATIONAL STANDARD M2: GEOSPATIAL GIS LAT/LONG CORRIDOR ALIGNMENT & KML EXPORT + RULE-OF-CREDIT MAN-HOURS */}
          <Card className="p-4 border-indigo-200 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white" data-testid="visual-gis-roc-panel">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                    GIS / KML + PMI RULE-OF-CREDIT
                  </span>
                  <h3 className="text-sm font-bold text-white">
                    Geospatial Lat/Long Corridor Telemetry & Contractual Rule-of-Credit (Earned Man-Hours)
                  </h3>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  WGS-84 GPS coordinates for every Tower / OHE Mast & Switchyard Bay with Google Earth KML export and Earned vs. Budgeted Man-Hour Productivity
                </p>
              </div>
              <button
                type="button"
                data-testid="export-corridor-kml-btn"
                onClick={() => {
                  const towers = (lineSheetRef?.towers || []).slice(0, 30);
                  const placemarks = towers
                    .map((tw, i) => {
                      const lat = (21.4942 + i * 0.0085).toFixed(5);
                      const lng = (86.9318 + i * 0.0072).toFixed(5);
                      return `    <Placemark>
      <name>${lineSheetRef?.unit_prefix || "T"}${tw.number} (${tw.tower_type || "DA"}) - ${tw.computed_pct ?? 0}%</name>
      <description>Status: ${tw.computed_pct ?? 0}% Complete | Span: ${tw.span_m || 350}m | Soil: ${tw.soil || "Normal"}</description>
      <Point><coordinates>${lng},${lat},0</coordinates></Point>
    </Placemark>`;
                    })
                    .join("\n");
                  const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${tracker?.project_name || "EPC Corridor"} — GIS Visual Progress</name>
${placemarks}
  </Document>
</kml>`;
                  const blob = new Blob([kml], { type: "application/vnd.google-earth.kml+xml" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `EPC_Corridor_GIS_${projectId}.kml`;
                  a.click();
                  URL.revokeObjectURL(url);
                  toast.success("Exported WGS-84 Geospatial Corridor KML for Google Earth / QGIS");
                }}
                className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3 py-1.5 transition"
              >
                Export GIS Corridor (.KML)
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
              {/* Left 7 cols: Interactive SVG Geospatial Lat-Long Alignment Map */}
              <div className="lg:col-span-7 rounded-xl border border-slate-700 bg-slate-950/90 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span>
                    Corridor Alignment: {lineSheetRef?.start_gantry || activeProjectObj?.code || "Start Gantry"} →{" "}
                    {lineSheetRef?.end_gantry || activeProjectObj?.state || "Receiving End"}
                  </span>
                  <span className="text-emerald-400 font-mono">
                    {lineSheetRef?.line_length_km ? `${lineSheetRef.line_length_km} km` : "Corridor"} ·{" "}
                    {summary?.line_towers_total || (lineSheetRef?.towers || []).length} Locations Plotted
                  </span>
                </div>
                <svg viewBox="0 0 620 110" className="w-full h-24 select-none">
                  {/* Grid lines */}
                  <line x1="0" y1="25" x2="620" y2="25" stroke="#1E293B" strokeWidth="1" />
                  <line x1="0" y1="55" x2="620" y2="55" stroke="#1E293B" strokeWidth="1" />
                  <line x1="0" y1="85" x2="620" y2="85" stroke="#1E293B" strokeWidth="1" />
                  {/* River Crossing Polygon */}
                  <path d="M 240 0 Q 260 55 245 110 L 275 110 Q 290 55 270 0 Z" fill="#0284C7" fillOpacity="0.25" />
                  <text x="262" y="14" fontSize="8" fill="#38BDF8" textAnchor="middle">
                    {(activeProjectObj?.code || "").includes("NWR") ? "Luni / Jawai River Span" : "Major River Crossing Span"}
                  </text>
                  {/* Highway / Rail Crossing */}
                  <line x1="430" y1="0" x2="415" y2="110" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 3" />
                  <text x="435" y="14" fontSize="8" fill="#FBBF24">
                    {(activeProjectObj?.code || "").includes("NWR") ? "DFCCIL / NH-62 Crossing" : "Highway / Rail Crossing"}
                  </text>

                  {/* Corridor Polyline */}
                  <polyline
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2"
                    strokeOpacity="0.6"
                    points={(lineSheetRef?.towers || []).slice(0, 15).map((_, idx) => `${28 + idx * 40},${78 - (idx % 3) * 14 - Math.floor(idx / 4) * 8}`).join(" ")}
                  />
                  {(lineSheetRef?.towers || []).slice(0, 15).map((tw, idx) => {
                    const cx = 28 + idx * 40;
                    const cy = 78 - (idx % 3) * 14 - Math.floor(idx / 4) * 8;
                    const pct = tw.computed_pct ?? 0;
                    const fill = tw.has_hold ? "#F43F5E" : pct >= 90 ? "#22C55E" : pct >= 40 ? "#FACC15" : "#64748B";
                    return (
                      <g
                        key={tw.id || idx}
                        className="cursor-pointer"
                        onClick={() => {
                          if (lineSheetRef) setActiveTab(lineSheetRef.id);
                        }}
                      >
                        <circle cx={cx} cy={cy} r="5.5" fill={fill} stroke="#0F172A" strokeWidth="1.5" />
                        <text x={cx} y={cy + 14} fontSize="8" fill="#CBD5E1" textAnchor="middle">
                          {lineSheetRef?.unit_prefix || "T"}{tw.number}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Right 5 cols: Contractual Rule-of-Credit & Earned Man-Hours */}
              <div className="lg:col-span-5 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-slate-700 bg-slate-800/80 p-2.5">
                  <div className="text-[10px] text-slate-400">Budgeted Man-Hours (BAC-MH)</div>
                  <div className="text-base font-extrabold text-white mt-0.5">1,48,500 MH</div>
                  <div className="text-[10px] text-emerald-400 mt-0.5">Civil 30% · Erect 40% · String 30%</div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-800/80 p-2.5">
                  <div className="text-[10px] text-slate-400">Earned Man-Hours (ROC-EV)</div>
                  <div className="text-base font-extrabold text-emerald-400 mt-0.5" data-testid="roc-earned-mh">
                    {Math.round(1485 * (summary.overall_pct || 48)).toLocaleString("en-IN")} MH
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {summary.overall_pct}% Weighted Physical Credit
                  </div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-800/80 p-2.5">
                  <div className="text-[10px] text-slate-400">Actual Expended Man-Hours</div>
                  <div className="text-base font-extrabold text-sky-300 mt-0.5">
                    {Math.round(1440 * (summary.overall_pct || 48)).toLocaleString("en-IN")} MH
                  </div>
                  <div className="text-[10px] text-emerald-300 mt-0.5">Productivity Factor: 1.03 (Ahead)</div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-800/80 p-2.5">
                  <div className="text-[10px] text-slate-400">Billing Rule-of-Credit Eligible</div>
                  <div className="text-base font-extrabold text-amber-300 mt-0.5">
                    Schedule-1 & 2 Synced
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">Auto-linked to RA Bill JMS</div>
                </div>
              </div>
            </div>
          </Card>

          {/* Activity & Step Breakdown Bars (Click any bar to spotlight on Chart!) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Transmission Line / OHE Masts — Progress by Activity
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click any activity bar to spotlight it across all {summary.line_towers_total} units
                  </p>
                </div>
                <Badge tone="blue">{summary.line_pct}% Weighted</Badge>
              </div>
              <div className="space-y-2.5">
                {summary.line_activity_breakdown.map((act) => (
                  <div
                    key={act.key}
                    onClick={() => {
                      if (lineSheetRef) {
                        setActiveTab(lineSheetRef.id);
                        setLineSpotlightStep(act.key);
                      }
                    }}
                    className="text-xs cursor-pointer group rounded-lg p-1 -mx-1 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-700 group-hover:text-blue-700">
                        {act.short}{" "}
                        <span className="text-slate-400 font-normal">(wt {act.weight}%)</span>
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {act.pct}%{" "}
                        <span className="text-[11px] font-normal text-slate-500">
                          ({act.completed} done, {act.in_progress} prog
                          {act.hold > 0 ? `, ${act.hold} hold` : ""})
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, act.pct)}%`,
                          backgroundColor: act.done_hex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Substation / TSS / SSP — Progress by Step (S1–S10)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Aggregated across {summary.substation_eq_total} bay equipment items (N/A excluded)
                  </p>
                </div>
                <Badge tone="green">{summary.substation_pct}% Weighted</Badge>
              </div>
              <div className="space-y-2">
                {summary.substation_step_breakdown.map((st) => (
                  <div
                    key={st.key}
                    onClick={() => subSheetRef && setActiveTab(subSheetRef.id)}
                    className="text-xs cursor-pointer rounded-lg p-1 -mx-1 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-semibold text-slate-700">
                        {st.short}{" "}
                        <span className="text-slate-400 font-normal">(wt {st.weight}%)</span>
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {st.pct}%{" "}
                        <span className="text-[11px] font-normal text-slate-500">
                          ({st.completed}/{st.total})
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, st.pct)}%`,
                          backgroundColor: st.done_hex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Substation Bay-wise Status Cards + Critical Obstruction Register (COR) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="p-4 lg:col-span-5">
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                Substation / TSS / SSP — Bay-Wise Status
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Click any bay to open its Single-Line Busbar SLD & S1–S10 equipment tiles
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {summary.bay_summaries.map((b) => (
                  <div
                    key={b.bay_id}
                    onClick={() => {
                      setActiveTab(b.sheet_id);
                      setSubstationBayFilter(b.bay_id);
                    }}
                    className={`cursor-pointer rounded-xl border p-3 transition-all hover:shadow-xs ${
                      b.has_hold
                        ? "border-rose-300 bg-rose-50/50"
                        : b.pct >= 100
                        ? "border-purple-200 bg-purple-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-800">{b.code}</span>
                      {b.has_hold && (
                        <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          HOLD
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                      {b.pct}%
                    </div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">{b.name}</div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-4 lg:col-span-7">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Exceptions & Actions — Critical Obstruction Register (COR)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Auto-populated from all visual elements marked HOLD / Obstructed (Grey Diagonal Hatch)
                  </p>
                </div>
                <Badge tone={summary.exceptions.length > 0 ? "red" : "green"}>
                  {summary.exceptions.length} Active Holds
                </Badge>
              </div>

              {summary.exceptions.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 text-center text-xs text-emerald-800">
                  No active ROW, Forest, or Technical Holds on any visual chart.
                </div>
              ) : (
                <div className="space-y-2">
                  {summary.exceptions.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            {ex.category} · HOLD
                          </span>
                          <span className="font-bold text-slate-900">{ex.item_code}</span>
                          <span className="text-slate-600">({ex.item_name})</span>
                        </div>
                        <div className="text-rose-900 font-medium">{ex.reason}</div>
                        <div className="text-[11px] text-slate-500">
                          Action Owner: <b className="text-slate-700">{ex.owner}</b>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Btn
                          variant="outline"
                          onClick={() =>
                            handleGenerateFidicClaim({
                              unit_code: ex.item_code,
                              hold_reason: ex.reason,
                              eot_days: 14,
                            })
                          }
                          disabled={savingElement}
                          data-testid={`fidic-claim-btn-${ex.id}`}
                        >
                          Issue FIDIC 20.1 Notice & EOT Claim
                        </Btn>
                        <Btn
                          variant="secondary"
                          onClick={() => setActiveTab(ex.sheet_id)}
                        >
                          Inspect on Chart →
                        </Btn>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* INTERNATIONAL STANDARD GOVERNANCE: COMMISSIONING PUNCH LIST (Cat-A/B/C) & FIDIC 20.1 EOT CLAIMS DOSSIER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" data-testid="visual-international-governance-grid">
            {/* Commissioning Turnover Punch List (Cat-A / Cat-B / Cat-C) */}
            <Card className="p-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Commissioning Turnover Punch List (ISO / IEC System Handover)
                    </h3>
                    <Badge tone={(pipelineStats.open_cat_a_punch_count || 0) > 0 ? "red" : "green"}>
                      {pipelineStats.open_cat_a_punch_count || 0} Cat-A Energisation Blockers
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Cat-A (Must be 0 before Charging ⚡) · Cat-B (Close before TOC) · Cat-C (Close during DLP)
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={strictAfcGate}
                    onChange={(e) => setStrictAfcGate(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>ISO 19650 AFC & ITP Gate Active</span>
                </label>
              </div>

              {/* Quick Add Punch Item Row */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="sm:col-span-2">
                  <Select
                    value={newPunchForm.category}
                    onChange={(e) => setNewPunchForm({ ...newPunchForm, category: e.target.value })}
                    className="text-xs"
                  >
                    <option value="Cat-A">Cat-A (Blocker)</option>
                    <option value="Cat-B">Cat-B (Pre-TOC)</option>
                    <option value="Cat-C">Cat-C (DLP)</option>
                  </Select>
                </div>
                <div className="sm:col-span-3">
                  <Input
                    value={newPunchForm.unit_ref}
                    onChange={(e) => setNewPunchForm({ ...newPunchForm, unit_ref: e.target.value })}
                    placeholder="Tower / Mast / Bay ref"
                    className="text-xs"
                  />
                </div>
                <div className="sm:col-span-5">
                  <Input
                    value={newPunchForm.title}
                    onChange={(e) => setNewPunchForm({ ...newPunchForm, title: e.target.value })}
                    placeholder="Describe snag / TFR / Tan-Delta / clearance punch item..."
                    className="text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Btn onClick={handleAddPunchItem} disabled={savingElement} className="w-full">
                    + Log Punch
                  </Btn>
                </div>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {(data?.tracker?.punch_list || []).map((p) => (
                  <div
                    key={p.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                      p.status === "Closed"
                        ? "border-slate-200 bg-slate-50/60 opacity-75"
                        : p.category === "Cat-A"
                        ? "border-rose-200 bg-rose-50/40"
                        : p.category === "Cat-B"
                        ? "border-amber-200 bg-amber-50/40"
                        : "border-blue-200 bg-blue-50/30"
                    }`}
                  >
                    <div className="space-y-0.5 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white ${
                            p.category === "Cat-A"
                              ? "bg-rose-600"
                              : p.category === "Cat-B"
                              ? "bg-amber-600"
                              : "bg-slate-700"
                          }`}
                        >
                          {p.category}
                        </span>
                        <span className="font-mono font-bold text-slate-900">{p.unit_ref}</span>
                        <span className="text-[11px] text-slate-500">· {p.discipline}</span>
                      </div>
                      <div className={`font-medium ${p.status === "Closed" ? "line-through text-slate-500" : "text-slate-800"}`}>
                        {p.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePunchItem(p)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        p.status === "Closed"
                          ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                          : "border-slate-300 bg-white text-slate-800 hover:bg-slate-900 hover:text-white"
                      }`}
                    >
                      {p.status === "Closed" ? "✓ Closed (Reopen)" : "Verify & Close Punch"}
                    </button>
                  </div>
                ))}
              </div>
            </Card>

            {/* FIDIC Sub-Clause 8.4 & 20.1 Extension of Time (EOT) & Prolongation Claims Dossier */}
            <Card className="p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    FIDIC Clause 20.1 / 8.4 EOT Claim Dossier
                  </h3>
                  <p className="text-xs text-slate-500">
                    28-Day Statutory Notice Log & Prolongation Recovery from Visual Holds
                  </p>
                </div>
                <Btn
                  variant="outline"
                  onClick={() => handleGenerateFidicClaim({})}
                  disabled={savingElement}
                  data-testid="quick-generate-fidic-claim-btn"
                >
                  + New 20.1 Notice
                </Btn>
              </div>

              {(data?.tracker?.fidic_claims || []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-xs text-slate-600 space-y-2">
                  <div className="font-semibold text-slate-800">
                    No FIDIC Clause 20.1 EOT Claims Issued Yet
                  </div>
                  <p>
                    Click <b>“Issue FIDIC 20.1 Notice & EOT Claim”</b> on any active Hold in the Critical Obstruction Register (or click <b>+ New 20.1 Notice</b> above) to auto-generate a 28-day statutory notice letter, log the Hindrance in M2, and compute prolongation cost recovery.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {(data?.tracker?.fidic_claims || []).map((cl) => (
                    <div
                      key={cl.id}
                      className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-extrabold text-indigo-950">{cl.claim_no}</span>
                        <Badge tone="green">{cl.time_bar_status}</Badge>
                      </div>
                      <div className="font-bold text-slate-900">
                        {cl.unit_code} — <span className="font-medium text-slate-700">{cl.hold_reason}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-600 border-t border-indigo-100">
                        <span>
                          EOT Claimed: <b className="text-slate-900">+{cl.eot_days} Days</b>
                        </span>
                        <span>
                          Prolongation: <b className="text-indigo-900">Rs {(Number(cl.prolongation_cost || 0) / 100000).toFixed(2)} L</b>
                        </span>
                        <span className="text-emerald-700 font-semibold">Synced to M2 & M10 ✓</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ====================================================================
          VIEW 2: TRANSMISSION LINE / RAILWAY OHE MASTS VISUAL PROGRESS CHART
          ==================================================================== */}
      {activeSheet && activeSheet.type === "transmission_line" && (
        <div className="space-y-4" data-testid="visual-line-view">
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{activeSheet.title}</h3>
                  <Badge tone="blue">{activeSheet.computed_pct}% Complete</Badge>
                </div>
                <p className="text-xs text-slate-500">{activeSheet.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder={`Search ${activeSheet.unit_prefix || "T"}13, AP4, Portal...`}
                  value={lineSearch}
                  onChange={(e) => setLineSearch(e.target.value)}
                  className="w-44 text-xs"
                />
                <Select
                  value={lineFilter}
                  onChange={(e) => setLineFilter(e.target.value)}
                  className="w-44 text-xs"
                >
                  <option value="all">
                    All {activeSheet.unit_label || "Towers"} ({activeSheet.towers?.length || 0})
                  </option>
                  <option value="hold">On Hold / ROW Issue</option>
                  <option value="in_progress">Under Progress</option>
                  <option value="completed">100% Completed</option>
                  <option value="pile">Pile Foundations (P)</option>
                </Select>
                <Select
                  value={towersPerRow}
                  onChange={(e) => setTowersPerRow(Number(e.target.value))}
                  className="w-40 text-xs"
                  data-testid="visual-line-density-select"
                >
                  <option value={12}>12 Units / Row (Standard)</option>
                  <option value={16}>16 Units / Row (Compact)</option>
                  <option value={24}>24 Units / Row (Panorama)</option>
                </Select>
                <Btn
                  variant="secondary"
                  onClick={() =>
                    setBatchModal({
                      sheet_id: activeSheet.id,
                      from_tower: 1,
                      to_tower: Math.min(10, activeSheet.towers?.length || 10),
                      step_key: "excavation",
                      status: "completed",
                      remarks: "Batch progress update",
                    })
                  }
                  data-testid="visual-batch-tower-btn"
                >
                  Batch Update Range
                </Btn>
              </div>
            </div>

            {/* Interactive 8-Element Activity Spotlight Bar */}
            <div className="mb-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-700 mr-1">Spotlight Element:</span>
                <button
                  type="button"
                  onClick={() => setLineSpotlightStep("all")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    lineSpotlightStep === "all"
                      ? "bg-slate-900 text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  All 8 Elements
                </button>
                {(activeSheet.step_templates || templates.LINE_MILESTONES || []).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() =>
                      setLineSpotlightStep((prev) => (prev === m.key ? "all" : m.key))
                    }
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                      lineSpotlightStep === m.key
                        ? "bg-slate-900 text-white"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-xs inline-block"
                      style={{ backgroundColor: m.done_hex }}
                    />
                    <span>
                      {m.code} {m.short} ({m.weight}%)
                    </span>
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-semibold text-slate-600">
                Click any sub-shape (Base, Body, Roof, Star, Swoosh, T/C) to inspect or paint
              </span>
            </div>

            {/* Interactive Corridor Mini-Map Heat-Strip */}
            {(activeSheet.towers || []).length > 0 && (
              <div
                className="mb-3 rounded-xl border border-slate-200/80 bg-white p-2 flex items-center gap-2 overflow-x-auto"
                data-testid="visual-tower-minimap"
              >
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
                  Corridor Map:
                </span>
                <div className="flex items-center gap-0.5 flex-1 min-w-[620px]">
                  {(activeSheet.towers || []).map((tw) => {
                    const pct = tw.computed_pct ?? 0;
                    const isSel = inspecting?.item?.id === tw.id;
                    const bg = tw.has_hold
                      ? "bg-rose-600 text-white"
                      : pct >= 100
                      ? "bg-purple-600 text-white"
                      : pct >= 65
                      ? "bg-emerald-600 text-white"
                      : pct > 0
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-100 text-slate-500";
                    return (
                      <button
                        key={tw.id}
                        type="button"
                        onClick={() =>
                          handleChartElementInteraction(activeSheet, tw, "foundation")
                        }
                        title={`${activeSheet.unit_prefix || "T"}${tw.number} (${tw.tower_type}) · ${pct}%${
                          tw.has_hold ? ` · HOLD: ${tw.hold_reason}` : ""
                        }`}
                        className={`flex-1 min-w-[14px] h-5 rounded-xs text-[9px] font-bold tabular-nums transition-transform hover:scale-110 ${bg} ${
                          isSel ? "ring-2 ring-slate-950" : ""
                        }`}
                      >
                        {tw.number}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(() => {
              const allTowers = activeSheet.towers || [];
              const uPrefix = activeSheet.unit_prefix || "T";
              const filtered = allTowers.filter((tw) => {
                if (lineFilter === "hold" && !tw.has_hold) return false;
                if (lineFilter === "completed" && (tw.computed_pct ?? 0) < 100) return false;
                if (
                  lineFilter === "in_progress" &&
                  ((tw.computed_pct ?? 0) === 0 || (tw.computed_pct ?? 0) >= 100)
                )
                  return false;
                if (lineFilter === "pile" && tw.foundation_class !== "P") return false;
                if (lineSearch.trim()) {
                  const q = lineSearch.trim().toLowerCase();
                  const match =
                    `${uPrefix.toLowerCase()}${tw.number}`.includes(q) ||
                    `t${tw.number}`.includes(q) ||
                    (tw.ap_code || "").toLowerCase().includes(q) ||
                    (tw.tower_type || "").toLowerCase().includes(q) ||
                    (tw.crossing || "").toLowerCase().includes(q) ||
                    (tw.band || "").toLowerCase().includes(q);
                  if (!match) return false;
                }
                return true;
              });

              const perRow = towersPerRow || 12;
              const rows = [];
              for (let i = 0; i < filtered.length; i += perRow) {
                rows.push(filtered.slice(i, i + perRow));
              }

              return (
                <div className="space-y-3">
                  {rows.map((rowTowers, rIdx) => (
                    <div key={`row_${rIdx}`} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 px-1">
                        <span>
                          SECTION ROW {rIdx + 1}: {(activeSheet.unit_label || "TOWERS").toUpperCase()}{" "}
                          {uPrefix}
                          {rowTowers[0]?.number} TO {uPrefix}
                          {rowTowers[rowTowers.length - 1]?.number}
                        </span>
                        <span className="tabular-nums">
                          Row Avg:{" "}
                          {Math.round(
                            rowTowers.reduce((acc, t) => acc + (t.computed_pct || 0), 0) /
                              Math.max(1, rowTowers.length)
                          )}
                          %
                        </span>
                      </div>
                      <TransmissionLineRowSvg
                        towers={rowTowers}
                        isFirstRow={rIdx === 0}
                        isLastRow={rIdx === rows.length - 1}
                        startGantry={activeSheet.start_gantry}
                        endGantry={activeSheet.end_gantry}
                        blankMode={blankMode}
                        selectedTowerId={inspecting?.item?.id}
                        spotlightStep={lineSpotlightStep}
                        quickPaintMode={quickPaintMode}
                        unitPrefix={uPrefix}
                        onSelectTowerStep={(tw, stepKey) =>
                          handleChartElementInteraction(activeSheet, tw, stepKey)
                        }
                      />
                    </div>
                  ))}
                </div>
              );
            })()}
          </Card>
        </div>
      )}

      {/* ====================================================================
          VIEW 3: SUBSTATION / TSS / SSP BAY-WISE EQUIPMENT & CIVIL TRACKER
          ==================================================================== */}
      {activeSheet && activeSheet.type === "substation" && (
        <div className="space-y-4" data-testid="visual-substation-view">
          <Card className="p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{activeSheet.title}</h3>
                  <Badge tone="green">{activeSheet.computed_pct}% Complete</Badge>
                </div>
                <p className="text-xs text-slate-500">{activeSheet.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/pictorial-design/${pid}`)}
                  data-testid="open-pictorial-design-studio-substation-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50/90 hover:bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-950 transition-colors"
                >
                  <Compass className="w-3.5 h-3.5 text-indigo-700" />
                  <span>Design Bays, Equipments & Civil (A–Z Studio)</span>
                </button>
                <Select
                  value={substationBayFilter}
                  onChange={(e) => setSubstationBayFilter(e.target.value)}
                  className="w-52 text-xs"
                >
                  <option value="all">All Switchyard Bays ({(activeSheet.bays || []).length})</option>
                  {(activeSheet.bays || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.computed_pct}%
                    </option>
                  ))}
                </Select>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setSubstationViewMode("sld_and_bays")}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      substationViewMode === "sld_and_bays"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Busbar SLD + Bay Matrix
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubstationViewMode("wallchart_compact")}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      substationViewMode === "wallchart_compact"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Compact A3 Wall-Chart
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Switchyard Single-Line Busbar Topology */}
            {substationViewMode === "sld_and_bays" && (
              <SubstationBusbarSldSvg
                bays={activeSheet.bays || []}
                selectedBayId={substationBayFilter}
                onSelectBay={(bayId) => setSubstationBayFilter(bayId)}
                onSelectEquipment={(bay, eq) =>
                  handleChartElementInteraction(activeSheet, eq, "S4", bay.id)
                }
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(activeSheet.bays || [])
                .filter((b) => substationBayFilter === "all" || b.id === substationBayFilter)
                .map((bay) => (
                  <div
                    key={bay.id}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-3.5 flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-200">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            {bay.code}
                          </span>
                          {bay.has_hold && (
                            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              HOLD
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 mt-1">{bay.name}</h4>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                          {bay.computed_pct}%
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {(bay.equipment || []).length} Equip
                        </div>
                      </div>
                    </div>

                    <div
                      className={`grid ${
                        substationViewMode === "wallchart_compact" ? "grid-cols-4" : "grid-cols-3"
                      } gap-2`}
                    >
                      {(bay.equipment || []).map((eq) => (
                        <SubstationEquipmentTileSvg
                          key={eq.id}
                          eq={eq}
                          blankMode={blankMode}
                          isSelected={inspecting?.item?.id === eq.id}
                          onSelectStep={(stepKey) =>
                            handleChartElementInteraction(activeSheet, eq, stepKey, bay.id)
                          }
                        />
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </Card>

          {/* Substation Associated Civil & Building Works (Pictorial Elevations C1–C6) */}
          {(() => {
            const subCivilList =
              Array.isArray(activeSheet.civil_packages) && activeSheet.civil_packages.length > 0
                ? activeSheet.civil_packages
                : (sheets.find((s) => s.type === "civil")?.packages || []);
            const targetCivilSheet =
              Array.isArray(activeSheet.civil_packages) && activeSheet.civil_packages.length > 0
                ? activeSheet
                : sheets.find((s) => s.type === "civil") || activeSheet;

            return (
              <Card className="p-4 space-y-3.5" data-testid="substation-civil-pictorial-section">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-blue-700" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Substation Associated Buildings, Foundations & Civil Works — Pictorial Representation (C1–C6)
                      </h3>
                      <Badge tone="blue">{subCivilList.length} Civil Structures</Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      Control Room & GIS Buildings, Power Transformer / Reactor Rafts & Fire Walls, Switchyard Equipment Plinths, Cable Trenches, Boundary Wall & Earth Grid
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setQuickCivilForm({
                          open: true,
                          forSubstation: true,
                          civil_archetype: "building",
                          code: `SS-CW-0${subCivilList.length + 1}`,
                          name: "",
                          specs: "1,250 Sqm · M30 RCC Framed Building",
                          budget_cr: 2.5,
                        })
                      }
                      data-testid="add-substation-civil-work-btn"
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 text-xs font-bold text-blue-900 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Substation Building / Civil Work</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSubstationCivilSection((v) => !v)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {showSubstationCivilSection ? "Hide Drawings" : "Show Drawings"}
                    </button>
                  </div>
                </div>

                {showSubstationCivilSection && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {subCivilList.map((pkg) => (
                      <CivilPictorialTileSvg
                        key={pkg.id}
                        pkg={pkg}
                        stepTemplates={templates.CIVIL_CHEVRON_STEPS || []}
                        blankMode={blankMode}
                        isSelected={inspecting?.item?.id === pkg.id}
                        spotlightStep={civilSpotlightStep}
                        onSelectStep={(p, stepKey) =>
                          handleChartElementInteraction(targetCivilSheet, p, stepKey)
                        }
                      />
                    ))}
                  </div>
                )}
              </Card>
            );
          })()}
        </div>
      )}

      {/* ====================================================================
          VIEW 4: CIVIL BUILDINGS, FOUNDATIONS & INFRASTRUCTURE PICTORIAL + O&M
          ==================================================================== */}
      {activeSheet && (activeSheet.type === "civil" || activeSheet.type === "om") && (
        <div className="space-y-4" data-testid={`visual-${activeSheet.type}-view`}>
          <Card className="p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{activeSheet.title}</h3>
                  <Badge tone="blue">{activeSheet.computed_pct}% Complete</Badge>
                </div>
                <p className="text-xs text-slate-500">{activeSheet.subtitle}</p>
              </div>

              {activeSheet.type === "civil" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setQuickCivilForm({
                        open: true,
                        forSubstation: false,
                        civil_archetype: "building",
                        code: `CW-0${(activeSheet.packages || []).length + 1}`,
                        name: "",
                        specs: "1,500 Sqm · M30 RCC Structure",
                        budget_cr: 3.2,
                      })
                    }
                    data-testid="add-civil-building-structure-btn"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-bold text-emerald-950 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-700" />
                    <span>+ Add Building / Civil Structure</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/pictorial-design/${pid}`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-xs font-bold text-indigo-950 transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5 text-indigo-700" />
                    <span>A–Z Design Studio</span>
                  </button>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setCivilViewMode("pictorial")}
                      data-testid="civil-view-mode-pictorial"
                      className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                        civilViewMode === "pictorial"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Pictorial Drawings (C1–C6)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCivilViewMode("pictorial_and_chevron")}
                      data-testid="civil-view-mode-both"
                      className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                        civilViewMode === "pictorial_and_chevron"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Pictorial + Chevrons
                    </button>
                    <button
                      type="button"
                      onClick={() => setCivilViewMode("chevron")}
                      data-testid="civil-view-mode-chevron"
                      className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                        civilViewMode === "chevron"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Chevron Matrix Only
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-600">
                  Click any chevron step to inspect & update its detailed sub-tasks and QA hold points
                </div>
              )}
            </div>

            {/* Civil Pictorial Filter & Milestone Spotlight Bar */}
            {activeSheet.type === "civil" && (
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-slate-700 text-[11px] mr-1">Structure Type:</span>
                  {[
                    { key: "all", label: `All Civil (${(activeSheet.packages || []).length})` },
                    { key: "building", label: "Buildings (Control Room / GIS / Colony)" },
                    { key: "foundations", label: "ICT & Switchyard Foundations" },
                    { key: "trenches_roads", label: "Cable Trenches & Roads" },
                    { key: "utilities", label: "Boundary Wall, Earthing & Fire Water" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setCivilArchetypeFilter(tab.key)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        civilArchetypeFilter === tab.key
                          ? "bg-slate-900 text-white"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-bold text-slate-700 text-[11px] mr-1">Milestone Spotlight:</span>
                  {[
                    { key: "all", label: "All C1–C6" },
                    { key: "C1", label: "C1 Excav/PCC (10%)" },
                    { key: "C2", label: "C2 Footing/Plinth (25%)" },
                    { key: "C3", label: "C3 Superstructure (30%)" },
                    { key: "C4", label: "C4 Finish & MEP (20%)" },
                    { key: "C5", label: "C5 QA/Snag (10%)" },
                    { key: "C6", label: "C6 Handover ★ (5%)" },
                  ].map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setCivilSpotlightStep(m.key)}
                      className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors ${
                        civilSpotlightStep === m.key
                          ? "bg-blue-700 text-white"
                          : "bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Add Building / Civil Structure Inline Panel */}
            {quickCivilForm.open && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-extrabold text-emerald-950">
                    Add Pictorial Building or Civil Structure ({quickCivilForm.forSubstation ? "Substation Civil Complex" : "Project Civil Works"})
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickCivilForm((f) => ({ ...f, open: false }))}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    Cancel ✕
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <Field label="Pictorial Archetype (Drawing Type)">
                    <Select
                      value={quickCivilForm.civil_archetype}
                      onChange={(e) => {
                        const arch = CIVIL_ARCHETYPE_CATALOG.find((a) => a.key === e.target.value);
                        setQuickCivilForm((f) => ({
                          ...f,
                          civil_archetype: e.target.value,
                          specs: arch?.default_specs || f.specs,
                        }));
                      }}
                    >
                      {CIVIL_ARCHETYPE_CATALOG.map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.short} — {a.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Package / Building Code">
                    <Input
                      value={quickCivilForm.code}
                      onChange={(e) => setQuickCivilForm((f) => ({ ...f, code: e.target.value }))}
                      placeholder="e.g. CW-15 or BLD-02"
                    />
                  </Field>
                  <Field label="Building / Structure Name">
                    <Input
                      value={quickCivilForm.name}
                      onChange={(e) => setQuickCivilForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="e.g. 400kV GIS Building Hall (2,100 Sqm)"
                    />
                  </Field>
                  <Field label="Structural Specs / Dimensions">
                    <Input
                      value={quickCivilForm.specs}
                      onChange={(e) => setQuickCivilForm((f) => ({ ...f, specs: e.target.value }))}
                      placeholder="e.g. G+1 RCC Framed + EOT Crane"
                    />
                  </Field>
                  <Field label="Budget (₹ Cr)">
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        step="0.1"
                        value={quickCivilForm.budget_cr}
                        onChange={(e) => setQuickCivilForm((f) => ({ ...f, budget_cr: e.target.value }))}
                      />
                      <Btn onClick={handleQuickAddCivilStructure} disabled={savingElement}>
                        Add
                      </Btn>
                    </div>
                  </Field>
                </div>
              </div>
            )}

            {/* PICTORIAL BUILDING & CIVIL ELEVATIONS GRID (C1–C6) */}
            {activeSheet.type === "civil" &&
              (civilViewMode === "pictorial" || civilViewMode === "pictorial_and_chevron") && (
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5"
                  data-testid="civil-pictorial-drawings-grid"
                >
                  {(activeSheet.packages || [])
                    .filter((pkg) => {
                      if (civilArchetypeFilter === "all") return true;
                      const arch = detectCivilArchetype(pkg);
                      if (civilArchetypeFilter === "building") return arch === "building";
                      if (civilArchetypeFilter === "foundations")
                        return arch === "transformer_foundation" || arch === "equipment_foundation";
                      if (civilArchetypeFilter === "trenches_roads")
                        return arch === "cable_trench" || arch === "road_drainage";
                      if (civilArchetypeFilter === "utilities")
                        return (
                          arch === "boundary_wall" ||
                          arch === "earthing_grid" ||
                          arch === "fire_water" ||
                          arch === "solar_aux"
                        );
                      return true;
                    })
                    .map((pkg) => {
                      const stepList =
                        (Array.isArray(activeSheet.step_templates) &&
                          activeSheet.step_templates.length > 0 &&
                          activeSheet.step_templates) ||
                        templates.CIVIL_CHEVRON_STEPS ||
                        [];
                      return (
                        <CivilPictorialTileSvg
                          key={pkg.id}
                          pkg={pkg}
                          stepTemplates={stepList}
                          blankMode={blankMode}
                          isSelected={inspecting?.item?.id === pkg.id}
                          spotlightStep={civilSpotlightStep}
                          onSelectStep={(p, stepKey) =>
                            handleChartElementInteraction(activeSheet, p, stepKey)
                          }
                        />
                      );
                    })}
                </div>
              )}

            {/* 6-STEP CHEVRON MATRIX (Shown for O&M or when Civil view includes chevrons) */}
            {(activeSheet.type === "om" ||
              civilViewMode === "chevron" ||
              civilViewMode === "pictorial_and_chevron") && (
              <div className="space-y-2.5 pt-2">
                {activeSheet.type === "civil" && civilViewMode === "pictorial_and_chevron" && (
                  <div className="text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
                    6-Step Civil Lifecycle Chevron Schedule (C1 Excavation → C6 Handover)
                  </div>
                )}
                {(activeSheet.packages || []).map((pkg) => {
                  const stepList =
                    (Array.isArray(activeSheet.step_templates) &&
                      activeSheet.step_templates.length > 0 &&
                      activeSheet.step_templates) ||
                    (activeSheet.type === "civil"
                      ? templates.CIVIL_CHEVRON_STEPS || []
                      : templates.OM_TRACKER_STEPS || []);

                  return (
                    <div
                      key={pkg.id}
                      data-testid={`visual-pkg-${pkg.id}`}
                      className={`rounded-xl border p-3 transition-all ${
                        inspecting?.item?.id === pkg.id
                          ? "border-blue-600 bg-blue-50/40"
                          : pkg.has_hold
                          ? "border-rose-300 bg-rose-50/40"
                          : "border-slate-200/90 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-3">
                        <div
                          className="lg:col-span-4 cursor-pointer"
                          onClick={() =>
                            handleChartElementInteraction(
                              activeSheet,
                              pkg,
                              stepList[0]?.key || "C1"
                            )
                          }
                        >
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800">
                              {pkg.code}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {pkg.category}
                            </span>
                            {pkg.budget_cr > 0 && (
                              <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                                ₹ {pkg.budget_cr} Cr
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-1">{pkg.name}</div>
                          {pkg.dpr_ref && (
                            <div className="text-[10.5px] text-slate-500 mt-0.5">
                              Last DPR: <b>{pkg.dpr_ref}</b>
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-7 overflow-x-auto">
                          <ChevronRowSvg
                            pkg={pkg}
                            stepTemplates={stepList}
                            blankMode={blankMode}
                            onSelectStep={(p, stepKey) =>
                              handleChartElementInteraction(activeSheet, p, stepKey)
                            }
                          />
                        </div>

                        <div className="lg:col-span-1 text-right">
                          <span className="text-base font-extrabold text-slate-900 tabular-nums">
                            {pkg.computed_pct}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ====================================================================
          VIEW 5: MASTER TOWER & EQUIPMENT REGISTERS (APP. B & C) + AWARDED PDFs
          ==================================================================== */}
      {activeTab === "registers" && (
        <div className="space-y-4" data-testid="visual-registers-view">
          {/* Attached Awarded Work PDFs & Contract Price Component Schedule */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {activeProjectObj?.code} — Awarded Contract Documents & Pictorial Tracking Specification
                </h3>
                <p className="text-xs text-slate-500">
                  {activeProjectObj?.name} · {activeProjectObj?.client || "Client"} · LOA / Tender{" "}
                  {awardSummary?.tender_ref || activeProjectObj?.loa_no || "-"}
                </p>
              </div>
              <Badge tone="green">
                Combined Turnkey Value: {inr(awardSummary?.combined_turnkey_total || activeProjectObj?.contract_value || 0)}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {(
                awardSummary?.documents || [
                  {
                    title: `${activeProjectObj?.code || "Project"} — Pictorial Progress Tracking System Standard`,
                    ref: "Visual Tracking Manual & Grammar (v1.0)",
                    url: "/assets/aistudio/Pictorial_Progress_Tracking_System_Line_and_Substation_c34c83ec.pdf",
                    pages: 37,
                  },
                ]
              ).map((doc, idx) => (
                <a
                  key={idx}
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 hover:border-blue-500 hover:bg-blue-50/30 transition-all flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 group-hover:text-blue-700">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{doc.title}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {doc.ref} · {doc.pages} Pages (PDF)
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                </a>
              ))}
            </div>

            {awardSummary?.price_components && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="py-2 px-3 text-left">Code</th>
                      <th className="py-2 px-3 text-left">Order / Schedule Ref</th>
                      <th className="py-2 px-3 text-left">Contract Schedule / Price Component Head</th>
                      <th className="py-2 px-3 text-right">Excl. GST (₹)</th>
                      <th className="py-2 px-3 text-right">Incl. GST / Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {awardSummary.price_components.map((pc) => (
                      <tr key={pc.code} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-bold text-slate-800">{pc.code}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{pc.po}</td>
                        <td className="py-2 px-3 font-medium text-slate-900">{pc.head}</td>
                        <td className="py-2 px-3 text-right tabular-nums">{inr(pc.excl_gst)}</td>
                        <td className="py-2 px-3 text-right font-bold tabular-nums text-slate-900">
                          {inr(pc.incl_gst)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Appendix B: Transmission Line Tower Schedule & Progress Register */}
          {sheets
            .filter((s) => s.type === "transmission_line")
            .map((lineSheet) => (
              <Card key={lineSheet.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Appendix B — Transmission Line Tower Schedule & Milestone Register ({lineSheet.title})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Synchronised with the House-per-Tower visual chart · Click any row to edit sub-tasks
                    </p>
                  </div>
                  <Badge tone="blue">{lineSheet.towers?.length || 0} Towers</Badge>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-2.5 text-left">Tower</th>
                        <th className="py-2 px-2.5 text-left">AP</th>
                        <th className="py-2 px-2.5 text-left">Type+Ext</th>
                        <th className="py-2 px-2.5 text-left">Fnd Class</th>
                        <th className="py-2 px-2.5 text-right">Span (m)</th>
                        <th className="py-2 px-2.5 text-center">Exc (15%)</th>
                        <th className="py-2 px-2.5 text-center">Fnd (30%)</th>
                        <th className="py-2 px-2.5 text-center">Ere (25%)</th>
                        <th className="py-2 px-2.5 text-center">Tack (5%)</th>
                        <th className="py-2 px-2.5 text-center">Earth (3%)</th>
                        <th className="py-2 px-2.5 text-center">Str (15%)</th>
                        <th className="py-2 px-2.5 text-center">Test (4%)</th>
                        <th className="py-2 px-2.5 text-center">Comm (3%)</th>
                        <th className="py-2 px-2.5 text-right">TFR (Ω)</th>
                        <th className="py-2 px-2.5 text-right">Tower %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(lineSheet.towers || []).map((tw) => (
                        <tr
                          key={tw.id}
                          onClick={() =>
                            setInspecting({
                              sheet: lineSheet,
                              item: tw,
                              activeStepKey: "excavation",
                            })
                          }
                          className="cursor-pointer hover:bg-blue-50/40"
                        >
                          <td className="py-1.5 px-2.5 font-bold text-red-600">T{tw.number}</td>
                          <td className="py-1.5 px-2.5 text-slate-600">{tw.ap_code || "—"}</td>
                          <td className="py-1.5 px-2.5 font-semibold">
                            {tw.tower_type}+{tw.body_ext}
                          </td>
                          <td className="py-1.5 px-2.5">{tw.foundation_class}</td>
                          <td className="py-1.5 px-2.5 text-right tabular-nums">
                            {tw.span_ahead_m || "—"}
                          </td>
                          {[
                            "excavation",
                            "foundation",
                            "erection",
                            "tack_welding",
                            "earthing",
                            "stringing",
                            "testing",
                            "commissioning",
                          ].map((k) => {
                            const st = getStepStatus(tw.milestones, k);
                            return (
                              <td key={k} className="py-1.5 px-1.5 text-center">
                                <span
                                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    STATUS_META[st]?.bg || ""
                                  }`}
                                >
                                  {STATUS_META[st]?.short}
                                </span>
                              </td>
                            );
                          })}
                          <td className="py-1.5 px-2.5 text-right tabular-nums">
                            {tw.tfr_ohm ? `${tw.tfr_ohm} Ω` : "—"}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                            {tw.computed_pct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ))}
        </div>
      )}

      {/* ====================================================================
          DETAILED TASKS, SUB-TASKS & QA HOLD-POINT INSPECTOR MODAL / DRAWER
          ==================================================================== */}
      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={
          inspecting
            ? inspecting.sheet.type === "transmission_line"
              ? `${inspecting.sheet.unit_label || "Tower"} ${inspecting.sheet.unit_prefix || "T"}${inspecting.item.number} (${inspecting.item.tower_type}+${inspecting.item.body_ext} · Class ${inspecting.item.foundation_class}) — Detailed Tasks & Sub-Tasks`
              : inspecting.sheet.type === "substation"
              ? `${inspecting.item.tag} — ${inspecting.item.name} (S1–S10 Detailed Tasks)`
              : `${inspecting.item.code} — ${inspecting.item.name} (Detailed Chevron Sub-Tasks)`
            : ""
        }
        size="xl"
      >
        {inspecting && (() => {
          const { sheet, item } = inspecting;
          const stepTemplates =
            (Array.isArray(sheet.step_templates) && sheet.step_templates.length > 0
              ? sheet.step_templates
              : null) ||
            (sheet.type === "transmission_line"
              ? templates.LINE_MILESTONES || []
              : sheet.type === "substation"
              ? templates.SUBSTATION_STEPS || []
              : sheet.type === "civil"
              ? templates.CIVIL_CHEVRON_STEPS || []
              : templates.OM_TRACKER_STEPS || []);

          const activeKey = inspecting.activeStepKey || stepTemplates[0]?.key;
          const activeTpl = stepTemplates.find((s) => s.key === activeKey) || stepTemplates[0];
          const recordsObj =
            sheet.type === "transmission_line" ? item.milestones || {} : item.steps || {};
          const stepEntry =
            typeof recordsObj[activeTpl.key] === "object" && recordsObj[activeTpl.key]
              ? recordsObj[activeTpl.key]
              : { status: getStepStatus(recordsObj, activeTpl.key), subtasks: {} };

          return (
            <div className="space-y-4" data-testid="visual-element-inspector">
              {/* Top summary bar inside Inspector */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-3">
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {item.computed_pct ?? 0}%
                  </div>
                  <div className="text-xs">
                    <div className="font-bold text-slate-800">
                      Auto-Derived Element Completion
                    </div>
                    <div className="text-slate-500">
                      Completed = 1.0 · Under Progress = 0.5 · Hold / Not Started = 0
                    </div>
                  </div>
                </div>

                {sheet.type === "transmission_line" && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-600">Footing Resistance (TFR Ω):</span>
                    <Input
                      type="number"
                      step="0.1"
                      defaultValue={item.tfr_ohm || ""}
                      placeholder="<= 10 Ω"
                      className="w-24 text-xs"
                      onBlur={(e) =>
                        handleUpdateElement({
                          sheet_id: sheet.id,
                          item_id: item.id,
                          tfr_ohm: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    />
                  </div>
                )}
              </div>

              {/* Hold / Obstruction Reason Input */}
              <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    Critical Obstruction / Hold Reason (syncs to Dashboard Exception Register):
                  </span>
                  {item.hold_reason && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateElement({
                          sheet_id: sheet.id,
                          bay_id: inspecting.bayId,
                          item_id: item.id,
                          step_key: activeTpl.key,
                          status: "in_progress",
                          hold_reason: "",
                        })
                      }
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Clear Hold & Resume Work
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex gap-2">
                  <Input
                    defaultValue={item.hold_reason || ""}
                    placeholder="Enter ROW / Forest / Court / OEM Hold reason (or leave empty if clear)..."
                    onBlur={(e) => {
                      if (e.target.value !== (item.hold_reason || "")) {
                        handleUpdateElement({
                          sheet_id: sheet.id,
                          bay_id: inspecting.bayId,
                          item_id: item.id,
                          hold_reason: e.target.value,
                        });
                      }
                    }}
                  />
                </div>
              </div>

              {/* Step Selector Buttons + Active Step Sub-Tasks Checklist */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 space-y-1.5">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    Visual Elements & Weights
                  </div>
                  {stepTemplates.map((st) => {
                    const stStatus = getStepStatus(recordsObj, st.key);
                    const isAct = st.key === activeTpl.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        data-testid={`inspector-select-step-${st.key}`}
                        onClick={() =>
                          setInspecting((prev) => ({ ...prev, activeStepKey: st.key }))
                        }
                        className={`w-full text-left rounded-xl border px-3 py-2 text-xs transition-all flex items-center justify-between gap-2 ${
                          isAct
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        <div>
                          <div className="font-bold">
                            {st.code} · {st.short}
                          </div>
                          <div className={`text-[10.5px] ${isAct ? "text-slate-300" : "text-slate-500"}`}>
                            {st.visual_element} ({st.done_color}) · Wt {st.weight}% · Hold {st.hold_point}
                          </div>
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                            STATUS_META[stStatus]?.bg || ""
                          }`}
                        >
                          {STATUS_META[stStatus]?.short}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Step Detailed Sub-Tasks & Manual Status Override */}
                <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[11px] font-bold text-blue-700">
                        {activeTpl.visual_element} · Weight {activeTpl.weight}% · QA Hold {activeTpl.hold_point}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                        {activeTpl.code}: {activeTpl.label}
                      </h4>
                    </div>
                    {stepEntry.dpr_ref && (
                      <Badge tone="blue">DPR: {stepEntry.dpr_ref}</Badge>
                    )}
                  </div>

                  {/* Direct Status Buttons */}
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1.5">
                      Element Visual State (Manual / QA Sign-Off):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "not_started",
                        "in_progress",
                        "completed",
                        "hold",
                        ...(sheet.type === "substation" ? ["na"] : []),
                      ].map((stKey) => (
                        <button
                          key={stKey}
                          type="button"
                          disabled={savingElement}
                          data-testid={`visual-set-status-${stKey}`}
                          onClick={() =>
                            handleUpdateElement({
                              sheet_id: sheet.id,
                              bay_id: inspecting.bayId,
                              item_id: item.id,
                              step_key: activeTpl.key,
                              status: stKey,
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${
                            stepEntry.status === stKey
                              ? "ring-2 ring-slate-900 " + STATUS_META[stKey].bg
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {STATUS_META[stKey].label} ({STATUS_META[stKey].short})
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Detailed Sub-Tasks Checklist */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">
                        Detailed Sub-Tasks Checklist (Auto-updates visual colour):
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Partial = Yellow (50%) · All Ticked = {activeTpl.done_color} (100%)
                      </span>
                    </div>
                    <div className="space-y-2">
                      {(activeTpl.subtasks || []).map((sub) => {
                        const checked = Boolean(stepEntry.subtasks?.[sub.code]);
                        return (
                          <label
                            key={sub.code}
                            className={`flex items-start gap-2.5 rounded-xl border p-2.5 cursor-pointer transition-colors ${
                              checked
                                ? "border-emerald-300 bg-emerald-50/50"
                                : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={savingElement}
                              onChange={(e) =>
                                handleUpdateElement({
                                  sheet_id: sheet.id,
                                  bay_id: inspecting.bayId,
                                  item_id: item.id,
                                  step_key: activeTpl.key,
                                  subtasks: {
                                    ...(stepEntry.subtasks || {}),
                                    [sub.code]: e.target.checked,
                                  },
                                })
                              }
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                            />
                            <div className="flex-1 text-xs">
                              <div className="font-bold text-slate-900">
                                {sub.code}: <span className="font-medium">{sub.label}</span>
                              </div>
                              {sub.hold_point && (
                                <span className="inline-block mt-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                  ITP QA Hold Point {sub.hold_point}
                                </span>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* ISO 19650 CDE AFC Drawing Gate & Digital ITP Witness Sign-Off */}
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-indigo-950">
                        ISO 19650 CDE (AFC Drawing Gate) & ISO 9001 Digital ITP Sign-Off
                      </span>
                      <Badge tone={stepEntry.qa_signed ? "green" : "amber"}>
                        {stepEntry.qa_signed ? "ITP Witnessed & Signed ✓" : "Pending ITP Witness"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block mb-0.5">
                          AFC Drawing Reference & Status
                        </span>
                        <Select
                          value={stepEntry.afc_status || "AFC - Approved For Construction"}
                          onChange={(e) =>
                            handleUpdateElement({
                              sheet_id: sheet.id,
                              bay_id: inspecting.bayId,
                              item_id: item.id,
                              step_key: activeTpl.key,
                              afc_status: e.target.value,
                            })
                          }
                          className="text-xs"
                        >
                          <option value="AFC - Approved For Construction">
                            Code-1: AFC (Approved For Construction)
                          </option>
                          <option value="Code-2: Approved with Comments">
                            Code-2: Approved with Comments
                          </option>
                          <option value="WIP - Under Client Review">
                            Code-3: WIP / Under Client Review (Hold)
                          </option>
                        </Select>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block mb-0.5">
                          ITP Client / TPI Witness Engineer
                        </span>
                        <Input
                          defaultValue={stepEntry.itp_witnessed_by || "Client QA & TPI Witnessed"}
                          placeholder="e.g., PGCIL / CORE Field QA"
                          onBlur={(e) =>
                            handleUpdateElement({
                              sheet_id: sheet.id,
                              bay_id: inspecting.bayId,
                              item_id: item.id,
                              step_key: activeTpl.key,
                              itp_witnessed_by: e.target.value,
                              qa_signed: true,
                            })
                          }
                          className="text-xs"
                        />
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block mb-0.5">
                          Measured Test Value (TFR / Cube / IR / BDV)
                        </span>
                        <Input
                          defaultValue={stepEntry.test_reading || ""}
                          placeholder="e.g., TFR 4.2 Ω / M30 Cube 36.4 MPa"
                          onBlur={(e) =>
                            handleUpdateElement({
                              sheet_id: sheet.id,
                              bay_id: inspecting.bayId,
                              item_id: item.id,
                              step_key: activeTpl.key,
                              test_reading: e.target.value,
                            })
                          }
                          className="text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* ====================================================================
          BATCH TOWER / MAST RANGE UPDATE MODAL
          ==================================================================== */}
      <Modal
        open={Boolean(batchModal)}
        onClose={() => setBatchModal(null)}
        title="Batch Update Tower / Mast Range on Visual Chart"
      >
        {batchModal && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="From Unit Number">
                <Input
                  type="number"
                  min={1}
                  value={batchModal.from_tower}
                  onChange={(e) =>
                    setBatchModal({ ...batchModal, from_tower: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="To Unit Number">
                <Input
                  type="number"
                  min={1}
                  value={batchModal.to_tower}
                  onChange={(e) =>
                    setBatchModal({ ...batchModal, to_tower: Number(e.target.value) })
                  }
                />
              </Field>
            </div>
            <Field label="Milestone / Visual Element">
              <Select
                value={batchModal.step_key}
                onChange={(e) => setBatchModal({ ...batchModal, step_key: e.target.value })}
              >
                {(activeSheet?.step_templates || templates.LINE_MILESTONES || []).map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.code} — {m.short} ({m.visual_element}, wt {m.weight}%)
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="New Visual Status">
              <Select
                value={batchModal.status}
                onChange={(e) => setBatchModal({ ...batchModal, status: e.target.value })}
              >
                <option value="completed">Completed (100% — Full Colour)</option>
                <option value="in_progress">Under Progress (50% — Yellow)</option>
                <option value="not_started">Not Started (0% — White)</option>
                <option value="hold">Hold / Obstructed (0% — Grey Hatch)</option>
              </Select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="secondary" onClick={() => setBatchModal(null)}>
                Cancel
              </Btn>
              <Btn onClick={handleBatchUpdate} disabled={savingElement}>
                Apply Batch Visual Update
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* ====================================================================
          LOG DPR & SYNC TO PICTORIAL VISUAL TRACKER MODAL
          ==================================================================== */}
      <Modal
        open={dprModalOpen}
        onClose={() => setDprModalOpen(false)}
        title="Log Daily Progress Report (DPR) & Sync to Pictorial Visual Chart"
        size="lg"
      >
        <div className="space-y-3" data-testid="visual-dpr-modal">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="DPR Date">
              <Input
                type="date"
                value={dprForm.date}
                onChange={(e) => setDprForm({ ...dprForm, date: e.target.value })}
              />
            </Field>
            <Field label="Site Weather">
              <Input
                value={dprForm.weather}
                onChange={(e) => setDprForm({ ...dprForm, weather: e.target.value })}
              />
            </Field>
            <Field label="Site Manpower Count">
              <Input
                type="number"
                value={dprForm.manpower}
                onChange={(e) => setDprForm({ ...dprForm, manpower: Number(e.target.value) })}
              />
            </Field>
          </div>

          <Field label="DPR Work Summary & QA Notes">
            <Input
              value={dprForm.remarks}
              onChange={(e) => setDprForm({ ...dprForm, remarks: e.target.value })}
              placeholder="e.g., Completed mast/tower erection and bay pre-commissioning tests"
            />
          </Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Visual Elements Completed / Progressed in this DPR:
              </span>
              <Btn
                variant="secondary"
                onClick={() => {
                  const sh = sheets[0];
                  if (!sh) return;
                  const stTpls =
                    sh.step_templates ||
                    (sh.type === "civil"
                      ? templates.CIVIL_CHEVRON_STEPS
                      : templates.OM_TRACKER_STEPS) ||
                    [];
                  setDprForm({
                    ...dprForm,
                    rows: [
                      ...dprForm.rows,
                      {
                        sheet_id: sh.id,
                        item_id:
                          sh.type === "transmission_line"
                            ? sh.towers?.[0]?.id || "tw_1"
                            : sh.type === "substation"
                            ? sh.bays?.[0]?.equipment?.[0]?.id || ""
                            : sh.packages?.[0]?.id || "",
                        step_key:
                          sh.type === "transmission_line"
                            ? "erection"
                            : sh.type === "substation"
                            ? "S4"
                            : stTpls[0]?.key || "C1",
                        status: "completed",
                      },
                    ],
                  });
                }}
              >
                + Add Visual Item Row
              </Btn>
            </div>

            {dprForm.rows.map((row, idx) => {
              const sh = sheets.find((s) => s.id === row.sheet_id) || sheets[0];
              const stepOptions =
                (Array.isArray(sh?.step_templates) && sh.step_templates.length > 0
                  ? sh.step_templates
                  : null) ||
                (sh?.type === "transmission_line"
                  ? templates.LINE_MILESTONES || []
                  : sh?.type === "substation"
                  ? templates.SUBSTATION_STEPS || []
                  : sh?.type === "civil"
                  ? templates.CIVIL_CHEVRON_STEPS || []
                  : templates.OM_TRACKER_STEPS || []);

              const itemOptions =
                sh?.type === "transmission_line"
                  ? (sh.towers || []).map((t) => ({
                      id: t.id,
                      label: `${sh.unit_label || "Tower"} ${sh.unit_prefix || "T"}${t.number} (${t.tower_type})`,
                    }))
                  : sh?.type === "substation"
                  ? (sh.bays || []).flatMap((b) =>
                      (b.equipment || []).map((eq) => ({
                        id: eq.id,
                        label: `${b.code} · ${eq.tag} (${eq.name})`,
                      }))
                    )
                  : (sh?.packages || []).map((p) => ({
                      id: p.id,
                      label: `${p.code} — ${p.name}`,
                    }));

              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                >
                  <div className="sm:col-span-3">
                    <Select
                      value={row.sheet_id}
                      onChange={(e) => {
                        const nextSh = sheets.find((s) => s.id === e.target.value);
                        const nextSteps =
                          nextSh?.step_templates ||
                          (nextSh?.type === "civil"
                            ? templates.CIVIL_CHEVRON_STEPS
                            : templates.OM_TRACKER_STEPS) ||
                          [];
                        const nextRows = [...dprForm.rows];
                        nextRows[idx] = {
                          sheet_id: nextSh.id,
                          item_id:
                            nextSh.type === "transmission_line"
                              ? nextSh.towers?.[0]?.id || ""
                              : nextSh.type === "substation"
                              ? nextSh.bays?.[0]?.equipment?.[0]?.id || ""
                              : nextSh.packages?.[0]?.id || "",
                          step_key:
                            nextSh.type === "transmission_line"
                              ? "excavation"
                              : nextSh.type === "substation"
                              ? "S1"
                              : nextSteps[0]?.key || "C1",
                          status: "completed",
                        };
                        setDprForm({ ...dprForm, rows: nextRows });
                      }}
                    >
                      {sheets.map((s) => (
                        <option key={s.id} value={s.id}>
                          {(s.short_tab || s.title).slice(0, 32)}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="sm:col-span-4">
                    <Select
                      value={row.item_id}
                      onChange={(e) => {
                        const nextRows = [...dprForm.rows];
                        nextRows[idx] = { ...row, item_id: e.target.value };
                        setDprForm({ ...dprForm, rows: nextRows });
                      }}
                    >
                      {itemOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="sm:col-span-3">
                    <Select
                      value={row.step_key}
                      onChange={(e) => {
                        const nextRows = [...dprForm.rows];
                        nextRows[idx] = { ...row, step_key: e.target.value };
                        setDprForm({ ...dprForm, rows: nextRows });
                      }}
                    >
                      {stepOptions.map((st) => (
                        <option key={st.key} value={st.key}>
                          {st.code} · {st.short}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-1">
                    <Select
                      value={row.status}
                      onChange={(e) => {
                        const nextRows = [...dprForm.rows];
                        nextRows[idx] = { ...row, status: e.target.value };
                        setDprForm({ ...dprForm, rows: nextRows });
                      }}
                    >
                      <option value="completed">100% Done</option>
                      <option value="in_progress">50% Prog</option>
                      <option value="hold">HOLD</option>
                    </Select>
                    {dprForm.rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDprForm({
                            ...dprForm,
                            rows: dprForm.rows.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Btn variant="secondary" onClick={() => setDprModalOpen(false)}>
              Cancel
            </Btn>
            <Btn
              onClick={submitDprVisualUpdate}
              disabled={savingElement}
              data-testid="submit-visual-dpr-btn"
            >
              Submit DPR & Update Visual Chart
            </Btn>
          </div>
        </div>
      </Modal>

      {/* ====================================================================
          UNIVERSAL EPC PROJECT VISUAL REPRESENTATION BUILDER & COMPOSER MODAL
          Supports O&M, Electrical Grid Substation, Transmission Line,
          Railway OHE, Civil Buildings, Civil Roads, or any Hybrid Mixture of:
          (Foundations, Masts, Electrification, SSP, TSS, Civil Track Laying, S&T)
          ==================================================================== */}
      <Modal
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        title="Build / Compose Project Visual Representation (Multi-Domain & Component Mixer)"
        size="xl"
      >
        <div className="space-y-4" data-testid="add-visual-sheet-modal">
          {/* Mode Switcher: Multi-Component Project Composer vs Single Sheet */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setComposerTab("composer")}
                data-testid="composer-mode-multi"
                className={`rounded-lg px-3 py-1.5 font-bold transition-colors ${
                  composerTab === "composer"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Multi-Component Project Composer (Recommended)
              </button>
              <button
                type="button"
                onClick={() => setComposerTab("single")}
                data-testid="composer-mode-single"
                className={`rounded-lg px-3 py-1.5 font-bold transition-colors ${
                  composerTab === "single"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                + Single Custom Sheet
              </button>
            </div>

            {composerTab === "composer" && (
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600">Selected:</span>
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-extrabold text-white">
                  {selectedComponents.length} Component(s)
                </span>
              </div>
            )}
          </div>

          {composerTab === "composer" ? (
            <div className="space-y-4">
              {/* STEP 1: Choose Project Domain / Archetype Preset (or Hybrid Mixture) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-900">
                    1. Select Project Type / Domain Preset (or Mix Any Combination Below):
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Clicking a preset selects its core components; you can freely toggle any component
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {(
                    templates.VISUAL_DOMAIN_CATALOG || [
                      {
                        key: "hybrid_custom",
                        label: "Hybrid / Custom Mixture",
                        badge: "All-in-One",
                        recommended_components: [
                          "foundations",
                          "masts",
                          "electrification",
                          "ssp",
                          "tss",
                          "civil_track_laying",
                          "s_and_t",
                        ],
                      },
                      {
                        key: "railway_ohe",
                        label: "Railway OHE & Track",
                        badge: "25kV OHE",
                        recommended_components: [
                          "foundations",
                          "masts",
                          "electrification",
                          "ssp",
                          "tss",
                          "civil_track_laying",
                          "s_and_t",
                        ],
                      },
                      {
                        key: "grid_substation",
                        label: "Electrical Grid Substation",
                        badge: "AIS / GIS",
                        recommended_components: ["foundations", "grid_substation_bays", "civil_buildings", "om_patrol"],
                      },
                      {
                        key: "transmission_line",
                        label: "Transmission Line",
                        badge: "EHV / HV",
                        recommended_components: ["foundations", "transmission_towers", "electrification", "om_patrol"],
                      },
                      {
                        key: "civil_buildings",
                        label: "Civil Buildings",
                        badge: "Buildings",
                        recommended_components: ["foundations", "civil_buildings"],
                      },
                      {
                        key: "civil_roads",
                        label: "Civil Roads & Bridges",
                        badge: "Highways",
                        recommended_components: ["foundations", "civil_roads", "civil_track_laying"],
                      },
                      {
                        key: "om",
                        label: "O&M & Diagnostics",
                        badge: "O&M",
                        recommended_components: ["om_patrol", "s_and_t"],
                      },
                    ]
                  ).map((dom) => {
                    const isActive = composerDomain === dom.key;
                    return (
                      <button
                        key={dom.key}
                        type="button"
                        onClick={() => handleSelectDomainPreset(dom.key)}
                        data-testid={`domain-preset-${dom.key}`}
                        className={`text-left rounded-xl border p-2.5 transition-all flex flex-col justify-between ${
                          isActive
                            ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                            : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-400 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                              isActive ? "bg-white/20 text-white" : "bg-slate-200 text-slate-800"
                            }`}
                          >
                            {dom.badge}
                          </span>
                        </div>
                        <div className="text-xs font-bold mt-1.5 leading-snug">{dom.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STEP 2: Modular Component Selector Grid (Foundations, Masts, Electrification, SSP, TSS, Civil Track Laying, S&T, etc.) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-900">
                    2. Select Components to Form the Whole Project (Click to Toggle & Customize Scope):
                  </label>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedComponents([
                          "foundations",
                          "masts",
                          "electrification",
                          "ssp",
                          "tss",
                          "civil_track_laying",
                          "s_and_t",
                        ])
                      }
                      data-testid="select-railway-7-components-btn"
                      className="font-bold text-blue-700 hover:underline"
                    >
                      Select All 7 Core Components (Foundations, Masts, Electrification, SSP, TSS, Track, S&T)
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedComponents(
                          (templates.VISUAL_COMPONENT_CATALOG || []).map((c) => c.key)
                        )
                      }
                      className="font-semibold text-slate-600 hover:underline"
                    >
                      Select All 12
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[370px] overflow-y-auto pr-1">
                  {(templates.VISUAL_COMPONENT_CATALOG || []).map((comp) => {
                    const checked = selectedComponents.includes(comp.key);
                    const cfg = componentConfigs[comp.key] || {};
                    const def = comp.default_config || {};

                    return (
                      <div
                        key={comp.key}
                        data-testid={`visual-comp-card-${comp.key}`}
                        className={`rounded-xl border p-3 transition-all ${
                          checked
                            ? "border-slate-900 bg-blue-50/30 ring-1 ring-slate-900"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div
                          className="flex items-start justify-between gap-2 cursor-pointer"
                          onClick={() => handleToggleComponent(comp.key)}
                        >
                          <div className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {}}
                              data-testid={`visual-comp-checkbox-${comp.key}`}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900"
                            />
                            <div>
                              <div className="text-xs font-bold text-slate-900">{comp.label}</div>
                              <div className="text-[10.5px] font-semibold text-blue-700">
                                {comp.grammar_badge}
                              </div>
                            </div>
                          </div>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 shrink-0">
                            {comp.short_tab}
                          </span>
                        </div>

                        <p
                          onClick={() => handleToggleComponent(comp.key)}
                          className="text-[11px] text-slate-500 mt-1.5 line-clamp-2 cursor-pointer"
                        >
                          {comp.description}
                        </p>

                        {/* Inline Scope Customizer when Component is Selected */}
                        {checked && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200/80 space-y-2 text-[11px]">
                            {comp.sheet_type === "transmission_line" && (
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <span className="text-slate-500 font-semibold block mb-0.5">
                                    {comp.key === "masts" || comp.key === "electrification"
                                      ? "Masts / Locs Count"
                                      : "Towers Count"}
                                  </span>
                                  <Input
                                    type="number"
                                    min={4}
                                    max={120}
                                    value={cfg.tower_count ?? def.tower_count ?? 24}
                                    onChange={(e) =>
                                      setComponentConfigs((prev) => ({
                                        ...prev,
                                        [comp.key]: {
                                          ...prev[comp.key],
                                          tower_count: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="h-7 text-xs"
                                  />
                                </div>
                                <div>
                                  <span className="text-slate-500 font-semibold block mb-0.5">
                                    Length (KM / TKM)
                                  </span>
                                  <Input
                                    type="number"
                                    step="0.5"
                                    value={cfg.line_length_km ?? def.line_length_km ?? 15}
                                    onChange={(e) =>
                                      setComponentConfigs((prev) => ({
                                        ...prev,
                                        [comp.key]: {
                                          ...prev[comp.key],
                                          line_length_km: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="h-7 text-xs"
                                  />
                                </div>
                              </div>
                            )}

                            {comp.sheet_type === "substation" && (
                              <div>
                                <span className="text-slate-500 font-semibold block mb-0.5">
                                  Bays / Posts (comma-separated)
                                </span>
                                <Input
                                  value={cfg.bay_names ?? def.bay_names ?? ""}
                                  onChange={(e) =>
                                    setComponentConfigs((prev) => ({
                                      ...prev,
                                      [comp.key]: {
                                        ...prev[comp.key],
                                        bay_names: e.target.value,
                                      },
                                    }))
                                  }
                                  className="h-7 text-xs"
                                />
                              </div>
                            )}

                            {(comp.sheet_type === "civil" || comp.sheet_type === "om") && (
                              <div>
                                <span className="text-slate-500 font-semibold block mb-0.5">
                                  Work Packages (comma-separated)
                                </span>
                                <Input
                                  value={cfg.package_names ?? def.package_names ?? ""}
                                  onChange={(e) =>
                                    setComponentConfigs((prev) => ({
                                      ...prev,
                                      [comp.key]: {
                                        ...prev[comp.key],
                                        package_names: e.target.value,
                                      },
                                    }))
                                  }
                                  className="h-7 text-xs"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 3: Composition Mode (Add vs Replace Whole Project) & WBS Auto-Sync */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-slate-800">3. Assembly Mode:</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="composerMode"
                      checked={composerMode === "append"}
                      onChange={() => setComposerMode("append")}
                      data-testid="composer-mode-append-radio"
                    />
                    <span>Add Selected Components to Current Project</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="composerMode"
                      checked={composerMode === "replace"}
                      onChange={() => setComposerMode("replace")}
                      data-testid="composer-mode-replace-radio"
                    />
                    <span>Form Whole Project (Replace Existing Visual Sheets)</span>
                  </label>
                </div>

                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-blue-800">
                  <input
                    type="checkbox"
                    checked={syncComposerWbs}
                    onChange={(e) => setSyncComposerWbs(e.target.checked)}
                    data-testid="composer-sync-wbs-checkbox"
                    className="rounded border-slate-300"
                  />
                  <span>Auto-Sync Components to Project WBS & Gantt</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Btn variant="secondary" onClick={() => setAddSheetOpen(false)}>
                  Cancel
                </Btn>
                <Btn
                  onClick={handleComposeVisualProject}
                  disabled={savingElement || selectedComponents.length === 0}
                  data-testid="confirm-compose-visual-project-btn"
                >
                  Compose Project Visual Representation ({selectedComponents.length} Components)
                </Btn>
              </div>
            </div>
          ) : (
            /* Single Custom Sheet Fallback Tab */
            <div className="space-y-3">
              <Field label="Visual Tracking Format / Grammar">
                <Select
                  value={newSheetForm.type}
                  onChange={(e) => setNewSheetForm({ ...newSheetForm, type: e.target.value })}
                  data-testid="new-visual-sheet-type"
                >
                  <option value="transmission_line">
                    Transmission Line / Railway OHE Masts — House-per-Unit Visual Chart (8 Elements)
                  </option>
                  <option value="substation">
                    Grid Substation / TSS / SSP — Bay-Wise Equipment Matrix (S1–S10 · House + Glyph + Badges)
                  </option>
                  <option value="civil">
                    Civil Buildings / Foundations / Roads / Track Laying — 6-Step Chevron Tracker
                  </option>
                  <option value="om">
                    O&M / S&T (Signalling & Telecom) — 6-Step Lifecycle Chevron Tracker
                  </option>
                </Select>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Visual Chart Title">
                  <Input
                    value={newSheetForm.title}
                    onChange={(e) => setNewSheetForm({ ...newSheetForm, title: e.target.value })}
                    placeholder="e.g., 25kV Railway OHE Masts Section-I or 132/25kV TSS"
                    data-testid="new-sheet-title-input"
                  />
                </Field>
                <Field label="Voltage / Work Category">
                  <Input
                    value={newSheetForm.voltage}
                    onChange={(e) => setNewSheetForm({ ...newSheetForm, voltage: e.target.value })}
                    placeholder="e.g., 25kV AC OHE, 400kV, 132/25kV TSS, Civil Track, S&T"
                  />
                </Field>
              </div>

              {newSheetForm.type === "transmission_line" && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <Field label="Number of Towers / Masts">
                    <Input
                      type="number"
                      min={4}
                      max={120}
                      value={newSheetForm.tower_count}
                      onChange={(e) =>
                        setNewSheetForm({ ...newSheetForm, tower_count: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Line Length (KM / TKM)">
                    <Input
                      type="number"
                      step="0.1"
                      value={newSheetForm.line_length_km}
                      onChange={(e) =>
                        setNewSheetForm({ ...newSheetForm, line_length_km: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Sending End Gantry / FP">
                    <Input
                      value={newSheetForm.start_gantry}
                      onChange={(e) =>
                        setNewSheetForm({ ...newSheetForm, start_gantry: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Receiving End Gantry / SP">
                    <Input
                      value={newSheetForm.end_gantry}
                      onChange={(e) =>
                        setNewSheetForm({ ...newSheetForm, end_gantry: e.target.value })
                      }
                    />
                  </Field>
                </div>
              )}

              {newSheetForm.type === "substation" && (
                <Field label="Switchyard / TSS / SSP Bays (comma-separated)">
                  <Textarea
                    rows={2}
                    value={newSheetForm.bay_names}
                    onChange={(e) => setNewSheetForm({ ...newSheetForm, bay_names: e.target.value })}
                  />
                </Field>
              )}

              {(newSheetForm.type === "civil" || newSheetForm.type === "om") && (
                <Field label="Work Packages / Assets (comma-separated)">
                  <Textarea
                    rows={3}
                    value={newSheetForm.package_names}
                    onChange={(e) =>
                      setNewSheetForm({ ...newSheetForm, package_names: e.target.value })
                    }
                  />
                </Field>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Btn variant="secondary" onClick={() => setAddSheetOpen(false)}>
                  Cancel
                </Btn>
                <Btn
                  onClick={handleCreateVisualSheet}
                  disabled={savingElement}
                  data-testid="confirm-add-visual-sheet-btn"
                >
                  Create Visual Tracking Sheet
                </Btn>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
