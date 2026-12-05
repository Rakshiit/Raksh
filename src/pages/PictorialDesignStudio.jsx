import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { inr, crore, dmy } from "../lib/fmt";
import { PageHeader, Btn, Badge, inputCls } from "../components/common";
import {
  CivilPictorialTileSvg,
  CivilBuildingAnatomyGuideSvg,
  CIVIL_ARCHETYPE_CATALOG,
  detectCivilArchetype,
} from "../components/CivilPictorialFigures";
import PictorialTracker from "../components/PictorialTracker";
import { toast } from "sonner";
import {
  Building2,
  Compass,
  Layers,
  Plus,
  Trash2,
  Copy,
  Zap,
  GitBranch,
  CheckCircle2,
  Sliders,
  Eye,
  Save,
  Sparkles,
  Wrench,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Search,
  FolderKanban,
  LayoutGrid,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

const EQUIPMENT_CATALOG = [
  { type: "LA", label: "LA — Surge / Lightning Arrester", defaultRating: "390kV / 216kV Gapless Metal Oxide Surge Arrester (3 Nos)" },
  { type: "WT", label: "WT — PLCC Line Wave Trap", defaultRating: "1250A / 2000A 1.0mH Line Wave Trap" },
  { type: "CVT", label: "CVT — Capacitive Voltage Transformer", defaultRating: "420kV / 245kV Capacitive Voltage Transformer (3 Nos)" },
  { type: "PT", label: "PT — Electromagnetic Potential Transformer", defaultRating: "145kV / 36kV Inductive Potential Transformer" },
  { type: "ISO", label: "ISO — Motorised Disconnector / Isolator", defaultRating: "4000A / 1600A Motorised Isolator w/ Double Earth Switch" },
  { type: "CB", label: "CB — SF6 / Vacuum Circuit Breaker", defaultRating: "4000A / 3150A 63kA SF6 Live-Tank Circuit Breaker w/ PIR & CSD" },
  { type: "CT", label: "CT — 5-Core Current Transformer", defaultRating: "4000A / 1600A 5-Core Protection & Metering CT (3 Nos)" },
  { type: "ICT", label: "ICT — Auto / Power Transformer", defaultRating: "500MVA / 315MVA 400/220/33kV Auto Transformer w/ OLTC & NIFPES" },
  { type: "REACTOR", label: "REACTOR — Bus / Line Shunt Reactor", defaultRating: "125MVAr / 80MVAr 420kV Shunt Reactor w/ NGR & NIFPES" },
  { type: "BPI", label: "BPI — Bus Post Insulator & Busbar String", defaultRating: "Bus Post Insulator & Twin/Quad ACSR Moose Busbar String" },
  { type: "MK", label: "MK — Outdoor Bay Marshalling Kiosk", defaultRating: "IP55 Stainless Steel Outdoor Bay Marshalling Kiosk" },
  { type: "CRP", label: "CRP — Control, Relay & IEC 61850 BCU Panel", defaultRating: "IEC 61850 Numerical Protection & Bay Control Unit (BCU) Panel" },
];

const BAY_TEMPLATES = [
  {
    key: "ict_bay",
    label: "ICT / Power Transformer Bay (9 Equipments)",
    desc: "LA + CVT + Motorised Isolator + SF6 CB + 5-Core CT + ICT/Transformer + BPI + MK + IEC 61850 Differential CRP",
  },
  {
    key: "feeder_bay",
    label: "Overhead Line Feeder Bay (9 Equipments)",
    desc: "LA + PLCC Wave Trap + CVT + Line/Bus Isolator + SF6 CB + CT + BPI + MK + Distance Protection CRP",
  },
  {
    key: "reactor_bay",
    label: "Shunt / Bus Reactor Bay (8 Equipments)",
    desc: "LA + Isolator + CSD Reactor Switching CB + CT + Shunt Reactor + NGR/BPI + MK + Reactor Protection CRP",
  },
  {
    key: "bus_coupler_bay",
    label: "Double-Bus Coupler / Transfer Bay (7 Equipments)",
    desc: "Bus-I & II Isolators + Bus Coupler SF6 CB + CT + Bus-PT + BPI + MK + Busbar Protection CRP",
  },
  {
    key: "gis_bay",
    label: "Gas Insulated Switchgear (GIS) Indoor Bay (6 Modules)",
    desc: "GIS SF6 CB Module + 3-Position Disconnector + GIS Ring-CT + GIS VT + SF6-to-Air Bushing/LA + Local Control Cubicle (LCC)",
  },
];

const SUBSTATION_STEP_KEYS = [
  { key: "S1", label: "S1 Plinth Foundation", weight: 10, color: "#16A34A" },
  { key: "S2", label: "S2 Support Structure", weight: 8, color: "#2563EB" },
  { key: "S3", label: "S3 Material Received [R]", weight: 7, color: "#0F766E" },
  { key: "S4", label: "S4 Main Equipment Erected", weight: 25, color: "#DC2626" },
  { key: "S5", label: "S5 Busbar Jumpers [J]", weight: 10, color: "#0F766E" },
  { key: "S6", label: "S6 Dual Earthing Riser", weight: 5, color: "#DC2626" },
  { key: "S7", label: "S7 Control Cabling [K]", weight: 10, color: "#0F766E" },
  { key: "S8", label: "S8 Pre-Comm Testing ★", weight: 12, color: "#EAB308" },
  { key: "S9", label: "S9 Punch Cleared [P]", weight: 5, color: "#0F766E" },
  { key: "S10", label: "S10 Charged & Load ⚡", weight: 8, color: "#7C3AED" },
];

const CIVIL_STEP_KEYS = [
  { key: "C1", label: "C1 Excavation & PCC", weight: 10 },
  { key: "C2", label: "C2 RCC Footing / Raft / Plinth", weight: 25 },
  { key: "C3", label: "C3 Superstructure / Columns / Walls", weight: 30 },
  { key: "C4", label: "C4 Roof / Finishing / Covers & MEP", weight: 20 },
  { key: "C5", label: "C5 QA Testing & Snag List", weight: 10 },
  { key: "C6", label: "C6 Handover Ready ★", weight: 5 },
];

const STATUS_CYCLE = ["not_started", "in_progress", "completed", "hold"];

const STATUS_BADGE = {
  completed: { label: "100% Done", cls: "bg-emerald-600 text-white border-emerald-700" },
  in_progress: { label: "50% WIP", cls: "bg-amber-400 text-slate-950 border-amber-600" },
  hold: { label: "HOLD", cls: "bg-rose-600 text-white border-rose-700" },
  not_started: { label: "0% Pending", cls: "bg-white text-slate-600 border-slate-300" },
  na: { label: "N/A", cls: "bg-slate-100 text-slate-400 border-slate-200" },
};

const STREAMLINED_WORKFLOW_STEPS = [
  {
    step: 1,
    key: "macro",
    title: "1. Macro Architecture",
    desc: "Define or import Substation, Civil & Buildings, Line/OHE & O&M systems",
  },
  {
    step: 2,
    key: "substation_bays",
    title: "2. Switchyard Bays & Equipments",
    desc: "Configure No. of Bays & micro equipments (LA, CVT, ISO, CB, CT, ICT, CRP)",
  },
  {
    step: 3,
    key: "civil_buildings",
    title: "3. Buildings & Civil Pictorials",
    desc: "Design Control Room, GIS Hall, ICT Rafts, Plinths, Trenches & Roads (C1–C6)",
  },
  {
    step: 4,
    key: "line_towers",
    title: "4. Line / OHE Towers & Spans",
    desc: "Configure Tower count, DA/DB/DC/DD types, pile foundations & crossings",
  },
  {
    step: 5,
    key: "execution_tracker",
    title: "5. Live Pictorial Wall-Chart & WBS Sync",
    desc: "Interactive pictorial progress tracking, DPR sync & RA Billing",
  },
];

function getStepStatus(entry) {
  if (!entry) return "not_started";
  if (typeof entry === "string") return entry;
  return entry.status || "not_started";
}

export default function PictorialDesignStudio({ embeddedPid = "", isEmbedded = false, onProjectChanged }) {
  const { pid: routePid } = useParams();
  const navigate = useNavigate();
  const { cid } = useApp();

  const [selectedPid, setSelectedPid] = useState(embeddedPid || routePid || "");
  const [portfolioProjects, setPortfolioProjects] = useState([]);
  const [portfolioLoading, setPortfolioLoading] = useState(false);

  useEffect(() => {
    if (embeddedPid || routePid) {
      setSelectedPid(embeddedPid || routePid);
    }
  }, [embeddedPid, routePid]);

  const activePid = embeddedPid || routePid || selectedPid || portfolioProjects[0]?.project_id || "";

  // Single-project Studio state
  const [trackerData, setTrackerData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Streamlined 5-Step Wizard state
  const [workflowStep, setWorkflowStep] = useState(1); // 1..5
  const [activeSheetId, setActiveSheetId] = useState("");
  const [substationDesignTab, setSubstationDesignTab] = useState("bays_equipment"); // "bays_equipment" | "substation_civil"
  const [selectedBayId, setSelectedBayId] = useState("");
  const [showAnatomyGuide, setShowAnatomyGuide] = useState(false);

  // Clone from another project state
  const [cloneSourcePid, setCloneSourcePid] = useState("");
  const [cloneResetProgress, setCloneResetProgress] = useState(true);

  // Macro Component Add Modal/Form
  const [macroForm, setMacroForm] = useState({
    open: false,
    type: "substation",
    component_key: "grid_substation_bays",
    title: "",
    subtitle: "",
    voltage: "400/220kV",
    tower_count: 25,
    line_length_km: 12.5,
    bay_names: "400kV ICT Bay-1, 400kV Feeder Bay-1, 220kV Feeder Bay-1, 220kV Bus Coupler Bay",
  });

  // Substation Bay Generator Form
  const [bayForm, setBayForm] = useState({
    code: "",
    name: "",
    voltage: "400kV",
    bay_template: "ict_bay",
    initial_progress: "completed_civil",
  });
  const [batchBayCount, setBatchBayCount] = useState(6);

  // Inline Bay Rename State
  const [editingBayMeta, setEditingBayMeta] = useState({ id: "", code: "", name: "", voltage: "" });

  // Micro Equipment Add Form
  const [eqForm, setEqForm] = useState({
    type: "CB",
    tag: "",
    name: "420kV 4000A 63kA SF6 Circuit Breaker w/ PIR & CSD",
    qty_label: "1 Set",
  });

  // Civil / Building Structure Add Form
  const [civilForm, setCivilForm] = useState({
    civil_archetype: "building",
    code: "",
    name: "",
    category: "Buildings",
    specs: "1,685 Sqm · G+1 RCC Framed Control Room + Cable Basement",
    budget_cr: 4.5,
  });

  // Transmission Line Tower Form
  const [towerForm, setTowerForm] = useState({
    tower_type: "DA",
    body_ext: 0,
    foundation_class: "N",
    span_ahead_m: 260,
    crossing: "",
    band: "",
  });
  const [batchTowerCount, setBatchTowerCount] = useState(30);
  const [towerBatchRange, setTowerBatchRange] = useState({ from: 1, to: 10, step_key: "foundation", status: "completed" });

  // Load Portfolio Project-Wise Design Overview
  const loadPortfolioOverview = async () => {
    if (!cid) return;
    setPortfolioLoading(true);
    try {
      const res = await api.get(`/c/${cid}/pictorial-design/overview`);
      const list = res.data?.projects || [];
      setPortfolioProjects(list);
      if (!embeddedPid && !routePid && !selectedPid && list.length > 0) {
        setSelectedPid(list[0].project_id);
      }
      if (!cloneSourcePid && list.length > 0) {
        const other = list.find((p) => p.project_id !== activePid) || list[0];
        if (other) setCloneSourcePid(other.project_id);
      }
    } catch (e) {
      // Fallback to basic projects list
      try {
        const res2 = await api.get(`/c/${cid}/projects`);
        const raw = Array.isArray(res2.data) ? res2.data : res2.data?.items || [];
        setPortfolioProjects(
          raw.map((p) => ({
            project_id: p.id,
            code: p.code,
            name: p.name,
            client: p.client,
            state: p.state,
            status: p.status,
            contract_value: p.contract_value,
            physical_pct: p.physical_pct || 0,
            macro_sheets_count: 4,
            bays_count: 6,
            equipments_count: 52,
            civil_structures_count: 14,
            buildings_count: 3,
            towers_count: 47,
            macro_types: [],
          }))
        );
      } catch (_) {}
    } finally {
      setPortfolioLoading(false);
    }
  };

  useEffect(() => {
    if (cid) {
      loadPortfolioOverview();
    }
  }, [cid]);

  // Load Selected Project's Visual Tracker & Design
  const loadVisualTracker = async (pidToLoad = activePid) => {
    if (!cid || !pidToLoad) return;
    setLoading(true);
    try {
      const res = await api.get(`/c/${cid}/projects/${pidToLoad}/visual-tracker`);
      setTrackerData(res.data);
      const sheets = res.data?.tracker?.sheets || [];
      if (sheets.length > 0) {
        const currentStillExists = sheets.find((s) => s.id === activeSheetId);
        const preferredSub = sheets.find((s) => s.type === "substation") || sheets[0];
        const nextSheet = currentStillExists || preferredSub;
        setActiveSheetId(nextSheet.id);
        if (nextSheet.type === "substation" && nextSheet.bays?.length > 0) {
          setSelectedBayId((prev) =>
            nextSheet.bays.some((b) => b.id === prev) ? prev : nextSheet.bays[0].id
          );
          setBatchBayCount(nextSheet.bays.length);
        }
        if (nextSheet.type === "transmission_line" && nextSheet.towers?.length > 0) {
          setBatchTowerCount(nextSheet.towers.length);
          setTowerBatchRange((r) => ({ ...r, to: Math.min(15, nextSheet.towers.length) }));
        }
      }
    } catch (e) {
      toast.error("Failed to load project pictorial design");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activePid) {
      loadVisualTracker(activePid);
    }
  }, [cid, activePid]);

  const sheets = trackerData?.tracker?.sheets || [];
  const summary = trackerData?.summary || {};
  const templates = trackerData?.templates || {};
  const activeProject =
    trackerData?.project ||
    portfolioProjects.find((p) => p.project_id === activePid);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0] || null,
    [sheets, activeSheetId]
  );

  // Sync workflowStep when user clicks a Macro Sheet card, or vice-versa
  const handleSelectWorkflowStep = (stepNum) => {
    setWorkflowStep(stepNum);
    if (stepNum === 2) {
      const sub = sheets.find((s) => s.type === "substation");
      if (sub) {
        setActiveSheetId(sub.id);
        setSubstationDesignTab("bays_equipment");
      }
    } else if (stepNum === 3) {
      const civ = sheets.find((s) => s.type === "civil");
      const sub = sheets.find((s) => s.type === "substation");
      if (activeSheet?.type === "substation") {
        setSubstationDesignTab("substation_civil");
      } else if (civ) {
        setActiveSheetId(civ.id);
      } else if (sub) {
        setActiveSheetId(sub.id);
        setSubstationDesignTab("substation_civil");
      }
    } else if (stepNum === 4) {
      const line = sheets.find((s) => s.type === "transmission_line");
      if (line) setActiveSheetId(line.id);
    }
  };

  useEffect(() => {
    if (activeSheet?.type === "substation") {
      const bays = activeSheet.bays || [];
      setBatchBayCount(bays.length || 4);
      if (bays.length > 0 && !bays.some((b) => b.id === selectedBayId)) {
        setSelectedBayId(bays[0].id);
      }
    } else if (activeSheet?.type === "transmission_line") {
      setBatchTowerCount((activeSheet.towers || []).length || 20);
    }
  }, [activeSheet]);

  const selectedBay = useMemo(() => {
    if (!activeSheet || activeSheet.type !== "substation") return null;
    const bays = activeSheet.bays || [];
    return bays.find((b) => b.id === selectedBayId) || bays[0] || null;
  }, [activeSheet, selectedBayId]);

  useEffect(() => {
    if (selectedBay) {
      setEditingBayMeta({
        id: selectedBay.id,
        code: selectedBay.code || "",
        name: selectedBay.name || "",
        voltage: selectedBay.voltage || activeSheet?.voltage || "400kV",
      });
    }
  }, [selectedBay?.id]);

  // Project-wide Macro & Micro Inventory Counts
  const designStats = useMemo(() => {
    let totalBays = 0;
    let totalEquipments = 0;
    let totalCivilStructures = 0;
    let totalBuildings = 0;
    let totalTowers = 0;
    const seenCivilCodes = new Set();
    const seenBuildingCodes = new Set();

    for (const sh of sheets) {
      if (sh.type === "substation") {
        const bList = sh.bays || [];
        totalBays += bList.length;
        for (const b of bList) {
          totalEquipments += (b.equipment || []).length;
        }
        for (const cp of sh.civil_packages || []) {
          const key = cp.code || cp.id;
          seenCivilCodes.add(key);
          if (detectCivilArchetype(cp) === "building") seenBuildingCodes.add(key);
        }
      } else if (sh.type === "civil") {
        for (const cp of sh.packages || []) {
          const key = cp.code || cp.id;
          seenCivilCodes.add(key);
          if (detectCivilArchetype(cp) === "building") seenBuildingCodes.add(key);
        }
      } else if (sh.type === "transmission_line") {
        totalTowers += (sh.towers || []).length;
      }
    }
    totalCivilStructures = seenCivilCodes.size;
    totalBuildings = seenBuildingCodes.size;

    return {
      macroCount: sheets.length,
      totalBays,
      totalEquipments,
      totalCivilStructures,
      totalBuildings,
      totalTowers,
      overallPct: summary?.project_overall_pct ?? activeProject?.physical_pct ?? 0,
    };
  }, [sheets, summary, activeProject]);

  // Execute a Micro/Macro design mutation against the backend
  const executeMicroAction = async (payload, successMsg) => {
    if (!cid || !activePid) return;
    setSaving(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${activePid}/visual-tracker/design/micro`, {
        sheet_id: payload.sheet_id || activeSheet?.id,
        ...payload,
      });
      setTrackerData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      loadPortfolioOverview();
      if (onProjectChanged) onProjectChanged();
      if (successMsg) toast.success(successMsg);
      return res.data;
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to update project pictorial design");
    } finally {
      setSaving(false);
    }
  };

  // Add a Macro Sheet
  const handleAddMacroComponent = async () => {
    if (!cid || !activePid) return;
    setSaving(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${activePid}/visual-tracker/sheets`, {
        type: macroForm.type,
        component_key: macroForm.component_key,
        title:
          macroForm.title ||
          (macroForm.type === "substation"
            ? `${activeProject?.code || "EPC"} — ${macroForm.voltage} Switchyard Bays & Substation Civil Complex`
            : macroForm.type === "civil"
            ? `${activeProject?.code || "EPC"} — Civil Buildings, Foundations & Infrastructure Complex`
            : macroForm.type === "transmission_line"
            ? `${activeProject?.code || "EPC"} — ${macroForm.voltage} Transmission Line (${macroForm.tower_count} Towers)`
            : `${activeProject?.code || "EPC"} — Pre-Commissioning & O&M Readiness`),
        subtitle: macroForm.subtitle || undefined,
        voltage: macroForm.voltage,
        tower_count: Number(macroForm.tower_count) || 20,
        line_length_km: Number(macroForm.line_length_km) || 10,
        bay_names: macroForm.bay_names,
      });
      setTrackerData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      setActiveSheetId(res.data.sheet.id);
      setMacroForm((f) => ({ ...f, open: false, title: "", subtitle: "" }));
      loadPortfolioOverview();
      if (onProjectChanged) onProjectChanged();
      toast.success(`Added Macro Component: ${res.data.sheet.title}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to add macro component");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMacroSheet = async (sheetId) => {
    if (sheets.length <= 1) {
      toast.error("At least one Macro Component must remain in the project design.");
      return;
    }
    setSaving(true);
    try {
      const res = await api.delete(`/c/${cid}/projects/${activePid}/visual-tracker/sheets/${sheetId}`);
      setTrackerData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      const remaining = res.data.tracker?.sheets || [];
      if (remaining.length > 0) setActiveSheetId(remaining[0].id);
      loadPortfolioOverview();
      if (onProjectChanged) onProjectChanged();
      toast.success("Removed Macro Component from project design");
    } catch (e) {
      toast.error("Failed to remove macro component");
    } finally {
      setSaving(false);
    }
  };

  // Cycle or set a step status on any Micro Equipment, Civil Building/Structure, or Tower
  const handleToggleElementStep = async (sheetObj, itemObj, stepKey, bayId = undefined, explicitStatus = undefined) => {
    const rawEntry =
      sheetObj.type === "transmission_line"
        ? itemObj.milestones?.[stepKey]
        : itemObj.steps?.[stepKey];
    const currentStatus = getStepStatus(rawEntry);
    const nextStatus =
      explicitStatus ||
      STATUS_CYCLE[(STATUS_CYCLE.indexOf(currentStatus) + 1) % STATUS_CYCLE.length];

    try {
      const res = await api.put(`/c/${cid}/projects/${activePid}/visual-tracker/element`, {
        sheet_id: sheetObj.id,
        bay_id: bayId,
        item_id: itemObj.id,
        step_key: stepKey,
        status: nextStatus,
        auto_cascade_prereqs: true,
      });
      setTrackerData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      if (onProjectChanged) onProjectChanged();
      toast.success(
        `${itemObj.code || itemObj.tag || itemObj.name} · ${stepKey} → ${STATUS_BADGE[nextStatus]?.label || nextStatus}`
      );
    } catch (e) {
      toast.error("Failed to update milestone status");
    }
  };

  // Load an A-to-Z Full Project Blueprint Preset
  const handleApplyBlueprintPreset = async (presetKey) => {
    if (!cid || !activePid) return;
    const presets = {
      ehv_grid_turnkey: {
        domain_key: "power_transmission_substation",
        components: [
          {
            component_key: "grid_substation_bays",
            title: "400/220kV Grid Substation Switchyard Bays & Associated Civil Buildings",
            voltage: "400/220kV",
            bay_names:
              "400kV 500MVA ICT Bay-1, 400kV 500MVA ICT Bay-2, 400kV 125MVAr Bus Reactor Bay, 220kV Line Feeder Bay-1, 220kV Line Feeder Bay-2, 220kV Bus Coupler Bay",
          },
          {
            component_key: "civil_buildings",
            title: "Substation Civil Buildings, Control Room, GIS Hall & Transformer Foundations",
            package_names:
              "Main Control Room & Administrative Building (G+1 RCC), 400kV GIS Switchgear Hall & EOT Crane Bay, 2×500MVA ICT Raft Foundations & 7.5m RCC Fire Baffle Walls, 400/220kV Gantry Tower & Equipment Plinths, RCC Cable Trenches with Precast Covers (6,200 RM), Internal Concrete Roads & Storm Water Drainage, Compound Boundary Wall (1,280 RM) & Security Gate, Main 40mm MS Rod Earth Mat Grid & Treated Pits, 620 Cum Fire Water Storage Tank & Pump House, 500kVA DG Plinth & 30m High-Mast Lighting Foundations",
          },
          {
            component_key: "transmission_towers",
            title: "220kV D/C Twin-Zebra Transmission Line Corridor (32 Towers)",
            voltage: "220kV D/C",
            tower_count: 32,
            line_length_km: 11.4,
          },
        ],
      },
      civil_building_complex: {
        domain_key: "civil_industrial",
        components: [
          {
            component_key: "civil_buildings",
            title: "Control Room, GIS Building, Colony Quarters & Industrial Civil Complex",
            package_names:
              "Main Control Room & Relay Building (1,685 Sqm G+1), 220kV Indoor GIS Hall & Crane Foundation, Executive Transit Camp & Staff Quarters Building, Fire Fighting Pump House & 620 Cum RCC Water Tank, Power Transformer & Reactor Raft Foundations w/ Oil Pit, Switchyard Equipment & Portal Plinth Foundations, Heavy-Duty RCC Cable Trenches & Culverts, Rigid M30 PQC Concrete Approach & Internal Roads, Precast RCC Compound Boundary Wall & Watch Towers, Underground MS Flat Earthing Grid & Lightning Masts",
          },
        ],
      },
      railway_traction_turnkey: {
        domain_key: "railway_electrification",
        components: [
          {
            component_key: "tss",
            title: "132/25kV Traction Substation (TSS) Bays, Control Building & Civil Plinths",
            voltage: "132/25kV AC",
            bay_names:
              "132kV Incoming Feeder Bay-1, 30.24MVA Traction Transformer Bay-1, 30.24MVA Traction Transformer Bay-2, 25kV Feeding Post Outgoing Bay",
          },
          {
            component_key: "masts",
            title: "25kV AC OHE Masts, Portals & Contact/Catenary Wire Corridor (40 Masts)",
            voltage: "25kV AC 50Hz OHE",
            tower_count: 40,
            line_length_km: 2.4,
          },
          {
            component_key: "civil_buildings",
            title: "TSS Control Building, S&T Relay Hut, Transformer Plinths & Track Civil",
            package_names:
              "TSS SCADA & Relay Control Room Building, 2×30.24MVA Traction Transformer Rafts & Oil Soak Pit, S&T Electronic Interlocking (EI) Building & Battery Room, RCC Cable Trenches & Track Crossing Hume Ducts, TSS Compound Boundary Wall & Approach Road, Buried Rail Earthing Grid & Return Current Connections",
          },
        ],
      },
      nwr_2x25kv_psi_scada: {
        domain_key: "railway_ohe",
        components: [
          {
            component_key: "tss",
            title: "4 Nos 2x25kV AC 220/132/55kV Scott-Connected Traction Substations (Ajit, Jalore, Bhinmal & Dhanera TSS)",
            voltage: "220/132/2x25kV AC",
            bay_names:
              "220/132kV RRVPNL/GETCO Incoming Bays, 2×100MVA Scott Traction Transformer Bays (M & T Phase), 4×12.3MVA (55/27.5kV) Auto-Transformer Bays, 2×25kV Feeding Post & Cross-Feeder Gantry Bays, 2×2400kVAR Shunt Capacitor & 110V 250AH Aux Bays",
          },
          {
            component_key: "ssp",
            title: "3 Sectioning Posts (Mokalsar, Modran, Raniwara SP) & 2 Boundary Sectioning Posts (Luni & Bhildi BSP · 16×16.5MVA AT)",
            voltage: "55/27.5kV (2x25kV)",
            bay_names:
              "SN-01 Luni BSP (2×16.5MVA AT), SN-08 Mokalsar SP (4×16.5MVA AT), SN-12 Modran SP (4×16.5MVA AT), SN-17 Raniwara SP (4×16.5MVA AT), SN-23 Bhildi BSP (2×16.5MVA AT)",
          },
          {
            component_key: "electrification",
            title: "23 Switching Posts & Cross-Feeder Gantry Corridor — Luni (Km 660.5) to Bhildi (Km 222.1) Double Line (28×16.5MVA SSP-A AT)",
            voltage: "2x25kV AC AT Corridor",
            tower_count: 23,
            line_length_km: 272.5,
          },
          {
            component_key: "civil_buildings",
            title: "PSI Civil Works: 4 TSS Control Buildings, 60 Transformer Baffle-Wall Foundations, Cross-Tracks, 12kA Earth Mats & Fencing",
            package_names:
              "4 TSS Control Room, Relay & Battery Buildings, 8×100MVA Scott Transformer Foundations w/ Baffle Walls & Oil Sump Pits, 16×12.3MVA TSS AT & 44×16.5MVA SP/BSP/SSP-A AT Raft Foundations, 12kA (3-Sec) Buried Earth Mats & Buried Rail Bonding, Anti-Climbing Chain-Link Fencing (ETI/PSI/121 Mod-F) & Retaining Walls, Jodhpur RCC TPC Hall & Video Wall Civil Upgradation",
          },
          {
            component_key: "s_and_t",
            title: "Jodhpur RCC SCADA Upgradation (2x3 Video Wall, Dual Servers, Cyber Firewall), 27 RTUs, 138 T&P Inventory & 34-Station TSWR",
            package_names:
              "Jodhpur RCC Dual Hot-Standby SCADA/CFE/EMS Servers & 2×3 50-inch Video Wall, Cyber Security Firewalls & RRVPNL/GETCO SLDC ABT Telemetry Gateway, 4 TSS RTUs + 17 SP/BSP/SSP-A RTUs + 6 SSP-B2 RTUs Commissioning, Supply of 138 Diagnostic T&P Items (5 CB Analyzers, 5 Thermal Cameras, 2 OLIVER Kits), Modification of TSWR/TSWRD across 34 Railway Stations & 4-Week Authority Training",
          },
        ],
      },
    };

    const chosen = presets[presetKey];
    if (!chosen) return;
    setSaving(true);
    try {
      const res = await api.post(`/c/${cid}/projects/${activePid}/visual-tracker/compose`, {
        domain_key: chosen.domain_key,
        mode: "replace",
        sync_wbs: true,
        components: chosen.components,
      });
      setTrackerData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      if (res.data.created_sheets?.length > 0) {
        setActiveSheetId(res.data.created_sheets[0].id);
      }
      loadPortfolioOverview();
      if (onProjectChanged) onProjectChanged();
      toast.success("Loaded A–Z Project Pictorial Blueprint & synced with Project WBS");
    } catch (e) {
      toast.error("Failed to apply blueprint preset");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFullDesign = async () => {
    if (!cid || !activePid || !trackerData?.tracker) return;
    setSaving(true);
    try {
      const res = await api.put(`/c/${cid}/projects/${activePid}/visual-tracker/design`, {
        sheets: trackerData.tracker.sheets,
        sync_substation_civil_to_sheet: true,
        design_metadata: {
          last_designed_at: new Date().toISOString(),
          designer_role: "Chief Electrical & Civil Pictorial Architect",
        },
      });
      setTrackerData((prev) => ({
        ...prev,
        tracker: res.data.tracker,
        summary: res.data.summary,
        wbs: res.data.wbs || prev?.wbs,
        pipeline_stats: res.data.pipeline_stats || prev?.pipeline_stats,
      }));
      loadPortfolioOverview();
      if (onProjectChanged) onProjectChanged();
      toast.success("Project A–Z Pictorial Design saved and synchronized with WBS & Execution Tracker");
    } catch (e) {
      toast.error("Failed to save project pictorial design");
    } finally {
      setSaving(false);
    }
  };

  const handleProjectSelectChange = (nextPid) => {
    if (!nextPid || nextPid === activePid) return;
    setSelectedPid(nextPid);
    if (isEmbedded) {
      navigate(`/projects/${nextPid}`);
    } else {
      navigate(`/pictorial-design/${nextPid}`);
    }
  };

  if (!activePid && portfolioLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading Project Pictorial Representation…
      </div>
    );
  }

  // ==========================================================================
  // DEDICATED PROJECT-SPECIFIC PICTORIAL VIEW & A-to-Z DESIGN STUDIO WORKBENCH
  // ==========================================================================
  return (
    <div className="space-y-4 pb-12 fade-up" data-testid="pictorial-design-studio-page">
      {/* ====================================================================
          TOP PROJECT SELECTOR BAR — PROJECT-SPECIFIC PICTORIAL REPRESENTATION
          ==================================================================== */}
      <div
        className="rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-xs flex flex-wrap items-center justify-between gap-3"
        data-testid="design-studio-top-project-selector-bar"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              Project-Specific Pictorial View
            </span>
            <label
              htmlFor="design-studio-project-select"
              className="text-xs font-bold text-slate-200"
            >
              Select Project:
            </label>
          </div>
          <select
            id="design-studio-project-select"
            value={activePid}
            onChange={(e) => handleProjectSelectChange(e.target.value)}
            data-testid="design-studio-project-select"
            className="h-9 min-w-[290px] max-w-[560px] rounded-xl border border-indigo-400/40 bg-slate-950/90 px-3 text-xs font-extrabold text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {portfolioProjects.map((p) => (
              <option key={p.project_id} value={p.project_id}>
                {p.code} — {p.name} ({p.client || "EPC"})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
            Client: <b className="text-white">{activeProject?.client || "-"}</b>
          </span>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
            Contract: <b className="text-emerald-300">{crore(activeProject?.contract_value || 0)}</b>
          </span>
          <button
            type="button"
            onClick={() => setShowAnatomyGuide((v) => !v)}
            data-testid="design-studio-grammar-btn"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              showAnatomyGuide
                ? "border-emerald-400 bg-emerald-500 text-slate-950"
                : "border-white/20 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showAnatomyGuide ? "Hide Grammar" : "C1–C6 Grammar"}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveFullDesign}
            disabled={saving}
            data-testid="design-studio-save-btn"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save & Sync to WBS"}</span>
          </button>
          {!isEmbedded && (
            <button
              type="button"
              onClick={() => navigate(`/projects/${activePid}`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white transition-colors"
            >
              <span>Open Project Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Selected Project Header Summary */}
      {!isEmbedded && (
        <PageHeader
          title={`${activeProject?.code || "EPC"} · ${activeProject?.name || "Project Pictorial Representation"}`}
          subtitle={`Strictly displaying Macro Systems, Switchyard Bays, Micro Equipments (S1–S10), Buildings & Civil Foundations (C1–C6), and WBS linkages for ${activeProject?.code || "selected project"} (${activeProject?.client || "Client"}).`}
        />
      )}

      {/* Project Architecture Roll-Up Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Macro Systems</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {designStats.macroCount}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">Drawing Sheets</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Substation Bays</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-indigo-700 tabular-nums">
              {designStats.totalBays}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">HV/EHV Bays</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Bay Micro Equipments</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">
              {designStats.totalEquipments}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">S1–S10 Units</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Buildings & Civil Works</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-blue-700 tabular-nums">
              {designStats.totalCivilStructures}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              {designStats.totalBuildings} Bldgs · C1–C6
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Line Towers / Masts</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-amber-700 tabular-nums">
              {designStats.totalTowers}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">L4–L11 Units</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-900 bg-slate-900 text-white p-3 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-300">Project Pictorial Progress</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-emerald-400 tabular-nums">
              {designStats.overallPct}%
            </span>
            <span className="text-[11px] font-semibold text-slate-300">Auto-Synced</span>
          </div>
        </div>
      </div>

      {showAnatomyGuide && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <CivilBuildingAnatomyGuideSvg />
        </div>
      )}

      {/* ====================================================================
          STREAMLINED 5-STAGE GUIDED WORKFLOW STEPPER RIBBON
          ==================================================================== */}
      <div
        className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs space-y-3"
        data-testid="streamlined-workflow-stepper"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {STREAMLINED_WORKFLOW_STEPS.map((st) => {
            const isActive = workflowStep === st.step;
            return (
              <button
                key={st.step}
                type="button"
                onClick={() => handleSelectWorkflowStep(st.step)}
                data-testid={`workflow-step-btn-${st.step}`}
                className={`text-left rounded-xl border p-2.5 transition-all flex flex-col justify-between ${
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200/90 bg-slate-50/70 hover:bg-slate-100 text-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold">{st.title}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      isActive ? "bg-emerald-400 text-slate-950" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    Step {st.step}/5
                  </span>
                </div>
                <div
                  className={`text-[10.5px] mt-1 line-clamp-2 ${
                    isActive ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {st.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Project-Specific Reference Blueprints Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">
              {activeProject?.code || "Project"} Reference Blueprints:
            </span>
            {(activeProject?.code || "").includes("NWR") || (activePid || "").includes("nwr") ? (
              <>
                <button
                  type="button"
                  onClick={() => handleApplyBlueprintPreset("nwr_2x25kv_psi_scada")}
                  data-testid="blueprint-nwr-2x25kv-btn"
                  className="rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-950 transition-colors"
                >
                  Reload NWR 2x25kV Railway Blueprint (4 Scott TSS + 23 SP/SSP + Jodhpur SCADA)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyBlueprintPreset("railway_traction_turnkey")}
                  className="rounded-lg border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-950 transition-colors"
                >
                  Standard 132/25kV TSS + Railway OHE + Track Civil
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleApplyBlueprintPreset("ehv_grid_turnkey")}
                  className="rounded-lg border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-950 transition-colors"
                >
                  EHV Grid Substation + Buildings + D/C Line Blueprint
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyBlueprintPreset("civil_building_complex")}
                  className="rounded-lg border border-blue-200 bg-blue-50/80 hover:bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-blue-950 transition-colors"
                >
                  Buildings, Control Room & Civil Complex Blueprint
                </button>
              </>
            )}
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Displaying details strictly for <b className="text-slate-900">{activeProject?.code}</b>
          </span>
        </div>
      </div>

      {/* ====================================================================
          STEP 5: FULL INTERACTIVE PICTORIAL TRACKER & A3 WALL-CHART VIEW
          ==================================================================== */}
      {workflowStep === 5 ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-950">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>
                Step 5 · Live Project Pictorial Execution Tracker & Wall-Chart (100% synced with Steps 1–4)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setWorkflowStep(1)}
              className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white hover:bg-slate-800"
            >
              ← Return to Macro & Micro Design Workbench
            </button>
          </div>
          <PictorialTracker
            cid={cid}
            pid={activePid}
            project={activeProject}
            onProjectUpdated={() => {
              loadVisualTracker(activePid);
              loadPortfolioOverview();
              if (onProjectChanged) onProjectChanged();
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* ================================================================
              LEFT COLUMN (3 COLS): MACRO COMPONENT ARCHITECT
              ================================================================ */}
          <div className="lg:col-span-3 space-y-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                    Project Macro Systems
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Macro Drawing Sheets ({sheets.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMacroForm((f) => ({ ...f, open: !f.open }))}
                  data-testid="add-macro-component-btn"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Macro</span>
                </button>
              </div>

              {/* Add Macro Component Drawer */}
              {macroForm.open && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2.5 text-xs">
                  <div className="font-extrabold text-indigo-950">
                    New Macro Component Sheet
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Macro System Type
                    </label>
                    <select
                      value={macroForm.type}
                      onChange={(e) => {
                        const t = e.target.value;
                        setMacroForm((f) => ({
                          ...f,
                          type: t,
                          component_key:
                            t === "substation"
                              ? "grid_substation_bays"
                              : t === "civil"
                              ? "civil_buildings"
                              : t === "transmission_line"
                              ? "transmission_towers"
                              : "om_patrol",
                        }));
                      }}
                      className={inputCls}
                    >
                      <option value="substation">
                        Substation Switchyard (Bays + Equipments + Civil Buildings)
                      </option>
                      <option value="civil">
                        Civil Works & Buildings Complex (C1–C6 Pictorial Elevations)
                      </option>
                      <option value="transmission_line">
                        Transmission Line / 25kV OHE Corridor (Towers / Masts)
                      </option>
                      <option value="om">
                        Pre-Commissioning Testing, Statutory & O&M Package
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Macro Component Title
                    </label>
                    <input
                      value={macroForm.title}
                      onChange={(e) => setMacroForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="e.g. 220/132kV GIS Substation & Control Building"
                      className={inputCls}
                    />
                  </div>

                  {macroForm.type === "substation" && (
                    <>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Voltage Level
                        </label>
                        <input
                          value={macroForm.voltage}
                          onChange={(e) => setMacroForm((f) => ({ ...f, voltage: e.target.value }))}
                          placeholder="400/220kV or 132/33kV"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Initial Switchyard Bays (Comma-Separated)
                        </label>
                        <textarea
                          rows={2}
                          value={macroForm.bay_names}
                          onChange={(e) => setMacroForm((f) => ({ ...f, bay_names: e.target.value }))}
                          className={`${inputCls} text-xs`}
                        />
                      </div>
                    </>
                  )}

                  {macroForm.type === "transmission_line" && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          No. of Towers
                        </label>
                        <input
                          type="number"
                          value={macroForm.tower_count}
                          onChange={(e) => setMacroForm((f) => ({ ...f, tower_count: e.target.value }))}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Route Length (km)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={macroForm.line_length_km}
                          onChange={(e) => setMacroForm((f) => ({ ...f, line_length_km: e.target.value }))}
                          className={inputCls}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setMacroForm((f) => ({ ...f, open: false }))}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <Btn onClick={handleAddMacroComponent} disabled={saving}>
                      Create Macro Sheet
                    </Btn>
                  </div>
                </div>
              )}

              {/* Macro Component Cards List */}
              <div className="space-y-2">
                {sheets.map((sh, idx) => {
                  const isSelected = sh.id === activeSheet?.id;
                  const typeLabel =
                    sh.type === "substation"
                      ? "Substation (Bays + Equip + Civil)"
                      : sh.type === "civil"
                      ? "Civil & Buildings (C1–C6)"
                      : sh.type === "transmission_line"
                      ? "Transmission Line / OHE"
                      : "O&M / Pre-Commissioning";

                  const microCountLabel =
                    sh.type === "substation"
                      ? `${(sh.bays || []).length} Bays · ${(sh.bays || []).reduce((s, b) => s + (b.equipment || []).length, 0)} Equip · ${(sh.civil_packages || []).length} Civil`
                      : sh.type === "civil"
                      ? `${(sh.packages || []).length} Civil & Building Structures`
                      : sh.type === "transmission_line"
                      ? `${(sh.towers || []).length} Towers · ${sh.line_length_km || 0} km`
                      : `${(sh.packages || []).length} Packages`;

                  return (
                    <div
                      key={sh.id}
                      onClick={() => {
                        setActiveSheetId(sh.id);
                        if (sh.type === "substation") setWorkflowStep(2);
                        else if (sh.type === "civil") setWorkflowStep(3);
                        else if (sh.type === "transmission_line") setWorkflowStep(4);
                      }}
                      data-testid={`macro-sheet-card-${sh.id}`}
                      className={`rounded-xl border p-3 cursor-pointer transition-all ${
                        isSelected
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-slate-50/70 hover:border-slate-300 text-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-extrabold ${
                            isSelected ? "bg-indigo-500 text-white" : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          M{idx + 1} · {typeLabel}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-extrabold tabular-nums ${
                              isSelected ? "text-emerald-400" : "text-slate-900"
                            }`}
                          >
                            {sh.computed_pct ?? 0}%
                          </span>
                          {sheets.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteMacroSheet(sh.id);
                              }}
                              title="Delete Macro Component"
                              className={`p-1 rounded hover:bg-rose-500/20 ${
                                isSelected ? "text-slate-300 hover:text-rose-300" : "text-slate-400 hover:text-rose-600"
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-xs font-bold mt-1.5 line-clamp-2">{sh.title}</div>
                      <div
                        className={`text-[10.5px] mt-1 font-medium ${
                          isSelected ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {microCountLabel}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Civil Pictorial Archetypes Quick Reference Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                9 Civil & Building Pictorial Archetypes
              </div>
              <p className="text-[11px] text-slate-500">
                Every building, transformer foundation, gantry plinth, trench, road, boundary wall, earthing grid, or fire water tank has a dedicated C1–C6 architectural drawing:
              </p>
              <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
                {CIVIL_ARCHETYPE_CATALOG.map((arch) => (
                  <div
                    key={arch.key}
                    className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2 text-[11px]"
                  >
                    <div className="font-bold text-slate-900">{arch.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{arch.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ================================================================
              RIGHT COLUMN (9 COLS): MICRO COMPONENT ENGINEERING WORKBENCH
              ================================================================ */}
          <div className="lg:col-span-9 space-y-4">
            {!activeSheet ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Select or add a Macro Component to design its Micro Components and Pictorial Representation.
              </div>
            ) : (
              <>
                {/* Active Macro Sheet Header & Next-Step Navigation */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-indigo-900">
                          Active Macro Sheet · {activeSheet.type.replace("_", " ")}
                        </span>
                        <Badge tone="green">{activeSheet.computed_pct ?? 0}% Complete</Badge>
                      </div>
                      <h2 className="text-base font-extrabold text-slate-900 mt-1">
                        {activeSheet.title}
                      </h2>
                      <p className="text-xs text-slate-500">{activeSheet.subtitle}</p>
                    </div>

                    {/* For Substation: Toggle between Switchyard Bays/Equipments vs Substation Civil Works */}
                    <div className="flex flex-wrap items-center gap-2">
                      {activeSheet.type === "substation" && (
                        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSubstationDesignTab("bays_equipment");
                              setWorkflowStep(2);
                            }}
                            data-testid="substation-tab-bays-equipment"
                            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                              substationDesignTab === "bays_equipment"
                                ? "bg-slate-900 text-white shadow-2xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            ⚡ Switchyard Bays ({(activeSheet.bays || []).length}) & Equipments (S1–S10)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSubstationDesignTab("substation_civil");
                              setWorkflowStep(3);
                            }}
                            data-testid="substation-tab-civil-buildings"
                            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                              substationDesignTab === "substation_civil"
                                ? "bg-blue-700 text-white shadow-2xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            🏛️ Substation Buildings & Civil Works ({(activeSheet.civil_packages || []).length})
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setWorkflowStep(5)}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 text-xs font-extrabold text-indigo-950 transition-colors"
                      >
                        <span>Step 5: Live Wall-Chart</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* ============================================================
                    WORKBENCH A1: SUBSTATION BAYS & MICRO EQUIPMENTS DESIGNER
                    ============================================================ */}
                {activeSheet.type === "substation" && substationDesignTab === "bays_equipment" && (
                  <div className="space-y-4" data-testid="substation-bays-equipment-workbench">
                    {/* Top Bar: Set Number of Bays OR Add Custom Bay with Template */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            Switchyard Bay Architect — Configure Number of Bays & Bay Templates
                          </h3>
                          <p className="text-xs text-slate-500">
                            Specify total number of bays in the substation or add individual EHV/HV bays with standard equipment line-ups (LA, WT, CVT, ISO, CB, CT, ICT, Reactor, BPI, MK, CRP)
                          </p>
                        </div>

                        {/* Quick Set Number of Bays Control */}
                        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2">
                          <span className="text-xs font-bold text-indigo-950">Total No. of Bays:</span>
                          <input
                            type="number"
                            min={1}
                            max={36}
                            value={batchBayCount}
                            onChange={(e) => setBatchBayCount(Number(e.target.value) || 1)}
                            data-testid="substation-batch-bay-count-input"
                            className="w-16 rounded-lg border border-indigo-300 bg-white px-2 py-1 text-xs font-extrabold text-center text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              executeMicroAction(
                                {
                                  action: "set_bay_count",
                                  bay_count: batchBayCount,
                                  voltage: bayForm.voltage || activeSheet.voltage || "400kV",
                                  bay_template: bayForm.bay_template,
                                  allow_shrink: true,
                                },
                                `Configured Substation to ${batchBayCount} Switchyard Bays`
                              )
                            }
                            data-testid="substation-apply-bay-count-btn"
                            className="rounded-lg bg-indigo-700 hover:bg-indigo-800 px-2.5 py-1 text-xs font-bold text-white transition-colors"
                          >
                            Apply Bay Count
                          </button>
                        </div>
                      </div>

                      {/* Add Individual Bay Form */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Bay Template (Equipment Line-up)
                          </label>
                          <select
                            value={bayForm.bay_template}
                            onChange={(e) => setBayForm((f) => ({ ...f, bay_template: e.target.value }))}
                            className={inputCls}
                          >
                            {BAY_TEMPLATES.map((t) => (
                              <option key={t.key} value={t.key}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Voltage Level
                          </label>
                          <select
                            value={bayForm.voltage}
                            onChange={(e) => setBayForm((f) => ({ ...f, voltage: e.target.value }))}
                            className={inputCls}
                          >
                            <option value="765kV">765kV EHV</option>
                            <option value="400kV">400kV EHV</option>
                            <option value="220kV">220kV HV</option>
                            <option value="132kV">132kV HV</option>
                            <option value="66kV">66kV</option>
                            <option value="33kV">33kV MV</option>
                            <option value="25kV AC">25kV AC Traction</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Bay Code
                          </label>
                          <input
                            value={bayForm.code}
                            onChange={(e) => setBayForm((f) => ({ ...f, code: e.target.value }))}
                            placeholder={`e.g. BAY-40${(activeSheet.bays || []).length + 1}`}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Bay Name / Feeder Designation
                          </label>
                          <input
                            value={bayForm.name}
                            onChange={(e) => setBayForm((f) => ({ ...f, name: e.target.value }))}
                            placeholder="e.g. 400kV 500MVA ICT-3 Bay"
                            className={inputCls}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Initial Progress
                            </label>
                            <select
                              value={bayForm.initial_progress}
                              onChange={(e) =>
                                setBayForm((f) => ({ ...f, initial_progress: e.target.value }))
                              }
                              className={inputCls}
                            >
                              <option value="not_started">0% Blank Design</option>
                              <option value="completed_civil">S1–S2 Plinth & Struct Done</option>
                              <option value="mid_erection">S1–S6 Mid-Erection</option>
                              <option value="commissioned">100% Charged ⚡</option>
                            </select>
                          </div>
                          <Btn
                            onClick={async () => {
                              const data = await executeMicroAction(
                                {
                                  action: "add_bay",
                                  code: bayForm.code || undefined,
                                  name: bayForm.name || undefined,
                                  voltage: bayForm.voltage,
                                  bay_template: bayForm.bay_template,
                                  initial_progress: bayForm.initial_progress,
                                },
                                "Added new Switchyard Bay with full equipment line-up"
                              );
                              setBayForm((f) => ({ ...f, code: "", name: "" }));
                              const updatedSheet = (data?.tracker?.sheets || []).find(
                                (s) => s.id === activeSheet.id
                              );
                              if (updatedSheet?.bays?.length) {
                                setSelectedBayId(
                                  updatedSheet.bays[updatedSheet.bays.length - 1].id
                                );
                              }
                            }}
                            disabled={saving}
                            data-testid="add-switchyard-bay-btn"
                          >
                            + Add Bay
                          </Btn>
                        </div>
                      </div>
                    </div>

                    {/* Bay Selector Pill Strip + Selected Bay Micro Equipment Table */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(activeSheet.bays || []).map((b) => {
                            const isSel = b.id === selectedBay?.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setSelectedBayId(b.id)}
                                data-testid={`select-bay-pill-${b.id}`}
                                className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                                  isSel
                                    ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
                                    : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                                }`}
                              >
                                <span>{b.code}</span>
                                <span
                                  className={`rounded px-1.5 py-0.2 text-[10px] ${
                                    isSel
                                      ? "bg-emerald-500 text-slate-950"
                                      : "bg-slate-200 text-slate-700"
                                  }`}
                                >
                                  {(b.equipment || []).length} Eq · {b.computed_pct ?? 0}%
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {selectedBay && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                executeMicroAction(
                                  {
                                    action: "batch_set_progress",
                                    bay_id: selectedBay.id,
                                    status: "completed",
                                  },
                                  `Marked all equipments in ${selectedBay.code} 100% Charged ⚡`
                                )
                              }
                              className="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900"
                            >
                              100% Charge Bay ⚡
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                executeMicroAction(
                                  { action: "clone_bay", bay_id: selectedBay.id },
                                  `Cloned ${selectedBay.code}`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Clone Bay</span>
                            </button>
                            {(activeSheet.bays || []).length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  executeMicroAction(
                                    { action: "delete_bay", bay_id: selectedBay.id },
                                    `Deleted ${selectedBay.code}`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Bay</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {selectedBay && (
                        <div className="space-y-4">
                          {/* Editable Bay Metadata + Add Micro Equipment Bar */}
                          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center pb-2 border-b border-slate-200/80">
                              <div className="sm:col-span-3">
                                <label className="block text-[10px] font-bold text-slate-500">
                                  Bay Code
                                </label>
                                <input
                                  value={editingBayMeta.code}
                                  onChange={(e) =>
                                    setEditingBayMeta((m) => ({ ...m, code: e.target.value }))
                                  }
                                  className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
                                />
                              </div>
                              <div className="sm:col-span-5">
                                <label className="block text-[10px] font-bold text-slate-500">
                                  Bay Designation / Feeder Name
                                </label>
                                <input
                                  value={editingBayMeta.name}
                                  onChange={(e) =>
                                    setEditingBayMeta((m) => ({ ...m, name: e.target.value }))
                                  }
                                  className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="block text-[10px] font-bold text-slate-500">
                                  Voltage
                                </label>
                                <input
                                  value={editingBayMeta.voltage}
                                  onChange={(e) =>
                                    setEditingBayMeta((m) => ({ ...m, voltage: e.target.value }))
                                  }
                                  className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
                                />
                              </div>
                              <div className="sm:col-span-2 flex items-end justify-end pt-3.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    executeMicroAction(
                                      {
                                        action: "update_bay",
                                        bay_id: selectedBay.id,
                                        code: editingBayMeta.code,
                                        name: editingBayMeta.name,
                                        voltage: editingBayMeta.voltage,
                                      },
                                      `Updated ${editingBayMeta.code}`
                                    )
                                  }
                                  className="h-8 w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 text-xs font-bold text-white"
                                >
                                  Update Bay Info
                                </button>
                              </div>
                            </div>

                            {/* Add Equipment to Selected Bay */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end">
                              <div className="lg:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Add Micro Equipment to {selectedBay.code}
                                </label>
                                <select
                                  value={eqForm.type}
                                  onChange={(e) => {
                                    const found = EQUIPMENT_CATALOG.find(
                                      (c) => c.type === e.target.value
                                    );
                                    setEqForm((f) => ({
                                      ...f,
                                      type: e.target.value,
                                      name: found?.defaultRating || f.name,
                                    }));
                                  }}
                                  className={inputCls}
                                >
                                  {EQUIPMENT_CATALOG.map((c) => (
                                    <option key={c.type} value={c.type}>
                                      {c.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Equipment Tag
                                </label>
                                <input
                                  value={eqForm.tag}
                                  onChange={(e) =>
                                    setEqForm((f) => ({ ...f, tag: e.target.value }))
                                  }
                                  placeholder={`e.g. ${selectedBay.code.split(" ")[0]}-${eqForm.type}`}
                                  className={inputCls}
                                />
                              </div>
                              <div className="lg:col-span-2 flex items-end gap-2">
                                <div className="flex-1">
                                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                    Equipment Rating & Technical Description
                                  </label>
                                  <input
                                    value={eqForm.name}
                                    onChange={(e) =>
                                      setEqForm((f) => ({ ...f, name: e.target.value }))
                                    }
                                    className={inputCls}
                                  />
                                </div>
                                <Btn
                                  onClick={() => {
                                    executeMicroAction(
                                      {
                                        action: "add_equipment",
                                        bay_id: selectedBay.id,
                                        type: eqForm.type,
                                        tag: eqForm.tag || undefined,
                                        name: eqForm.name,
                                      },
                                      `Added ${eqForm.type} to ${selectedBay.code}`
                                    );
                                    setEqForm((f) => ({ ...f, tag: "" }));
                                  }}
                                  disabled={saving}
                                  data-testid="add-bay-equipment-btn"
                                >
                                  + Add Equip
                                </Btn>
                              </div>
                            </div>
                          </div>

                          {/* Micro Equipment S1-S10 Interactive Matrix inside Selected Bay */}
                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-900 text-white text-[10.5px]">
                                  <th className="py-2.5 px-3 font-extrabold">Equip Tag & Type</th>
                                  <th className="py-2.5 px-3 font-extrabold">Technical Rating</th>
                                  {SUBSTATION_STEP_KEYS.map((st) => (
                                    <th
                                      key={st.key}
                                      className="py-2 px-1.5 text-center font-extrabold"
                                      title={`${st.label} (${st.weight}%) — Click header to mark all equipments in bay completed for ${st.key}`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          executeMicroAction(
                                            {
                                              action: "batch_set_progress",
                                              bay_id: selectedBay.id,
                                              step_key: st.key,
                                              status: "completed",
                                            },
                                            `Marked ${st.key} 100% across ${selectedBay.code}`
                                          )
                                        }
                                        className="hover:text-emerald-300"
                                      >
                                        <div>{st.key}</div>
                                        <div className="text-[9px] font-normal text-slate-300">
                                          {st.weight}%
                                        </div>
                                      </button>
                                    </th>
                                  ))}
                                  <th className="py-2.5 px-2 text-right font-extrabold">%</th>
                                  <th className="py-2.5 px-2 text-center font-extrabold">Del</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 bg-white">
                                {(selectedBay.equipment || []).map((eq) => (
                                  <tr key={eq.id} className="hover:bg-slate-50/90">
                                    <td className="py-2 px-3 whitespace-nowrap">
                                      <div className="flex items-center gap-1.5">
                                        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                          {eq.type}
                                        </span>
                                        <span className="font-bold text-slate-900">{eq.tag}</span>
                                      </div>
                                    </td>
                                    <td className="py-2 px-3 max-w-[240px]">
                                      <div className="truncate font-medium text-slate-700" title={eq.name}>
                                        {eq.name}
                                      </div>
                                    </td>
                                    {SUBSTATION_STEP_KEYS.map((st) => {
                                      const status = getStepStatus(eq.steps?.[st.key]);
                                      const badge = STATUS_BADGE[status] || STATUS_BADGE.not_started;
                                      return (
                                        <td key={st.key} className="py-1.5 px-1 text-center">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleToggleElementStep(
                                                activeSheet,
                                                eq,
                                                st.key,
                                                selectedBay.id
                                              )
                                            }
                                            title={`${eq.tag} · ${st.label}: ${badge.label} (Click to cycle status)`}
                                            className={`w-9 rounded border py-1 text-[10px] font-extrabold transition-transform active:scale-95 ${badge.cls}`}
                                          >
                                            {status === "completed"
                                              ? "100"
                                              : status === "in_progress"
                                              ? "50"
                                              : status === "hold"
                                              ? "HLD"
                                              : status === "na"
                                              ? "N/A"
                                              : "0"}
                                          </button>
                                        </td>
                                      );
                                    })}
                                    <td className="py-2 px-2 text-right font-extrabold text-slate-900 tabular-nums">
                                      {eq.computed_pct ?? 0}%
                                    </td>
                                    <td className="py-2 px-2 text-center">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          executeMicroAction(
                                            {
                                              action: "delete_equipment",
                                              bay_id: selectedBay.id,
                                              equipment_id: eq.id,
                                            },
                                            `Removed ${eq.tag}`
                                          )
                                        }
                                        className="text-slate-400 hover:text-rose-600 p-1"
                                        title="Remove Equipment"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ============================================================
                    WORKBENCH A2 & B: SUBSTATION CIVIL WORKS OR CIVIL SHEET
                    (BUILDINGS, FOUNDATIONS, TRENCHES, ROADS, BOUNDARY, EARTH GRID)
                    ============================================================ */}
                {((activeSheet.type === "substation" &&
                  substationDesignTab === "substation_civil") ||
                  activeSheet.type === "civil") && (
                  <div
                    className="space-y-4"
                    data-testid="civil-buildings-foundations-workbench"
                  >
                    {/* Civil & Building Structure Designer Form */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {activeSheet.type === "substation"
                              ? "Substation Buildings, Foundations & Civil Works Pictorial Designer (C1–C6)"
                              : "Project Civil Buildings, Foundations & Infrastructure Pictorial Designer (C1–C6)"}
                          </h3>
                          <p className="text-xs text-slate-500">
                            Design Control Room & GIS Buildings, Power Transformer Rafts & Fire Walls, Switchyard Equipment Plinths, Cable Trenches, Concrete Roads, Boundary Walls, Earthing Grids & Fire Water Tanks in interactive pictorial form.
                          </p>
                        </div>
                      </div>

                      {/* 9 Archetype Visual Selector Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                        {CIVIL_ARCHETYPE_CATALOG.map((arch) => {
                          const isSel = civilForm.civil_archetype === arch.key;
                          return (
                            <button
                              key={arch.key}
                              type="button"
                              onClick={() =>
                                setCivilForm((f) => ({
                                  ...f,
                                  civil_archetype: arch.key,
                                  category: arch.short,
                                  specs: arch.default_specs,
                                }))
                              }
                              data-testid={`select-civil-archetype-${arch.key}`}
                              className={`text-left rounded-xl border p-2.5 transition-all ${
                                isSel
                                  ? "border-blue-700 bg-blue-50/90 ring-2 ring-blue-700/20"
                                  : "border-slate-200 bg-slate-50/60 hover:bg-slate-100"
                              }`}
                            >
                              <div className="text-[11px] font-extrabold text-slate-900">
                                {arch.short}
                              </div>
                              <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                                {arch.default_specs}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Input Fields to Add Building / Civil Structure */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Drawing Code
                          </label>
                          <input
                            value={civilForm.code}
                            onChange={(e) =>
                              setCivilForm((f) => ({ ...f, code: e.target.value }))
                            }
                            placeholder="e.g. BLD-01 or FND-04"
                            className={inputCls}
                          />
                        </div>
                        <div className="lg:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Building / Civil Structure Name
                          </label>
                          <input
                            value={civilForm.name}
                            onChange={(e) =>
                              setCivilForm((f) => ({ ...f, name: e.target.value }))
                            }
                            placeholder="e.g. Main Control Room & SCADA Building (G+1 RCC)"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Technical Specs / Area / Qty
                          </label>
                          <input
                            value={civilForm.specs}
                            onChange={(e) =>
                              setCivilForm((f) => ({ ...f, specs: e.target.value }))
                            }
                            placeholder="e.g. 1,685 Sqm · M30 RCC"
                            className={inputCls}
                          />
                        </div>
                        <div className="flex items-end gap-2">
                          <div className="flex-1">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Budget (₹ Cr)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              value={civilForm.budget_cr}
                              onChange={(e) =>
                                setCivilForm((f) => ({ ...f, budget_cr: e.target.value }))
                              }
                              className={inputCls}
                            />
                          </div>
                          <Btn
                            onClick={() => {
                              if (!civilForm.name.trim()) {
                                toast.error("Enter a building or civil work name");
                                return;
                              }
                              executeMicroAction(
                                {
                                  action:
                                    activeSheet.type === "substation"
                                      ? "add_substation_civil"
                                      : "add_civil_package",
                                  civil_archetype: civilForm.civil_archetype,
                                  code: civilForm.code || undefined,
                                  name: civilForm.name,
                                  category: civilForm.category,
                                  specs: civilForm.specs,
                                  budget_cr: Number(civilForm.budget_cr) || 1.5,
                                },
                                `Added ${civilForm.name} to pictorial design`
                              );
                              setCivilForm((f) => ({ ...f, code: "", name: "" }));
                            }}
                            disabled={saving}
                            data-testid="studio-add-civil-package-btn"
                          >
                            + Add Civil
                          </Btn>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Pictorial Drawings Grid for Civil Works & Buildings */}
                    {(() => {
                      const civilList =
                        activeSheet.type === "substation"
                          ? activeSheet.civil_packages || []
                          : activeSheet.packages || [];

                      return (
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-extrabold text-slate-900">
                                Live Interactive Building & Civil Structure Pictorial Elevations ({civilList.length})
                              </h4>
                              <p className="text-xs text-slate-500">
                                Click any structural layer on any drawing (C1 Excavation/PCC, C2 RCC Footing/Plinth, C3 Superstructure, C4 Roof/MEP, C5 QA Badge, C6 Handover Star ★) to cycle its milestone status, or change its Pictorial Archetype below.
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                            {civilList.map((pkg) => {
                              const currentArch = detectCivilArchetype(pkg);
                              return (
                                <div key={pkg.id} className="space-y-1.5">
                                  <CivilPictorialTileSvg
                                    pkg={pkg}
                                    stepTemplates={templates.CIVIL_CHEVRON_STEPS || CIVIL_STEP_KEYS}
                                    onSelectStep={(p, stepKey) =>
                                      handleToggleElementStep(activeSheet, p, stepKey)
                                    }
                                  />
                                  {/* Micro Controls for each Civil Pictorial Card: Change Archetype or Delete */}
                                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px]">
                                    <select
                                      value={currentArch}
                                      onChange={(e) =>
                                        executeMicroAction(
                                          {
                                            action:
                                              activeSheet.type === "substation"
                                                ? "update_substation_civil"
                                                : "update_civil_package",
                                            package_id: pkg.id,
                                            civil_archetype: e.target.value,
                                          },
                                          `Updated ${pkg.code} pictorial drawing archetype`
                                        )
                                      }
                                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-800 flex-1"
                                    >
                                      {CIVIL_ARCHETYPE_CATALOG.map((a) => (
                                        <option key={a.key} value={a.key}>
                                          Drawing: {a.short}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        executeMicroAction(
                                          {
                                            action:
                                              activeSheet.type === "substation"
                                                ? "delete_substation_civil"
                                                : "delete_civil_package",
                                            package_id: pkg.id,
                                          },
                                          `Removed ${pkg.code}`
                                        )
                                      }
                                      className="text-slate-400 hover:text-rose-600 p-1"
                                      title="Delete Civil Structure"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* ============================================================
                    WORKBENCH C: TRANSMISSION LINE / OHE CORRIDOR DESIGNER
                    ============================================================ */}
                {activeSheet.type === "transmission_line" && (
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          Transmission Line / OHE Tower Schedule Designer ({(activeSheet.towers || []).length} Towers)
                        </h3>
                        <p className="text-xs text-slate-500">
                          Batch-set total tower count, batch-paint tower ranges, or add custom Suspension/Tension/Angle/Pile Towers with spans and crossings
                        </p>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
                        <span className="text-xs font-bold text-amber-950">Total Towers:</span>
                        <input
                          type="number"
                          min={2}
                          max={200}
                          value={batchTowerCount}
                          onChange={(e) => setBatchTowerCount(Number(e.target.value) || 10)}
                          className="w-16 rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-extrabold text-center text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            executeMicroAction(
                              {
                                action: "set_tower_count",
                                tower_count: batchTowerCount,
                                allow_shrink: true,
                              },
                              `Updated Transmission Line to ${batchTowerCount} Towers`
                            )
                          }
                          className="rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-xs font-bold text-white transition-colors"
                        >
                          Apply Tower Count
                        </button>
                      </div>
                    </div>

                    {/* Batch Range Milestone Progress Updater for Towers */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800">
                        Batch Update Tower Range Progress:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span>From Tower #</span>
                        <input
                          type="number"
                          min={1}
                          value={towerBatchRange.from}
                          onChange={(e) =>
                            setTowerBatchRange((r) => ({ ...r, from: Number(e.target.value) || 1 }))
                          }
                          className="w-16 rounded border border-slate-300 bg-white px-2 py-1 font-bold text-center"
                        />
                        <span>to #</span>
                        <input
                          type="number"
                          min={1}
                          value={towerBatchRange.to}
                          onChange={(e) =>
                            setTowerBatchRange((r) => ({ ...r, to: Number(e.target.value) || 10 }))
                          }
                          className="w-16 rounded border border-slate-300 bg-white px-2 py-1 font-bold text-center"
                        />
                        <select
                          value={towerBatchRange.step_key}
                          onChange={(e) =>
                            setTowerBatchRange((r) => ({ ...r, step_key: e.target.value }))
                          }
                          className="rounded border border-slate-300 bg-white px-2 py-1 font-bold"
                        >
                          <option value="excavation">L4 Excavation</option>
                          <option value="foundation">L5 Foundation</option>
                          <option value="erection">L6 Superstructure Erection</option>
                          <option value="tack_welding">L7 Tack Welding ★</option>
                          <option value="earthing">L8 Tower Earthing</option>
                          <option value="stringing">L9 Conductor Stringing</option>
                          <option value="testing">L10 Pre-Comm Testing</option>
                          <option value="commissioning">L11 Charged ⚡</option>
                        </select>
                        <select
                          value={towerBatchRange.status}
                          onChange={(e) =>
                            setTowerBatchRange((r) => ({ ...r, status: e.target.value }))
                          }
                          className="rounded border border-slate-300 bg-white px-2 py-1 font-bold"
                        >
                          <option value="completed">100% Completed</option>
                          <option value="in_progress">50% In Progress</option>
                          <option value="hold">HOLD</option>
                          <option value="not_started">0% Not Started</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            executeMicroAction(
                              {
                                action: "batch_set_progress",
                                from_tower: towerBatchRange.from,
                                to_tower: towerBatchRange.to,
                                step_key: towerBatchRange.step_key,
                                status: towerBatchRange.status,
                              },
                              `Updated Towers T${towerBatchRange.from}–T${towerBatchRange.to}`
                            )
                          }
                          className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1 font-bold text-white"
                        >
                          Apply to Range
                        </button>
                      </div>
                    </div>

                    {/* Add Individual Tower Form */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Tower Type
                        </label>
                        <select
                          value={towerForm.tower_type}
                          onChange={(e) =>
                            setTowerForm((f) => ({ ...f, tower_type: e.target.value }))
                          }
                          className={inputCls}
                        >
                          <option value="DA">DA (0°–2° Suspension)</option>
                          <option value="DB">DB (2°–15° Small Angle)</option>
                          <option value="DC">DC (15°–30° Med Angle)</option>
                          <option value="DD">DD (30°–60°/Dead-End)</option>
                          <option value="PORTAL">Gantry / OHE Portal</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Body Extension (m)
                        </label>
                        <select
                          value={towerForm.body_ext}
                          onChange={(e) =>
                            setTowerForm((f) => ({ ...f, body_ext: Number(e.target.value) }))
                          }
                          className={inputCls}
                        >
                          <option value={0}>+0m Standard</option>
                          <option value={3}>+3m Extension</option>
                          <option value={6}>+6m Extension</option>
                          <option value={9}>+9m River/Rly Ext</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Foundation Class
                        </label>
                        <select
                          value={towerForm.foundation_class}
                          onChange={(e) =>
                            setTowerForm((f) => ({ ...f, foundation_class: e.target.value }))
                          }
                          className={inputCls}
                        >
                          <option value="N">Normal Dry (N)</option>
                          <option value="W">Wet / High Water (W)</option>
                          <option value="DFR">Dry Fissured Rock (DFR)</option>
                          <option value="P">Deep Pile Foundation (P)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Span Ahead (m)
                        </label>
                        <input
                          type="number"
                          value={towerForm.span_ahead_m}
                          onChange={(e) =>
                            setTowerForm((f) => ({ ...f, span_ahead_m: Number(e.target.value) }))
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Crossing Badge
                        </label>
                        <input
                          value={towerForm.crossing}
                          onChange={(e) =>
                            setTowerForm((f) => ({ ...f, crossing: e.target.value }))
                          }
                          placeholder="e.g. NH-16, River, Rly"
                          className={inputCls}
                        />
                      </div>
                      <Btn
                        onClick={() =>
                          executeMicroAction(
                            {
                              action: "add_tower",
                              ...towerForm,
                            },
                            `Added Tower T${(activeSheet.towers || []).length + 1}`
                          )
                        }
                        disabled={saving}
                      >
                        + Append Tower
                      </Btn>
                    </div>

                    {/* Compact Interactive Tower Schedule Preview */}
                    <div className="max-h-[400px] overflow-y-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-900 text-white sticky top-0">
                          <tr>
                            <th className="py-2 px-3">Tower</th>
                            <th className="py-2 px-2">Type / Ext</th>
                            <th className="py-2 px-2">Fnd</th>
                            <th className="py-2 px-2">Span</th>
                            <th className="py-2 px-2">Crossing</th>
                            <th className="py-2 px-2">Progress</th>
                            <th className="py-2 px-2 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {(activeSheet.towers || []).map((tw) => (
                            <tr key={tw.id} className="hover:bg-slate-50">
                              <td className="py-1.5 px-3 font-extrabold text-slate-900">
                                {tw.code} ({tw.ap_code})
                              </td>
                              <td className="py-1.5 px-2">
                                {tw.tower_type} {tw.body_ext > 0 ? `+${tw.body_ext}m` : "+0"}
                              </td>
                              <td className="py-1.5 px-2 font-bold">{tw.foundation_class}</td>
                              <td className="py-1.5 px-2">{tw.span_ahead_m}m</td>
                              <td className="py-1.5 px-2 text-amber-700 font-bold">
                                {tw.crossing || "—"}
                              </td>
                              <td className="py-1.5 px-2 font-extrabold text-emerald-700">
                                {tw.computed_pct ?? 0}%
                              </td>
                              <td className="py-1.5 px-2 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    executeMicroAction(
                                      { action: "delete_tower", tower_id: tw.id },
                                      `Removed ${tw.code}`
                                    )
                                  }
                                  className="text-slate-400 hover:text-rose-600 p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
