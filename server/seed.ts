import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import {
  ROLES_SEED,
  SOOTHING_THEMES,
  uid,
  now,
  today,
  num,
  computePreCosting,
  LINE_MILESTONES,
  SUBSTATION_STEPS,
  CIVIL_CHEVRON_STEPS,
  OM_TRACKER_STEPS,
  RAILWAY_OHE_STEPS,
  CIVIL_ROADS_TRACK_STEPS,
  RAILWAY_ST_STEPS,
  VISUAL_COMPONENT_CATALOG,
  makeStepRecord,
  type VisualStatus,
  type VisualStepTemplate,
} from "./core.ts";
import {
  buildNwrLuniBhildiRailwayVisualTracker,
  ensureNwrLuniBhildiRailwayProject,
} from "./nwr_railway_seed.ts";

export { buildNwrLuniBhildiRailwayVisualTracker, ensureNwrLuniBhildiRailwayProject };

const DATA_FILE = path.join(os.tmpdir(), "jkee_erp_store_v3_nwr.json");

export interface DbStore {
  companies: Record<string, any>[];
  roles: Record<string, any>[];
  users: Record<string, any>[];
  sessions: Record<string, any>[];
  login_history: Record<string, any>[];
  delegations: Record<string, any>[];
  counters: Record<string, number>;
  audit: Record<string, any>[];
  approvals: Record<string, any>[];
  vendor_links: Record<string, any>[];
  files: Record<string, any>[];
  doc_verifications: Record<string, any>[];
  import_log: Record<string, any>[];
  idempotency_keys: Record<string, any>;
  tenant: Record<string, Record<string, Record<string, any>[]>>;
}

export const db: DbStore = {
  companies: [],
  roles: [],
  users: [],
  sessions: [],
  login_history: [],
  delegations: [],
  counters: {},
  audit: [],
  approvals: [],
  vendor_links: [],
  files: [],
  doc_verifications: [],
  import_log: [],
  idempotency_keys: {},
  tenant: {},
};

export function col(cid: string, reg: string): Record<string, any>[] {
  if (!db.tenant[cid]) db.tenant[cid] = {};
  if (!db.tenant[cid][reg]) db.tenant[cid][reg] = [];
  return db.tenant[cid][reg];
}

let saveTimer: NodeJS.Timeout | null = null;
export function persistDb() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(db), "utf8");
    } catch {
      // ignore disk write issues
    }
  }, 1500);
}

export function hashPw(pw: string): string {
  return crypto.createHash("sha256").update(`jkee:${pw}`).digest("hex");
}

function addDays(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

export const DEFAULT_TEMPLATES = [
  {
    kind: "po",
    name: "Standard Purchase Order (EN)",
    language: "en",
    subject: "Purchase Order {{ rec.number }} from {{ company.name }}",
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a">
  <div style="border-bottom:3px solid {{ company.theme.primary }};padding-bottom:12px;margin-bottom:16px;display:flex;justify-content:space-between">
    <div>
      <h1 style="margin:0;color:{{ company.theme.primary }};font-size:20px">{{ company.name }}</h1>
      <div style="font-size:12px;color:#475569">{{ company.address }}</div>
    </div>
    <div style="text-align:right">
      <div style="font-weight:700;font-size:16px">PURCHASE ORDER</div>
      <div style="font-size:12px">{{ rec.number }} · Date: {{ rec.date }}</div>
    </div>
  </div>
  <p style="font-size:13px"><b>Vendor:</b> {{ rec.vendor_name }} &nbsp;|&nbsp; <b>Delivery Date:</b> {{ rec.delivery_date }} &nbsp;|&nbsp; <b>Payment Terms:</b> {{ rec.payment_terms }}</p>
  <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:12px" border="1" cellpadding="6">
    <thead style="background:#f1f5f9"><tr><th align="left">Description</th><th>UOM</th><th align="right">Qty</th><th align="right">Rate</th><th align="right">Amount</th></tr></thead>
    <tbody>{% for it in rec.get('items', []) %}<tr><td>{{ it.desc }}</td><td align="center">{{ it.uom }}</td><td align="right">{{ it.qty }}</td><td align="right">{{ it.rate|inr }}</td><td align="right">{{ it.amount|inr }}</td></tr>{% endfor %}</tbody>
  </table>
  <div style="text-align:right;margin-top:14px;font-size:13px">
    <div>Subtotal: <b>{{ rec.subtotal|inr }}</b></div>
    <div>GST: <b>{{ rec.gst_amount|inr }}</b></div>
    <div style="font-size:15px;margin-top:4px">Total Payable: <b>{{ rec.total|inr }}</b></div>
  </div>
</div>`,
  },
  {
    kind: "ra_bill",
    name: "Standard RA Bill Abstract (EN)",
    language: "en",
    subject: "RA Bill {{ rec.number }} — {{ company.name }}",
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a">
  <div style="border-bottom:3px solid {{ company.theme.primary }};padding-bottom:12px;margin-bottom:16px">
    <h1 style="margin:0;color:{{ company.theme.primary }};font-size:20px">{{ company.name }}</h1>
    <div style="font-size:14px;font-weight:600;margin-top:4px">RUNNING ACCOUNT BILL · {{ rec.number }}</div>
    <div style="font-size:12px;color:#475569">Bill Date: {{ rec.bill_date }} · Client: {{ rec.client }}</div>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:12px" border="1" cellpadding="6">
    <thead style="background:#f1f5f9"><tr><th align="left">WBS / Description</th><th>UOM</th><th align="right">Prev Qty</th><th align="right">Curr Qty</th><th align="right">Cum Qty</th><th align="right">Rate</th><th align="right">Amount</th></tr></thead>
    <tbody>{% for it in rec.get('lines', []) %}<tr><td>{{ it.description }}</td><td align="center">{{ it.uom }}</td><td align="right">{{ it.previous_qty }}</td><td align="right">{{ it.current_qty }}</td><td align="right">{{ it.cumulative_qty }}</td><td align="right">{{ it.rate|inr }}</td><td align="right">{{ it.amount|inr }}</td></tr>{% endfor %}</tbody>
  </table>
  <div style="text-align:right;margin-top:14px;font-size:13px">
    <div>Gross Work Value: <b>{{ rec.gross|inr }}</b></div>
    <div>GST ({{ rec.gst_pct }}%): <b>{{ rec.gst|inr }}</b></div>
    <div>Invoice Total: <b>{{ rec.invoice_total|inr }}</b></div>
    <div>Total Deductions (Retention/TDS/Cess/Mob): <b>{{ rec.total_deductions|inr }}</b></div>
    <div style="font-size:15px;margin-top:4px;color:{{ company.theme.primary }}">Net Payable: <b>{{ rec.net_payable|inr }}</b></div>
  </div>
</div>`,
  },
  {
    kind: "rfq",
    name: "Request for Quotation (RFQ)",
    language: "en",
    subject: "RFQ {{ rec.number }} — Quotation invited by {{ company.name }}",
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a">
  <h1 style="margin:0;color:{{ company.theme.primary }};font-size:20px">{{ company.name }}</h1>
  <h2 style="font-size:15px;margin:8px 0">REQUEST FOR QUOTATION: {{ rec.number }}</h2>
  <p style="font-size:12px;color:#475569">Title: {{ rec.title }} · Quote Due By: <b>{{ rec.due_date }}</b> · Delivery Location: {{ rec.delivery_location }}</p>
  <table style="width:100%;border-collapse:collapse;font-size:12px" border="1" cellpadding="6">
    <thead style="background:#f1f5f9"><tr><th align="left">Item Description</th><th>UOM</th><th align="right">Required Qty</th></tr></thead>
    <tbody>{% for it in rec.get('items', []) %}<tr><td>{{ it.desc }}</td><td align="center">{{ it.uom }}</td><td align="right">{{ it.qty }}</td></tr>{% endfor %}</tbody>
  </table>
  <p style="font-size:12px;margin-top:14px">Terms: {{ rec.terms }}</p>
</div>`,
  },
  {
    kind: "invoice",
    name: "GST Tax Invoice",
    language: "en",
    subject: "Tax Invoice {{ rec.number }} from {{ company.name }}",
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a">
  <h1 style="margin:0;color:{{ company.theme.primary }};font-size:20px">{{ company.name }}</h1>
  <div style="font-size:14px;font-weight:700;margin:8px 0">TAX INVOICE · {{ rec.number }}</div>
  <p style="font-size:12px">Client: <b>{{ rec.client }}</b> (GSTIN: {{ rec.client_gstin }}) · Date: {{ rec.date }}</p>
  <div style="margin-top:12px;font-size:13px">
    <div>Taxable Value: <b>{{ rec.taxable|inr }}</b></div>
    <div>GST (18%): <b>{{ rec.gst_amount|inr }}</b></div>
    <div style="font-size:15px;margin-top:6px">Invoice Total: <b>{{ rec.total|inr }}</b></div>
  </div>
</div>`,
  },
  {
    kind: "wo",
    name: "Subcontractor Work Order",
    language: "en",
    subject: "Work Order {{ rec.number }} — {{ company.name }}",
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a">
  <h1 style="margin:0;color:{{ company.theme.primary }};font-size:20px">{{ company.name }}</h1>
  <div style="font-size:14px;font-weight:700;margin:8px 0">SUBCONTRACT WORK ORDER · {{ rec.number }}</div>
  <p style="font-size:12px">Date: {{ rec.date }} · Retention: {{ rec.retention_pct }}%</p>
  <table style="width:100%;border-collapse:collapse;font-size:12px" border="1" cellpadding="6">
    <thead style="background:#f1f5f9"><tr><th align="left">Work Description</th><th>UOM</th><th align="right">Qty</th><th align="right">Rate</th></tr></thead>
    <tbody>{% for it in rec.get('items', []) %}<tr><td>{{ it.desc }}</td><td align="center">{{ it.uom }}</td><td align="right">{{ it.qty }}</td><td align="right">{{ it.rate|inr }}</td></tr>{% endfor %}</tbody>
  </table>
  <div style="text-align:right;margin-top:12px;font-size:14px">Total WO Value: <b>{{ rec.total|inr }}</b></div>
</div>`,
  },
  {
    kind: "dpr",
    name: "Daily Progress Report (DPR)",
    language: "en",
    subject: "DPR {{ rec.number }} — {{ company.name }}",
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a">
  <h1 style="margin:0;color:{{ company.theme.primary }};font-size:20px">{{ company.name }}</h1>
  <div style="font-size:14px;font-weight:700;margin:8px 0">DAILY PROGRESS REPORT · {{ rec.number }}</div>
  <p style="font-size:12px">Date: {{ rec.date }} · Weather: {{ rec.weather }} · Manpower: {{ rec.manpower }}</p>
  <p style="font-size:12px">Remarks: {{ rec.remarks }}</p>
</div>`,
  },
  {
    kind: "email",
    name: "Vendor RFQ Invitation Email (EN/HI)",
    language: "en",
    subject: "RFQ {{ rec.number }} — {{ company.name }} invites your quotation",
    html: `Dear {{ vendor_name }},\n\nYou are invited to submit your competitive quotation for {{ rec.number }} ({{ rec.title }}) by {{ rec.due_date }}.\n\nPlease use your secure vendor portal link or reply to this email with your item-wise rates.\n\nWarm regards,\nProcurement Cell — {{ company.name }}`,
  },
];

export function initSeed() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
      if (loaded && Array.isArray(loaded.companies) && loaded.companies.length > 0) {
        Object.assign(db, loaded);
        for (const comp of db.companies) {
          ensureNwrLuniBhildiRailwayProject(comp.id, comp.short_code || "JKEE", col);
        }
        return;
      }
    } catch {
      // Fall through to fresh seed
    }
  }

  // 1. Seed Roles
  const roleIdByName: Record<string, string> = {};
  for (const [name, cfg] of Object.entries(ROLES_SEED)) {
    const rid = uid();
    roleIdByName[name] = rid;
    db.roles.push({
      id: rid,
      name,
      modules: cfg.modules,
      masked_fields: cfg.masked_fields,
      hidden_tabs: cfg.hidden_tabs,
    });
  }

  // 2. Seed Companies
  const jkee = {
    id: "c_jkee",
    name: "JK Electro Engineering Pvt Ltd",
    short_code: "JKEE",
    legal_type: "Pvt Ltd",
    cin: "U31100JK2015PTC004521",
    pan: "AABCJ4521K",
    tan: "JMUJ04521B",
    address: "Industrial Estate Gangyal, Jammu, J&K 180010",
    states: ["JK", "OD", "HP", "PB", "UT", "HR", "DL"],
    gstins: [
      { state: "JK", gstin: "01AABCJ4521K1Z5", address: "Gangyal, Jammu" },
      { state: "OD", gstin: "21AABCJ4521K1Z9", address: "Saheed Nagar, Bhubaneswar, Odisha" },
      { state: "HP", gstin: "02AABCJ4521K1Z3", address: "Parwanoo, Solan" },
      { state: "PB", gstin: "03AABCJ4521K1Z1", address: "Phase 8B, Mohali" },
      { state: "UT", gstin: "05AABCJ4521K1ZX", address: "SIDCUL, Haridwar" },
    ],
    banks: [{ bank: "J&K Bank", branch: "Gangyal Industrial", account_no: "0021010100004521", ifsc: "JAKA0GANGYA" }],
    signatories: [{ name: "Rajesh Sharma", designation: "Managing Director" }],
    fy_start: "04-01",
    numbering_prefix: "JKEE",
    theme: { preset: "nordic-slate", ...SOOTHING_THEMES["nordic-slate"] },
    active_modules: Object.keys(ROLES_SEED["Super Admin"].modules),
    closed_periods: [],
    created_at: now(),
  };

  const jkpg = {
    id: "c_jkpg",
    name: "JK Powergrid Infra LLP",
    short_code: "JKPG",
    legal_type: "LLP",
    cin: "AAJ-8821",
    pan: "AAFFJ8821P",
    tan: "JMUJ08821C",
    address: "2nd Floor, Bahu Plaza, Jammu, J&K 180012",
    states: ["JK", "HP", "PB", "HR"],
    gstins: [
      { state: "JK", gstin: "01AAFFJ8821P1Z9", address: "Bahu Plaza, Jammu" },
      { state: "PB", gstin: "03AAFFJ8821P1Z5", address: "Ludhiana" },
    ],
    banks: [{ bank: "HDFC Bank", branch: "Bahu Plaza", account_no: "50200045112289", ifsc: "HDFC0001245" }],
    signatories: [{ name: "Vikram Dogra", designation: "Designated Partner" }],
    fy_start: "04-01",
    numbering_prefix: "JKPG",
    theme: { preset: "sage-sanctuary", ...SOOTHING_THEMES["sage-sanctuary"] },
    active_modules: Object.keys(ROLES_SEED["Super Admin"].modules),
    closed_periods: [],
    created_at: now(),
  };

  db.companies.push(jkee, jkpg);

  // 3. Seed Users (Note: Director & MD are unified as same person/role)
  const usersSpec = [
    ["admin@jkeepl.in", "Admin@2026#", "Rajesh Sharma (Super Admin / MD)", ["Super Admin", "Director"], ["*"], {}, true],
    ["admin@jkee.in", "Admin@123", "Rajesh Sharma (Super Admin / MD)", ["Super Admin", "Director"], ["*"], {}, true],
    ["director@jkeepl.in", "Demo@2026#", "Vikram Dogra (Director & MD)", ["Director"], ["c_jkee", "c_jkpg"], {}, false],
    ["director@jkee.in", "Demo@123", "Vikram Dogra (Director & MD)", ["Director"], ["c_jkee", "c_jkpg"], {}, false],
    ["tender@jkeepl.in", "Demo@2026#", "Anil Verma (Tendering Head)", ["Tendering Head"], ["c_jkee", "c_jkpg"], {}, false],
    ["tender@jkee.in", "Demo@123", "Anil Verma (Tendering Head)", ["Tendering Head"], ["c_jkee", "c_jkpg"], {}, false],
    ["pm@jkeepl.in", "Demo@2026#", "Suresh Raina (PM Jammu)", ["Project Manager"], ["c_jkee"], { states: ["JK"] }, false],
    ["pm.jammu@jkee.in", "Demo@123", "Suresh Raina (PM Jammu)", ["Project Manager"], ["c_jkee"], { states: ["JK"] }, false],
    ["site@jkeepl.in", "Demo@2026#", "Tariq Lone (Site Eng)", ["Site Engineer"], ["c_jkee"], { states: ["JK"] }, false],
    ["site.kishtwar@jkee.in", "Demo@123", "Tariq Lone (Site Eng)", ["Site Engineer"], ["c_jkee"], { states: ["JK"] }, false],
    ["procurement@jkeepl.in", "Demo@2026#", "Meena Kumari (Procurement Head)", ["Procurement Head"], ["c_jkee", "c_jkpg"], {}, false],
    ["purchase@jkee.in", "Demo@123", "Meena Kumari (Procurement Head)", ["Procurement Head"], ["c_jkee", "c_jkpg"], {}, false],
    ["store@jkeepl.in", "Demo@2026#", "Deepak Thakur (Store Keeper)", ["Store Keeper"], ["c_jkee"], {}, false],
    ["store@jkee.in", "Demo@123", "Deepak Thakur (Store Keeper)", ["Store Keeper"], ["c_jkee"], {}, false],
    ["hr@jkeepl.in", "Demo@2026#", "Priya Bakshi (HR Manager)", ["HR Manager"], ["c_jkee", "c_jkpg"], {}, false],
    ["hr@jkee.in", "Demo@123", "Priya Bakshi (HR Manager)", ["HR Manager"], ["c_jkee", "c_jkpg"], {}, false],
    ["accounts@jkeepl.in", "Demo@2026#", "CA Rakesh Gupta (Accounts Head)", ["Accounts Head"], ["c_jkee", "c_jkpg"], {}, false],
    ["accounts@jkee.in", "Demo@123", "CA Rakesh Gupta (Accounts Head)", ["Accounts Head"], ["c_jkee", "c_jkpg"], {}, false],
    ["safety@jkee.in", "Demo@123", "Imran Khan (Safety Officer)", ["Safety Officer"], ["c_jkee"], {}, false],
    ["auditor@jkee.in", "Demo@123", "KPMG Audit Team (Read-Only)", ["Auditor"], ["c_jkee", "c_jkpg"], {}, false],
    ["client@demo.in", "Demo@2026#", "Executive Engineer JKPDD (Client)", ["Client"], ["c_jkee"], { project_ids: ["p_jkee_1"] }, false],
    ["client.jkpdd@gov.in", "Demo@123", "Executive Engineer JKPDD (Client)", ["Client"], ["c_jkee"], { project_ids: ["p_jkee_1"] }, false],
    ["subcontractor@jkee.in", "Demo@123", "Chenab Valley Electrical Works (Subcontractor)", ["Subcontractor"], ["c_jkee"], { project_ids: ["p_jkee_1"] }, false],
  ] as const;

  for (const [email, pw, name, rnames, cids, scope, is_super] of usersSpec) {
    const isSub = (rnames as readonly string[]).includes("Subcontractor");
    db.users.push({
      id: uid(),
      email,
      password_hash: hashPw(pw),
      name,
      roles: rnames.map((r) => roleIdByName[r]),
      company_ids: [...cids],
      scope,
      is_super,
      ...(isSub ? { subcontractor_id: "c_jkee_sub1", subcontractor_name: "Chenab Valley Electrical Works" } : {}),
      created_at: now(),
    });
  }

  // 4. Seed Tenant Data for both companies
  for (const [cid, prefix] of [
    ["c_jkee", "JKEE"],
    ["c_jkpg", "JKPG"],
  ] as const) {
    // Products
    const products = [
      { id: `${cid}_pr1`, code: "TR-33-5MVA", name: "33/11kV 5MVA Power Transformer (ONAN, Copper)", uom: "Nos", category: "Transformer", hsn: "8504", std_rate: 4850000, gst_pct: 18, reorder_level: 1, reorder_qty: 2, last_po_rate: 4720000, status: "Active", created_at: now() },
      { id: `${cid}_pr2`, code: "VCB-33KV", name: "33kV Outdoor Porcelain Clad VCB Panel 1250A", uom: "Nos", category: "Switchgear", hsn: "8535", std_rate: 385000, gst_pct: 18, reorder_level: 3, reorder_qty: 6, last_po_rate: 375000, status: "Active", created_at: now() },
      { id: `${cid}_pr3`, code: "XLPE-33-300", name: "33kV 3C×300 sqmm XLPE Armoured Aluminium Cable", uom: "KM", category: "Cable", hsn: "8544", std_rate: 1680000, gst_pct: 18, reorder_level: 5, reorder_qty: 10, last_po_rate: 1640000, status: "Active", created_at: now() },
      { id: `${cid}_pr4`, code: "ACSR-DOG", name: "ACSR Dog Conductor 100 sqmm", uom: "KM", category: "Conductor", hsn: "7614", std_rate: 94000, gst_pct: 18, reorder_level: 20, reorder_qty: 50, last_po_rate: 91500, status: "Active", created_at: now() },
      { id: `${cid}_pr5`, code: "POLE-9M-PSC", name: "9m PSC Pole 200kg WL", uom: "Nos", category: "Poles & Towers", hsn: "6810", std_rate: 5200, gst_pct: 18, reorder_level: 100, reorder_qty: 300, last_po_rate: 5050, status: "Active", created_at: now() },
      { id: `${cid}_pr6`, code: "LA-30KV", name: "30kV 10kA Station Class Lightning Arrester", uom: "Set", category: "Protection", hsn: "8535", std_rate: 28000, gst_pct: 18, reorder_level: 10, reorder_qty: 25, last_po_rate: 27200, status: "Active", created_at: now() },
      { id: `${cid}_pr7`, code: "CEM-OPC53", name: "OPC 53 Grade Cement (50kg bag)", uom: "Bag", category: "Civil", hsn: "2523", std_rate: 390, gst_pct: 28, reorder_level: 500, reorder_qty: 1000, last_po_rate: 382, status: "Active", created_at: now() },
      { id: `${cid}_pr8`, code: "TMT-FE500", name: "TMT Bar Fe500D (Assorted Dia)", uom: "MT", category: "Civil", hsn: "7214", std_rate: 62500, gst_pct: 18, reorder_level: 15, reorder_qty: 30, last_po_rate: 61800, status: "Active", created_at: now() },
    ];
    col(cid, "products").push(...products);

    // Vendors
    const vendors = [
      { id: `${cid}_v1`, number: `${prefix}/VEN/0001`, name: "Crompton Greaves Consumer Electricals", gstin: "27AAACC1206D1ZM", pan: "AAACC1206D", category: "Transformer & Switchgear", state: "MH", email: "tenders@cgglobal.com", phone: "9820112233", contact_person: "Arun Nair", bank_account: "000405001122", ifsc: "ICIC0000004", msme: "No", rating: 4.7, status: "Active", created_at: now() },
      { id: `${cid}_v2`, number: `${prefix}/VEN/0002`, name: "Polycab India Ltd", gstin: "24AAACP3682N1Z2", pan: "AAACP3682N", category: "Cables & Conductors", state: "GJ", email: "epc.north@polycab.com", phone: "9876501234", contact_person: "Sandeep Malhotra", bank_account: "012345678901", ifsc: "HDFC0000240", msme: "No", rating: 4.8, status: "Active", created_at: now() },
      { id: `${cid}_v3`, number: `${prefix}/VEN/0003`, name: "KEI Industries Ltd", gstin: "07AAACK1310J1Z4", pan: "AAACK1310J", category: "Cables & Conductors", state: "DL", email: "inst.north@kei-ind.com", phone: "9811223344", contact_person: "Rohit Khanna", bank_account: "91102003456789", ifsc: "UTIB0000055", msme: "No", rating: 4.5, status: "Active", created_at: now() },
      { id: `${cid}_v4`, number: `${prefix}/VEN/0004`, name: "Himalayan Precast & Poles Pvt Ltd", gstin: "01AABCH7712F1Z8", pan: "AABCH7712F", category: "Poles & Civil", state: "JK", email: "sales@himalayanprecast.in", phone: "9419122334", contact_person: "Mohd. Ashraf", bank_account: "0021040100099112", ifsc: "JAKA0GANGYA", msme: "Yes", rating: 4.2, status: "Active", created_at: now() },
      { id: `${cid}_v5`, number: `${prefix}/VEN/0005`, name: "ABB India Ltd (Distribution Automation)", gstin: "29AAACA3834B1Z2", pan: "AAACA3834B", category: "Switchgear", state: "KA", email: "utility.quotes@in.abb.com", phone: "9900112233", contact_person: "Karthik Rao", bank_account: "000205009988", ifsc: "CITIN000002", msme: "No", rating: 4.9, status: "Active", created_at: now() },
    ];
    col(cid, "vendors").push(...vendors);

    // Subcontractors
    const subs = [
      { id: `${cid}_sub1`, name: "Chenab Valley Electrical Works", gstin: "01AABFC4411K1Z2", trade: "Line Erection & Stringing", state: "JK", phone: "9419188776", email: "chenabworks@gmail.com", performance_score: 86, status: "Active", created_at: now() },
      { id: `${cid}_sub2`, name: "Shivalik Civil Foundations Co", gstin: "02AABFS9912M1Z4", trade: "Substation Civil & Tower Footings", state: "HP", phone: "9816044556", email: "shivalikcivil@gmail.com", performance_score: 78, status: "Active", created_at: now() },
    ];
    col(cid, "subcontractors").push(...subs);

    // Pre-costed BOQ items for Tender 1 (with 5 cost heads + margin)
    const boq1Raw = [
      { id: "b1", code: "1.01", desc: "Supply of 33/11kV 5MVA Power Transformer (ONAN, Copper)", uom: "Nos", qty: 2, est_rate: 4850000, locked_rate: 4680000, locked_vendor_id: `${cid}_v1`, material: 4680000, labour: 120000, subcontractor: 180000, equipment: 90000, overheads: 150000, margin_pct: 12 },
      { id: "b2", code: "1.02", desc: "Supply & Erection of 33kV Outdoor VCB Panel 1250A", uom: "Nos", qty: 6, est_rate: 385000, locked_rate: 365000, locked_vendor_id: `${cid}_v5`, material: 365000, labour: 18000, subcontractor: 25000, equipment: 12000, overheads: 20000, margin_pct: 12 },
      { id: "b3", code: "1.03", desc: "Laying of 33kV 3C×300 sqmm XLPE Armoured Cable", uom: "KM", qty: 12, est_rate: 1680000, locked_rate: 1610000, locked_vendor_id: `${cid}_v2`, material: 1610000, labour: 45000, subcontractor: 85000, equipment: 35000, overheads: 60000, margin_pct: 10 },
      { id: "b4", code: "1.04", desc: "Substation Civil Foundations, Control Room & Fencing", uom: "Lot", qty: 1, est_rate: 8500000, locked_rate: 4200000, locked_vendor_id: `${cid}_v4`, material: 4200000, labour: 1400000, subcontractor: 1850000, equipment: 450000, overheads: 350000, margin_pct: 14 },
    ];
    const calc1 = computePreCosting(boq1Raw, 12);

    const boq2Raw = [
      { id: "b2_1", code: "1.01", desc: "Supply of 33/11kV 5MVA Power Transformer", uom: "Nos", qty: 4, est_rate: 4850000, locked_rate: 4700000, locked_vendor_id: `${cid}_v1`, material: 4700000, labour: 130000, subcontractor: 190000, equipment: 85000, overheads: 145000, margin_pct: 11 },
      { id: "b2_2", code: "1.02", desc: "33kV Outdoor VCB Panel 1250A", uom: "Nos", qty: 12, est_rate: 385000, locked_rate: 370000, locked_vendor_id: `${cid}_v5`, material: 370000, labour: 15000, subcontractor: 22000, equipment: 10000, overheads: 18000, margin_pct: 11 },
      { id: "b2_3", code: "1.03", desc: "33kV 3C×300 sqmm XLPE Armoured Cable", uom: "KM", qty: 18, est_rate: 1680000, locked_rate: 1625000, locked_vendor_id: `${cid}_v3`, material: 1625000, labour: 42000, subcontractor: 80000, equipment: 32000, overheads: 55000, margin_pct: 11 },
    ];
    const calc2 = computePreCosting(boq2Raw, 11);

    // Tenders across the unified pipeline stages
    const tenders = [
      {
        id: `${cid}_t1`,
        tender_no: "JKPDD/RDSS/2025/JMU-14",
        title: "33/11kV Receiving Station & Feeder Separation under RDSS in Kishtwar District",
        department: "J&K Power Development Department (JKPDD)",
        state: "JK",
        location: "Kishtwar",
        category: "EPC",
        estimated_value: 185000000,
        emd: 3700000,
        tender_fee: 25000,
        bid_due_date: addDays(-45),
        prebid_date: addDays(-60),
        opening_date: addDays(-40),
        completion_period: "18 Months",
        min_turnover: 90000000,
        eligibility: "Class-A Electrical Contractor; 2 similar 33kV substation works in last 7 years",
        required_documents: "EMD BG; Solvency; CA Turnover Certificate; Type Test Reports; OEM MAF",
        stage: "Won",
        costing_approved: true,
        bid_value: 178400000,
        total_locked_cost: calc1.total_cost,
        head_totals: calc1.head_totals,
        margin_pct: 12,
        overheads_pct: 5,
        boq: calc1.items,
        project_id: `p_${cid.slice(2)}_1`,
        project_code: `${prefix}-JK-2501`,
        nit_file_name: "NIT_JKPDD_RDSS_Kishtwar.pdf",
        boq_file_name: "BOQ_Kishtwar_33kV.xlsx",
        eligibility_tech: [
          { id: "et1", requirement: "Valid Class-A Electrical Contractor Licence", compliant: true, notes: "Licence #JK-EL-0092 valid till 2028" },
          { id: "et2", requirement: "Completed two 33/11kV substations in hilly terrain", compliant: true, notes: "Ramban & Doda completion certificates attached" },
        ],
        eligibility_fin: [
          { id: "ef1", requirement: "Minimum Average Annual Turnover of ₹9.00 Cr in last 3 FYs", compliant: true, notes: "CA certificate ₹42.6 Cr avg attached" },
          { id: "ef2", requirement: "Positive Net Worth & Liquid Solvency of ₹3.70 Cr", compliant: true, notes: "J&K Bank Solvency Certificate attached" },
        ],
        docs_required: [
          { id: "dr1", requirement: "EMD Bank Guarantee of ₹37,00,000", compliant: true, notes: "BG #JKB/GNG/2025/104" },
          { id: "dr2", requirement: "OEM MAF from Transformer & VCB manufacturers", compliant: true, notes: "Received from CG & ABB" },
        ],
        director_remarks: "Approved for full bid — strategic RDSS package in Kishtwar.",
        md_remarks: "Pre-costing verified across all 5 heads with 12% margin.",
        created_at: now(),
        updated_at: now(),
      },
      {
        id: `${cid}_t2`,
        tender_no: "HPSEBL/CE-COMM/2025/33KV-SOLAN",
        title: "Augmentation of 2×5MVA 33/11kV Substation at Baddi-II & 18km 33kV Underground XLPE Line",
        department: "HP State Electricity Board Ltd (HPSEBL)",
        state: "HP",
        location: "Solan / Baddi",
        category: "EPC",
        estimated_value: 74000000,
        emd: 1480000,
        tender_fee: 11800,
        bid_due_date: addDays(9),
        prebid_date: addDays(2),
        opening_date: addDays(10),
        completion_period: "12 Months",
        min_turnover: 35000000,
        stage: "BOQ & RFQ",
        costing_approved: false,
        bid_value: calc2.bid_value,
        total_locked_cost: calc2.total_cost,
        head_totals: calc2.head_totals,
        margin_pct: 11,
        overheads_pct: 4.5,
        boq: calc2.items,
        nit_file_name: "NIT_HPSEBL_Baddi_II.pdf",
        boq_file_name: "BOQ_HPSEBL_Baddi.xlsx",
        eligibility_tech: [
          { id: "et2_1", requirement: "Class-A Electrical Contractor in HP or National EPC", compliant: true, notes: "HP registration active" },
          { id: "et2_2", requirement: "Type test reports from CPRI within 5 years", compliant: true, notes: "Provided by CG & KEI" },
        ],
        eligibility_fin: [
          { id: "ef2_1", requirement: "Minimum Annual Turnover ₹3.50 Cr", compliant: true, notes: "Verified" },
        ],
        docs_required: [
          { id: "dr2_1", requirement: "EMD ₹14.80 Lakh", compliant: true, notes: "BG prepared" },
        ],
        director_remarks: "Approved by Director/MD — strong margin potential in Baddi industrial belt.",
        created_at: now(),
        updated_at: now(),
      },
      {
        id: `${cid}_t3`,
        tender_no: "PSPCL/APDRP/2025/LDH-09",
        title: "11kV Underground Cabling & RMU Automation in Ludhiana West Circle",
        department: "Punjab State Power Corporation Ltd (PSPCL)",
        state: "PB",
        location: "Ludhiana",
        category: "EPC",
        estimated_value: 62000000,
        emd: 1240000,
        tender_fee: 10000,
        bid_due_date: addDays(6),
        prebid_date: addDays(-2),
        opening_date: addDays(7),
        completion_period: "10 Months",
        stage: "Pending Director",
        boq: [
          { id: "b3_1", code: "1.01", desc: "11kV 3 Way SF6 Ring Main Unit (Motorized)", uom: "Nos", qty: 18, est_rate: 420000, material: 395000, labour: 12000, subcontractor: 18000, equipment: 8000, overheads: 15000, margin_pct: 12 },
          { id: "b3_2", code: "1.02", desc: "11kV 3C×185 sqmm XLPE Cable Trenchless HDD Laying", uom: "KM", qty: 24, est_rate: 1250000, material: 980000, labour: 65000, subcontractor: 140000, equipment: 55000, overheads: 45000, margin_pct: 12 },
        ],
        created_at: now(),
        updated_at: now(),
      },
      {
        id: `${cid}_t4`,
        tender_no: "UPCL/O&M/2025/DDN-04",
        title: "Annual Operation & Maintenance of 6 Nos 33/11kV Substations in Dehradun Urban",
        department: "Uttarakhand Power Corporation Ltd (UPCL)",
        state: "UT",
        location: "Dehradun",
        category: "O&M Manpower",
        estimated_value: 28000000,
        emd: 560000,
        bid_due_date: addDays(14),
        prebid_date: addDays(4),
        opening_date: addDays(15),
        completion_period: "24 Months",
        stage: "Draft",
        boq: [
          { id: "b4_1", code: "1.01", desc: "Shift Substation Operators (Highly Skilled) — 18 Nos × 24 Months", uom: "Man-Month", qty: 432, est_rate: 28500, material: 1500, labour: 22500, subcontractor: 0, equipment: 800, overheads: 1800, margin_pct: 10 },
          { id: "b4_2", code: "1.02", desc: "Preventive Maintenance & Breakdown Spares Kit", uom: "Month", qty: 24, est_rate: 185000, material: 125000, labour: 18000, subcontractor: 12000, equipment: 10000, overheads: 8000, margin_pct: 12 },
        ],
        created_at: now(),
        updated_at: now(),
      },
      {
        id: `${cid}_t5`,
        tender_no: "PGCIL/NR-II/2024/JMU-GIS",
        title: "66kV GIS Bay Extension at Gladstone Jammu",
        department: "Power Grid Corporation of India (PGCIL)",
        state: "JK",
        location: "Jammu",
        category: "EPC",
        estimated_value: 95000000,
        emd: 1900000,
        bid_due_date: addDays(-60),
        stage: "Lost",
        lost_reason: "Price higher by 4.2%",
        competitor: "KEC International",
        l1_value: 89200000,
        created_at: now(),
        updated_at: now(),
      },
      {
        id: `${cid}_t_optcl`,
        tender_no: "SGM-CPC-e Tender- Baisinga-67/2025-26",
        title: "400/220kV GSS Baisinga (2×500MVA) with SAS & 220kV D/C Balasore–Baisinga Transmission Line + 2×220kV Bay Extension",
        department: "Odisha Power Transmission Corporation Limited (OPTCL)",
        state: "OD",
        location: "Baisinga (Mayurbhanj) & Balasore, Odisha",
        category: "EPC",
        estimated_value: 1785000000,
        emd: 17850000,
        tender_fee: 59000,
        bid_due_date: "2026-10-15",
        prebid_date: "2026-09-25",
        opening_date: "2026-10-18",
        completion_period: "24 Months",
        min_turnover: 850000000,
        stage: "Won",
        costing_approved: true,
        bid_value: 1757026730,
        total_locked_cost: 1546183522,
        head_totals: {
          Material: 1023004012,
          Labour: 148500000,
          Subcontractor: 264200000,
          Equipment: 68400000,
          Overheads: 42079510,
        },
        margin_pct: 12,
        overheads_pct: 4.5,
        project_id: `p_${cid.slice(2)}_optcl`,
        project_code: `${prefix}-OD-2605`,
        nit_file_name: "20261123201657.pdf_bee9a052.pdf",
        boq_file_name: "20261123202219_compressed.pdf_70a5b728.pdf",
        director_remarks: "Turnkey EHV 400/220kV Substation & 220kV D/C Line awarded by OPTCL (PO 4200002251/A & 4200002251/B).",
        md_remarks: "Supply PO ₹102.30 Cr + Erection & Civil PO ₹73.40 Cr = Total ₹175.70 Cr.",
        created_at: now(),
        updated_at: now(),
      },
    ];
    col(cid, "tenders").push(...tenders);

    // Seed Tender Quotes for BOQ Studio on t2 (HPSEBL) and t1 (JKPDD)
    const tenderQuotes = [
      // For t2 (HPSEBL)
      { id: uid(), tender_id: `${cid}_t2`, item_id: "b2_1", vendor_id: `${cid}_v1`, round: 1, rate: 4700000, status: "Received", source: "manual", updated_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, item_id: "b2_1", vendor_id: `${cid}_v5`, round: 1, rate: 4820000, status: "Received", source: "manual", updated_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, item_id: "b2_2", vendor_id: `${cid}_v5`, round: 1, rate: 370000, status: "Received", source: "manual", updated_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, item_id: "b2_2", vendor_id: `${cid}_v1`, round: 1, rate: 379000, status: "Received", source: "manual", updated_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, item_id: "b2_3", vendor_id: `${cid}_v2`, round: 1, rate: 1640000, status: "Received", source: "manual", updated_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, item_id: "b2_3", vendor_id: `${cid}_v3`, round: 1, rate: 1625000, status: "Received", source: "manual", updated_at: now() },
    ];
    col(cid, "tender_quotes").push(...tenderQuotes);

    // Corrigenda & MAF & Costings
    col(cid, "corrigenda").push(
      {
        id: uid(),
        tender_id: `${cid}_t2`,
        corrigendum_no: "Corrigendum-I",
        date: addDays(-3),
        new_bid_due_date: addDays(9),
        summary_of_changes: "Bid due date extended by 7 days; XLPE cable length revised from 15 KM to 18 KM.",
        created_at: now(),
      },
      {
        id: uid(),
        tender_id: `${cid}_t3`,
        corrigendum_no: "Corrigendum-I",
        date: addDays(-1),
        new_bid_due_date: addDays(6),
        summary_of_changes: "Pre-bid clarifications issued on RMU motorized actuator specs.",
        created_at: now(),
      }
    );

    col(cid, "maf").push(
      { id: uid(), tender_id: `${cid}_t2`, oem: "Crompton Greaves", product: "33/11kV 5MVA Transformer", requested_on: addDays(-10), received_on: addDays(-4), status: "Received", created_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, oem: "ABB India", product: "33kV VCB Panels", requested_on: addDays(-8), received_on: addDays(-2), status: "Received", created_at: now() }
    );

    col(cid, "costings").push({
      id: `${cid}_cost1`,
      tender_id: `${cid}_t2`,
      version: 1,
      cost_type: "EPC",
      margin_pct: 11,
      items: calc2.items,
      head_totals: calc2.head_totals,
      total_cost: calc2.total_cost,
      bid_value: calc2.bid_value,
      margin_amt: calc2.margin_amt,
      margin_pct_effective: calc2.margin_pct_effective,
      status: "Draft",
      created_at: now(),
    });

    // Projects (4 Ongoing Active EPC Projects incl. Awarded OPTCL 400/220kV Baisinga GSS + 1 Closed Project)
    const pidOptcl = `p_${cid.slice(2)}_optcl`;
    const pid = `p_${cid.slice(2)}_1`;
    const pid3 = `p_${cid.slice(2)}_3`;
    const pid4 = `p_${cid.slice(2)}_4`;
    const pid2 = `p_${cid.slice(2)}_2`;
    const budgetOptcl = {
      Material: { budget: 1023004012, actual: 486500000 },
      Labour: { budget: 148500000, actual: 69400000 },
      Subcontractor: { budget: 264200000, actual: 132100000 },
      Equipment: { budget: 68400000, actual: 34900000 },
      Overheads: { budget: 42079510, actual: 21100000 },
    };
    const budget1 = {
      Labour: { budget: 18500000, actual: 6420000 },
      Material: { budget: 98000000, actual: 41200000 },
      Subcontractor: { budget: 24000000, actual: 8900000 },
      Equipment: { budget: 9500000, actual: 3100000 },
      Overheads: { budget: 6200000, actual: 2150000 },
    };
    const budget3 = {
      Labour: { budget: 14200000, actual: 9100000 },
      Material: { budget: 76000000, actual: 52400000 },
      Subcontractor: { budget: 18500000, actual: 11800000 },
      Equipment: { budget: 6800000, actual: 4200000 },
      Overheads: { budget: 4500000, actual: 2950000 },
    };
    const budget4 = {
      Labour: { budget: 11000000, actual: 7800000 },
      Material: { budget: 54000000, actual: 39500000 },
      Subcontractor: { budget: 13500000, actual: 9600000 },
      Equipment: { budget: 5200000, actual: 3650000 },
      Overheads: { budget: 3800000, actual: 2650000 },
    };
    col(cid, "projects").push(
      {
        id: pidOptcl,
        code: `${prefix}-OD-2605`,
        name: "400/220kV GSS Baisinga (2×500MVA) with SAS & 220kV D/C Balasore–Baisinga Line + 2×220kV Bay Ext",
        tender_id: `${cid}_t_optcl`,
        state: "OD",
        client: "Odisha Power Transmission Corporation Limited (OPTCL)",
        client_gstin: "21AAACO7873H1Z5",
        loa_no: "4200002251/A & 4200002251/B (EP-Z1-3201-26-06)",
        loa_date: addDays(-210),
        contract_value: 1757026730,
        original_value: 1757026730,
        start_date: addDays(-200),
        end_date: addDays(530),
        retention_pct: 5,
        pbg_pct: 5,
        mob_advance: 175702673,
        mob_recovery_pct: 10,
        budget: JSON.parse(JSON.stringify(budgetOptcl)),
        baseline_budget: JSON.parse(JSON.stringify(budgetOptcl)),
        physical_pct: 51.8,
        billed_value: 748500000,
        status: "Active",
        award_summary: {
          project_no: "EP-Z1-3201-26-06",
          tender_ref: "SGM-CPC-e Tender- Baisinga-67/2025-26 (PKG:CPC-67/2025-26)",
          contractor_jv: "JK Electric Engineers Pvt Ltd (Lead Partner) in JV with A K Das Associates Ltd",
          supply_po_no: "4200002251/A (Internal Ref: 1090, Dt-23.11.2026)",
          supply_po_total_incl_gst: 1023004011.92,
          supply_po_excl_gst: 866952550.92,
          erection_civil_po_no: "4200002251/B (Internal Ref: 1091, Dt-23.11.2026)",
          erection_civil_po_total_incl_gst: 734022718.02,
          erection_civil_po_excl_gst: 622053157.02,
          combined_turnkey_total: 1757026729.94,
          documents: [
            {
              title: "OPTCL Purchase Order 4200002251/A — Supply of Goods (₹ 102.30 Cr)",
              ref: "PO 4200002251/A · Ref 1090 Dt 23.11.2026",
              url: "/assets/aistudio/20261123201657.pdf_bee9a052.pdf",
              pages: 26,
            },
            {
              title: "OPTCL Service Order 4200002251/B — Erection & Civil Works (₹ 73.40 Cr)",
              ref: "PO 4200002251/B · Ref 1091 Dt 23.11.2026",
              url: "/assets/aistudio/20261123202219_compressed.pdf_70a5b728.pdf",
              pages: 80,
            },
            {
              title: "Pictorial Progress Tracking System — Line, Substation & Civil Standard",
              ref: "Visual Tracking Manual & Grammar (v1.0)",
              url: "/assets/aistudio/Pictorial_Progress_Tracking_System_Line_and_Substation_c34c83ec.pdf",
              pages: 37,
            },
          ],
          price_components: [
            { code: "PC-A1", po: "4200002251/A", head: "Supply-Substation (400/220kV GSS Baisinga)", excl_gst: 697324610.37, incl_gst: 822843040.24 },
            { code: "PC-A2", po: "4200002251/A", head: "Supply-Line (12.25 km 220kV D/C Line · 47 Towers)", excl_gst: 94624655.23, incl_gst: 111657093.17 },
            { code: "PC-A3", po: "4200002251/A", head: "Supply-Bay-Extension (2 Nos 220kV Bays at Balasore GSS)", excl_gst: 57882340.30, incl_gst: 68301161.55 },
            { code: "PC-A4", po: "4200002251/A", head: "Supply-Mandatory Spares (Substation & Line)", excl_gst: 17120945.02, incl_gst: 20202715.12 },
            { code: "PC-B1", po: "4200002251/B", head: "Erection-Substation (400/220kV Switchyard & SAS)", excl_gst: 53849504.74, incl_gst: 63542415.59 },
            { code: "PC-B2", po: "4200002251/B", head: "Erection-Line (47 Towers Erection & 12.25 km Stringing)", excl_gst: 6706349.50, incl_gst: 7913492.41 },
            { code: "PC-B3", po: "4200002251/B", head: "Erection-Bay-Extension (2×220kV Bays at Balasore)", excl_gst: 4326988.05, incl_gst: 5105845.90 },
            { code: "PC-B4", po: "4200002251/B", head: "Erection-Transformer & Reactors (2×500MVA ICT + 4 Reactors)", excl_gst: 2853497.46, incl_gst: 3367127.00 },
            { code: "PC-B5", po: "4200002251/B", head: "Civil-Substation (Control Room, Plinths, Earth Mat, Roads)", excl_gst: 401063553.47, incl_gst: 473254993.09 },
            { code: "PC-B6", po: "4200002251/B", head: "Civil-Line (47 Tower Foundations incl. Pile Foundations)", excl_gst: 103739397.74, incl_gst: 122412489.33 },
            { code: "PC-B7", po: "4200002251/B", head: "Civil-Bay-Extension (2×220kV Bay Foundations & Trenches)", excl_gst: 24846681.10, incl_gst: 29319083.70 },
            { code: "PC-B8", po: "4200002251/B", head: "Civil-Transformer & Reactor Raft Foundations + Fire Wall", excl_gst: 24667184.96, incl_gst: 29107278.25 },
          ],
        },
        created_at: now(),
      },
      {
        id: pid,
        code: `${prefix}-JK-2501`,
        name: "33/11kV Receiving Station & Feeder Separation — Kishtwar",
        tender_id: `${cid}_t1`,
        state: "JK",
        client: "J&K Power Development Department (JKPDD)",
        client_gstin: "01AAAGJ0012K1Z1",
        loa_no: "JKPDD/CE-J/LOA/2025/88",
        loa_date: addDays(-120),
        contract_value: 178400000,
        original_value: 178400000,
        start_date: addDays(-110),
        end_date: addDays(160),
        retention_pct: 5,
        pbg_pct: 5,
        mob_advance: 17840000,
        mob_recovery_pct: 10,
        budget: JSON.parse(JSON.stringify(budget1)),
        baseline_budget: JSON.parse(JSON.stringify(budget1)),
        physical_pct: 42.5,
        billed_value: 46550000,
        status: "Active",
        created_at: now(),
      },
      {
        id: pid3,
        code: `${prefix}-PB-2502`,
        name: "66kV GIS Substation & Underground XLPE Trunk Feeder — Mohali",
        state: "PB",
        client: "Punjab State Power Corporation Ltd (PSPCL)",
        client_gstin: "03AAACP7744L1Z9",
        loa_no: "PSPCL/CE-SUB/LOA/2025/41",
        loa_date: addDays(-150),
        contract_value: 142500000,
        original_value: 142500000,
        start_date: addDays(-140),
        end_date: addDays(75),
        retention_pct: 5,
        pbg_pct: 5,
        mob_advance: 14250000,
        mob_recovery_pct: 10,
        budget: JSON.parse(JSON.stringify(budget3)),
        baseline_budget: JSON.parse(JSON.stringify(budget3)),
        physical_pct: 68.4,
        billed_value: 88200000,
        status: "Active",
        created_at: now(),
      },
      {
        id: pid4,
        code: `${prefix}-HP-2504`,
        name: "33kV Double-Circuit Hill Transmission Line & Bays — Kullu",
        state: "HP",
        client: "Himachal Pradesh State Electricity Board (HPSEBL)",
        client_gstin: "02AAACH1122B1Z8",
        loa_no: "HPSEBL/CE-TRANS/2025/104",
        loa_date: addDays(-165),
        contract_value: 98500000,
        original_value: 98500000,
        start_date: addDays(-155),
        end_date: addDays(55),
        retention_pct: 5,
        pbg_pct: 5,
        mob_advance: 9850000,
        mob_recovery_pct: 10,
        budget: JSON.parse(JSON.stringify(budget4)),
        baseline_budget: JSON.parse(JSON.stringify(budget4)),
        physical_pct: 61.0,
        billed_value: 52400000,
        status: "Active",
        created_at: now(),
      },
      {
        id: pid2,
        code: `${prefix}-HP-2403`,
        name: "11kV HT/LT Line Rehabilitation — Solan Circle",
        state: "HP",
        client: "HPSEBL",
        client_gstin: "02AAACH1122B1Z8",
        loa_no: "HPSEBL/2024/LOA-19",
        loa_date: "2024-02-10",
        contract_value: 42000000,
        original_value: 42000000,
        start_date: "2024-02-20",
        end_date: "2024-12-31",
        retention_pct: 5,
        budget: {
          Labour: { budget: 5000000, actual: 4850000 },
          Material: { budget: 25000000, actual: 24100000 },
          Subcontractor: { budget: 4000000, actual: 3900000 },
          Equipment: { budget: 1500000, actual: 1420000 },
          Overheads: { budget: 1200000, actual: 1180000 },
        },
        physical_pct: 100,
        billed_value: 42000000,
        status: "Closed",
        archived: true,
        frozen_margin_pct: 15.6,
        closed_at: "2025-01-15",
        created_at: now(),
      }
    );

    // Sites
    const sOptcl1 = `${cid}_s_optcl1`;
    const sOptcl2 = `${cid}_s_optcl2`;
    const s1 = `${cid}_s1`;
    const s2 = `${cid}_s2`;
    const s3 = `${cid}_s3`;
    const s4 = `${cid}_s4`;
    col(cid, "sites").push(
      { id: sOptcl1, project_id: pidOptcl, name: "400/220kV GSS Baisinga Switchyard Site", state: "OD", location: "21.6240° N, 86.9012° E · Baisinga, Mayurbhanj", site_incharge: "Suresh Raina", store_name: "Baisinga 400kV GSS Central Store", status: "Active", created_at: now() },
      { id: sOptcl2, project_id: pidOptcl, name: "220kV D/C Balasore–Baisinga Line & Balasore 220kV Bay Ext", state: "OD", location: "21.4934° N, 86.9135° E · Balasore Grid", site_incharge: "Tariq Lone", store_name: "Balasore Line Drum & Tower Yard", status: "Active", created_at: now() },
      { id: s1, project_id: pid, name: "Kishtwar Town 33/11kV S/S Site", state: "JK", location: "33.3116° N, 75.7662° E", site_incharge: "Tariq Lone", store_name: "Kishtwar Site Store", status: "Active", created_at: now() },
      { id: s2, project_id: pid, name: "Paddar Feeder Line Section", state: "JK", location: "33.2450° N, 76.0120° E", site_incharge: "Tariq Lone", store_name: "Paddar Camp Store", status: "Active", created_at: now() },
      { id: s3, project_id: pid3, name: "Mohali Sector-82 GIS Grid Site", state: "PB", location: "30.6592° N, 76.7294° E", site_incharge: "Suresh Raina", store_name: "Mohali GIS Store", status: "Active", created_at: now() },
      { id: s4, project_id: pid4, name: "Kullu Valley 33kV Switching Yard", state: "HP", location: "31.9579° N, 77.1095° E", site_incharge: "Anil Verma", store_name: "Kullu Transit Store", status: "Active", created_at: now() }
    );

    // WBS
    const w1 = `${cid}_w1`;
    const w2 = `${cid}_w2`;
    const w3 = `${cid}_w3`;
    const w4 = `${cid}_w4`;
    const w5 = `${cid}_w5`;
    col(cid, "wbs").push(
      // OPTCL 400/220kV GSS Baisinga & 220kV Line WBS (matching PO 4200002251/A & 4200002251/B)
      { id: `${cid}_wo_1`, project_id: pidOptcl, parent_id: null, level: 2, code: "1.1", name: "Supply: 2×500MVA 400/220/33kV Auto Transformers, 2×125MVAr & 2×80MVAr Reactors", uom: "Nos", qty: 6, rate: 84500000, amount: 507000000, done_qty: 4, billed_qty: 3, start_date: addDays(-180), end_date: addDays(220), created_at: now() },
      { id: `${cid}_wo_2`, project_id: pidOptcl, parent_id: null, level: 2, code: "1.2", name: "Supply: 420kV & 245kV SF6 Circuit Breakers, Isolators, CTs, CVTs, LAs, Wave Traps & SAS", uom: "Lot", qty: 100, rate: 3158430, amount: 315843000, done_qty: 68, billed_qty: 55, start_date: addDays(-170), end_date: addDays(260), created_at: now() },
      { id: `${cid}_wo_3`, project_id: pidOptcl, parent_id: null, level: 2, code: "1.3", name: "Supply: 220kV D/C Line Tower Steel (439 MT), 71 km ACSR Zebra & 12.2 km 48F OPGW", uom: "KM", qty: 12.25, rate: 9114865, amount: 111657096, done_qty: 9.5, billed_qty: 8.0, start_date: addDays(-185), end_date: addDays(180), created_at: now() },
      { id: `${cid}_wo_4`, project_id: pidOptcl, parent_id: null, level: 2, code: "1.4", name: "Supply: 2 Nos 220kV Feeder Bay Extension Equipment at Balasore GSS & Mandatory Spares", uom: "Lot", qty: 100, rate: 885039, amount: 88503900, done_qty: 75, billed_qty: 60, start_date: addDays(-160), end_date: addDays(210), created_at: now() },
      { id: `${cid}_wo_5`, project_id: pidOptcl, parent_id: null, level: 2, code: "2.1", name: "Civil-Substation: Control Room (1685 Sqm), Switchyard Plinths, Trenches, Roads & Earth Mat", uom: "Pct", qty: 100, rate: 5025740, amount: 502574000, done_qty: 64, billed_qty: 52, start_date: addDays(-195), end_date: addDays(340), created_at: now() },
      { id: `${cid}_wo_6`, project_id: pidOptcl, parent_id: null, level: 2, code: "2.2", name: "Civil-Transformer: 2×500MVA ICT & 4×Reactor Raft Foundations, Soak Pits & Fire Walls", uom: "Nos", qty: 6, rate: 4851213, amount: 29107278, done_qty: 5, billed_qty: 4, start_date: addDays(-175), end_date: addDays(160), created_at: now() },
      { id: `${cid}_wo_7`, project_id: pidOptcl, parent_id: null, level: 2, code: "2.3", name: "Civil-Line: 220kV D/C Line Tower Foundations (47 Nos incl. Pile Foundations at T17-T18)", uom: "Towers", qty: 47, rate: 2604521, amount: 122412487, done_qty: 31, billed_qty: 25, start_date: addDays(-190), end_date: addDays(250), created_at: now() },
      { id: `${cid}_wo_8`, project_id: pidOptcl, parent_id: null, level: 2, code: "3.1", name: "Erection, Testing & Commissioning: 400/220kV GSS Baisinga, 2×500MVA ICTs & Balasore Bays", uom: "Pct", qty: 100, rate: 720154, amount: 72015400, done_qty: 48, billed_qty: 35, start_date: addDays(-120), end_date: addDays(500), created_at: now() },
      { id: `${cid}_wo_9`, project_id: pidOptcl, parent_id: null, level: 2, code: "3.2", name: "Erection & Stringing: 220kV D/C Balasore–Baisinga Line (47 Towers & 12.25 RKM Stringing)", uom: "Towers", qty: 47, rate: 168372, amount: 7913484, done_qty: 21, billed_qty: 15, start_date: addDays(-110), end_date: addDays(460), created_at: now() },
      // Kishtwar 33/11kV WBS
      { id: `${cid}_w0`, project_id: pid, parent_id: null, level: 1, code: "1", name: "33/11kV Substation Works", uom: "Lot", qty: 1, rate: 0, done_qty: 0, billed_qty: 0, start_date: addDays(-35), end_date: addDays(300), created_at: now() },
      { id: w1, project_id: pid, parent_id: `${cid}_w0`, level: 2, code: "1.1", name: "Civil Foundation & Control Room Building", uom: "Sqm", qty: 450, rate: 28000, amount: 12600000, done_qty: 360, billed_qty: 250, start_date: addDays(-35), end_date: addDays(90), created_at: now() },
      { id: w2, project_id: pid, parent_id: `${cid}_w0`, level: 2, code: "1.2", name: "Supply & Erection of 2×5MVA 33/11kV Power Transformers", uom: "Nos", qty: 2, rate: 5800000, amount: 11600000, done_qty: 2, billed_qty: 1, start_date: addDays(-15), end_date: addDays(150), created_at: now() },
      { id: w3, project_id: pid, parent_id: `${cid}_w0`, level: 2, code: "1.3", name: "33kV & 11kV Outdoor VCB Switchgear Panels", uom: "Nos", qty: 8, rate: 480000, amount: 3840000, done_qty: 5, billed_qty: 4, start_date: addDays(0), end_date: addDays(180), created_at: now() },
      { id: `${cid}_w0b`, project_id: pid, parent_id: null, level: 1, code: "2", name: "33kV & 11kV Distribution Lines", uom: "Lot", qty: 1, rate: 0, done_qty: 0, billed_qty: 0, start_date: addDays(-20), end_date: addDays(480), created_at: now() },
      { id: w4, project_id: pid, parent_id: `${cid}_w0b`, level: 2, code: "2.1", name: "Erection of 9m PSC Poles with Concrete Muffing", uom: "Nos", qty: 1200, rate: 8500, amount: 10200000, done_qty: 650, billed_qty: 450, start_date: addDays(-20), end_date: addDays(350), created_at: now() },
      { id: w5, project_id: pid, parent_id: `${cid}_w0b`, level: 2, code: "2.2", name: "Stringing of ACSR Dog Conductor & 33kV XLPE Cable", uom: "KM", qty: 85, rate: 1650000, amount: 140250000, done_qty: 24, billed_qty: 18, start_date: addDays(10), end_date: addDays(480), created_at: now() }
    );

    // Carry-forward Project BOQ for Procurement Studio
    col(cid, "project_boq").push(
      ...calc1.items.map((it) => ({
        ...it,
        project_id: pid,
        tender_rate: it.locked_rate,
        tender_vendor_id: it.locked_vendor_id,
        neg_rate: it.locked_rate,
        neg_vendor_id: it.locked_vendor_id,
        status: "Awarded",
      }))
    );

    // Stock Ledger
    col(cid, "stock_ledger").push(
      { id: uid(), product_id: `${cid}_pr1`, product_name: products[0].name, uom: "Nos", location: "CENTRAL", location_name: "Central Store", qty_in: 3, qty_out: 2, rate: 4720000, ref: "Opening / GRN", date: addDays(-25), created_at: now() },
      { id: uid(), product_id: `${cid}_pr1`, product_name: products[0].name, uom: "Nos", location: s1, location_name: "Kishtwar Site Store", qty_in: 2, qty_out: 1, rate: 4720000, ref: "Transfer ST-01", project_id: pid, date: addDays(-15), created_at: now() },
      { id: uid(), product_id: `${cid}_pr2`, product_name: products[1].name, uom: "Nos", location: "CENTRAL", location_name: "Central Store", qty_in: 6, qty_out: 4, rate: 375000, ref: "GRN-01", date: addDays(-20), created_at: now() },
      { id: uid(), product_id: `${cid}_pr4`, product_name: products[3].name, uom: "KM", location: s2, location_name: "Paddar Camp Store", qty_in: 40, qty_out: 18, rate: 91500, ref: "Direct GRN", project_id: pid, date: addDays(-12), created_at: now() },
      { id: uid(), product_id: `${cid}_pr5`, product_name: products[4].name, uom: "Nos", location: s2, location_name: "Paddar Camp Store", qty_in: 600, qty_out: 450, rate: 5050, ref: "Direct GRN", project_id: pid, date: addDays(-14), created_at: now() }
    );

    // RFQs, Quotes, PO, GRN
    const rfqId = `${cid}_rfq1`;
    const rfqItems = [
      { product_id: `${cid}_pr1`, desc: products[0].name, uom: "Nos", qty: 2 },
      { product_id: `${cid}_pr2`, desc: products[1].name, uom: "Nos", qty: 8 },
      { product_id: `${cid}_pr3`, desc: products[2].name, uom: "KM", qty: 12 },
    ];
    col(cid, "rfqs").push({
      id: rfqId,
      number: `${prefix}/JK/2526/RFQ/0001`,
      title: "33kV Transformers, VCBs & XLPE Cable — Kishtwar S/S",
      project_id: pid,
      due_date: addDays(5),
      delivery_location: "Kishtwar Site Store, J&K",
      terms: "FOR Kishtwar inclusive of transit insurance; 30% advance against ABG, 70% on receipt & JMC.",
      vendor_ids: [`${cid}_v1`, `${cid}_v2`, `${cid}_v5`],
      items: rfqItems,
      status: "Sent",
      created_at: now(),
    });

    col(cid, "quotes").push(
      { id: `${cid}_q1`, rfq_id: rfqId, vendor_id: `${cid}_v1`, vendor_name: vendors[0].name, revision: 1, freight: 95000, payment_terms: "30% adv, 70% against dispatch", delivery_period: "6 weeks", items: [{ ...rfqItems[0], rate: 4780000, gst_pct: 18, amount: 9560000 }, { ...rfqItems[1], rate: 382000, gst_pct: 18, amount: 3056000 }, { ...rfqItems[2], rate: 1690000, gst_pct: 18, amount: 20280000 }], subtotal: 32896000, gst_amount: 5921280, total: 38912280, landed_total: 38912280, status: "Confirmed", created_at: now() },
      { id: `${cid}_q2`, rfq_id: rfqId, vendor_id: `${cid}_v1`, vendor_name: vendors[0].name, revision: 2, freight: 60000, payment_terms: "20% adv, 80% 45 days credit", delivery_period: "5 weeks", items: [{ ...rfqItems[0], rate: 4650000, gst_pct: 18, amount: 9300000 }, { ...rfqItems[1], rate: 372000, gst_pct: 18, amount: 2976000 }, { ...rfqItems[2], rate: 1650000, gst_pct: 18, amount: 19800000 }], subtotal: 32076000, gst_amount: 5773680, total: 37909680, landed_total: 37909680, status: "Confirmed", created_at: now() },
      { id: `${cid}_q3`, rfq_id: rfqId, vendor_id: `${cid}_v2`, vendor_name: vendors[1].name, revision: 1, freight: 80000, payment_terms: "100% LC 60 days", delivery_period: "4 weeks", items: [{ ...rfqItems[0], rate: 4890000, gst_pct: 18, amount: 9780000 }, { ...rfqItems[1], rate: 390000, gst_pct: 18, amount: 3120000 }, { ...rfqItems[2], rate: 1595000, gst_pct: 18, amount: 19140000 }], subtotal: 32040000, gst_amount: 5767200, total: 37887200, landed_total: 37887200, status: "Confirmed", created_at: now() }
    );

    const poId = `${cid}_po1`;
    col(cid, "pos").push({
      id: poId,
      number: `${prefix}/JK/2526/PO/0001`,
      project_id: pid,
      site_id: s1,
      rfq_id: rfqId,
      vendor_id: `${cid}_v1`,
      vendor_name: vendors[0].name,
      date: addDays(-18),
      delivery_date: addDays(12),
      payment_terms: "20% adv, 80% 45 days",
      freight: 60000,
      items: [
        { product_id: `${cid}_pr1`, desc: products[0].name, uom: "Nos", qty: 2, received_qty: 2, rate: 4650000, gst_pct: 18, amount: 9300000 },
        { product_id: `${cid}_pr2`, desc: products[1].name, uom: "Nos", qty: 8, received_qty: 4, rate: 372000, gst_pct: 18, amount: 2976000 },
      ],
      subtotal: 12276000,
      gst_amount: 2209680,
      total: 14545680,
      ack_status: "Acknowledged",
      delivery_status: "Partially Delivered",
      status: "Approved",
      locked: true,
      approved_by: "Vikram Dogra",
      created_at: now(),
    });

    col(cid, "grns").push({
      id: `${cid}_grn1`,
      number: `${prefix}/JK/2526/GRN/0001`,
      po_id: poId,
      project_id: pid,
      site_id: s1,
      vendor_id: `${cid}_v1`,
      vendor_name: vendors[0].name,
      date: addDays(-10),
      invoice_no: "CG/25-26/INV-4412",
      items: [
        { product_id: `${cid}_pr1`, desc: products[0].name, qty_received: 2, rate: 4650000 },
        { product_id: `${cid}_pr2`, desc: products[1].name, qty_received: 4, rate: 372000 },
      ],
      status: "Active",
      created_at: now(),
    });

    // Seed sample site photos in db.files for DPR photo gallery
    const makeSiteSvgDataUrl = (title: string, sub: string, bg = "#1e3a8a") => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="${bg}"/><rect x="24" y="24" width="592" height="372" rx="12" fill="#0f172a" opacity="0.45"/><circle cx="540" cy="90" r="36" fill="#fbbf24" opacity="0.85"/><path d="M40 340 L180 210 L290 290 L420 160 L600 340 Z" fill="#334155"/><rect x="110" y="140" width="24" height="190" fill="#94a3b8"/><rect x="360" y="120" width="24" height="210" fill="#94a3b8"/><line x1="122" y1="150" x2="372" y2="130" stroke="#38bdf8" stroke-width="4"/><text x="48" y="72" fill="#ffffff" font-family="Inter,Arial,sans-serif" font-size="22" font-weight="bold">${title}</text><text x="48" y="102" fill="#cbd5e1" font-family="Inter,Arial,sans-serif" font-size="15">${sub}</text><rect x="40" y="344" width="560" height="38" rx="6" fill="#020617" opacity="0.8"/><text x="54" y="368" fill="#38bdf8" font-family="monospace" font-size="13">GPS: 33.3116° N, 75.7662° E · Kishtwar 33/11kV S/S · Verified Site Photo</text></svg>`;
      return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    };

    const photo1 = {
      id: `${cid}_ph1`,
      company_id: cid,
      filename: "transformer_plinth_concreting.svg",
      content_type: "image/svg+xml",
      size: 1420,
      stamp: `${addDays(-12)} 14:20 · GPS 33.3116,75.7662`,
      data_url: makeSiteSvgDataUrl("Transformer-1 Plinth & Control Room", `${prefix}/JK/2526/DPR/0001 · Kishtwar S/S`, "#1e3a8a"),
      uploaded_by: "Tariq Lone",
      uploaded_at: now(),
    };
    const photo2 = {
      id: `${cid}_ph2`,
      company_id: cid,
      filename: "5mva_transformer_erection.svg",
      content_type: "image/svg+xml",
      size: 1480,
      stamp: `${addDays(-4)} 16:05 · GPS 33.3116,75.7662`,
      data_url: makeSiteSvgDataUrl("2nd 5MVA Power Transformer Erected", `${prefix}/JK/2526/DPR/0002 · Kishtwar S/S`, "#065f46"),
      uploaded_by: "Tariq Lone",
      uploaded_at: now(),
    };
    const photo3 = {
      id: `${cid}_ph3`,
      company_id: cid,
      filename: "paddar_feeder_psc_poles.svg",
      content_type: "image/svg+xml",
      size: 1510,
      stamp: `${addDays(-1)} 17:15 · GPS 33.2450,76.0120`,
      data_url: makeSiteSvgDataUrl("Paddar Feeder PSC Poles & ACSR Stringing", `${prefix}/JK/2526/DPR/0003 · Paddar Section`, "#7c2d12"),
      uploaded_by: "Tariq Lone",
      uploaded_at: now(),
    };
    db.files.push(photo1, photo2, photo3);

    // DPRs: 1 already billed in RA Bill 0001, plus 2 NON-BILLED Approved DPRs ready to be combined into RA Bill 0002!
    col(cid, "dprs").push(
      {
        id: `${cid}_dpr1`,
        number: `${prefix}/JK/2526/DPR/0001`,
        project_id: pid,
        site_id: s1,
        date: addDays(-12),
        weather: "Clear, 18°C",
        manpower: 38,
        items: [
          { wbs_id: w1, qty: 250 },
          { wbs_id: w2, qty: 1 },
          { wbs_id: w3, qty: 4 },
        ],
        materials: [{ product_id: `${cid}_pr7`, desc: "OPC 53 Cement", qty: 120 }],
        photos: [photo1],
        remarks: "Transformer-1 plinth & control room slab concreting completed.",
        status: "Approved",
        locked: true,
        billed_in_ra_id: `${cid}_ra1`,
        billed_in_ra_no: `${prefix}/JK/2526/RA/0001`,
        created_at: now(),
      },
      {
        id: `${cid}_dpr2`,
        number: `${prefix}/JK/2526/DPR/0002`,
        project_id: pid,
        site_id: s1,
        date: addDays(-4),
        weather: "Partly Cloudy, 16°C",
        manpower: 44,
        items: [
          { wbs_id: w1, qty: 60 },
          { wbs_id: w2, qty: 1 },
          { wbs_id: w3, qty: 1 },
        ],
        materials: [{ product_id: `${cid}_pr7`, desc: "OPC 53 Cement", qty: 80 }],
        photos: [photo2],
        remarks: "2nd 5MVA Transformer erected on plinth; 33kV VCB feeder bay-5 erected.",
        status: "Approved",
        locked: true,
        billed_in_ra_id: null,
        created_at: now(),
      },
      {
        id: `${cid}_dpr3`,
        number: `${prefix}/JK/2526/DPR/0003`,
        project_id: pid,
        site_id: s2,
        date: addDays(-1),
        weather: "Sunny, 21°C",
        manpower: 52,
        items: [
          { wbs_id: w1, qty: 50 },
          { wbs_id: w4, qty: 200 },
          { wbs_id: w5, qty: 6 },
        ],
        materials: [],
        photos: [photo3],
        remarks: "Paddar feeder 200 PSC poles erected with muffing and 6 KM ACSR/XLPE stringing completed.",
        status: "Approved",
        locked: true,
        billed_in_ra_id: null,
        created_at: now(),
      }
    );

    // RA Bill 1 & Invoice 1
    const ra1Id = `${cid}_ra1`;
    const inv1Id = `${cid}_inv1`;
    col(cid, "ra_bills").push({
      id: ra1Id,
      number: `${prefix}/JK/2526/RA/0001`,
      project_id: pid,
      title: `RA Bill 1 - ${prefix}-JK-2501`,
      ra_seq: 1,
      bill_date: addDays(-8),
      client: "JKPDD",
      lines: [
        { wbs_id: w1, description: "Civil Foundation & Control Room Building", uom: "Sqm", rate: 28000, wo_qty: 450, certified_qty: 360, previous_qty: 0, current_qty: 250, cumulative_qty: 250, amount: 7000000, dpr_refs: [`${prefix}/JK/2526/DPR/0001`] },
        { wbs_id: w2, description: "Supply & Erection of 2×5MVA 33/11kV Power Transformers", uom: "Nos", rate: 5800000, wo_qty: 2, certified_qty: 2, previous_qty: 0, current_qty: 1, cumulative_qty: 1, amount: 5800000, dpr_refs: [`${prefix}/JK/2526/DPR/0001`] },
        { wbs_id: w3, description: "33kV & 11kV Outdoor VCB Switchgear Panels", uom: "Nos", rate: 480000, wo_qty: 8, certified_qty: 5, previous_qty: 0, current_qty: 4, cumulative_qty: 4, amount: 1920000, dpr_refs: [`${prefix}/JK/2526/DPR/0001`] },
        { wbs_id: w4, description: "Erection of 9m PSC Poles with Concrete Muffing", uom: "Nos", rate: 8500, wo_qty: 1200, certified_qty: 650, previous_qty: 0, current_qty: 450, cumulative_qty: 450, amount: 3825000, dpr_refs: [`${prefix}/JK/2526/DPR/0001`] },
        { wbs_id: w5, description: "Stringing of ACSR Dog Conductor & 33kV XLPE Cable", uom: "KM", rate: 1650000, wo_qty: 85, certified_qty: 24, previous_qty: 0, current_qty: 18, cumulative_qty: 18, amount: 29700000, dpr_refs: [`${prefix}/JK/2526/DPR/0001`] },
      ],
      gross: 46550000,
      escalation_pct: 0,
      escalation: 0,
      taxable: 46550000,
      gst_pct: 18,
      gst: 8379000,
      invoice_total: 54929000,
      retention_pct: 5,
      retention_amt: 2327500,
      mob_recovery_pct: 10,
      mob_recovery_amt: 4655000,
      tds_pct: 2,
      tds_amt: 931000,
      gst_tds_pct: 2,
      gst_tds_amt: 931000,
      labour_cess_pct: 1,
      labour_cess_amt: 465500,
      ld_amount: 0,
      other_deductions: 0,
      total_deductions: 9310000,
      net_payable: 45619000,
      previous_billed: 0,
      errors: [],
      invoice_id: inv1Id,
      invoice_no: `${prefix}/JK/2526/INV/0001`,
      status: "Approved",
      locked: true,
      approved_by: "CA Rakesh Gupta",
      created_at: now(),
    });

    col(cid, "invoices").push({
      id: inv1Id,
      number: `${prefix}/JK/2526/INV/0001`,
      project_id: pid,
      ra_bill_id: ra1Id,
      date: addDays(-7),
      client: "JKPDD",
      client_gstin: "01AAAGJ0012K1Z1",
      taxable: 46550000,
      gst_amount: 8379000,
      total: 54929000,
      retention: 2327500,
      mob_recovery: 4655000,
      net_receivable: 45619000,
      received: 30000000,
      status: "Issued",
      submission_status: "Certified",
      submitted_on: addDays(-6),
      created_at: now(),
    });

    col(cid, "receipts").push({
      id: uid(),
      number: `${prefix}/JK/2526/RCT/0001`,
      project_id: pid,
      ra_bill_id: ra1Id,
      invoice_id: inv1Id,
      date: addDays(-2),
      client: "JKPDD",
      amount: 30000000,
      mode: "RTGS",
      utr: "JAKARTGS250998811",
      status: "Active",
      created_at: now(),
    });

    col(cid, "deductions").push(
      { id: uid(), project_id: pid, ra_bill_id: ra1Id, ra_no: `${prefix}/JK/2526/RA/0001`, type: "TDS", amount: 931000, date: addDays(-7), status: "Deducted", created_at: now() },
      { id: uid(), project_id: pid, ra_bill_id: ra1Id, ra_no: `${prefix}/JK/2526/RA/0001`, type: "GST TDS", amount: 931000, date: addDays(-7), status: "Deducted", created_at: now() },
      { id: uid(), project_id: pid, ra_bill_id: ra1Id, ra_no: `${prefix}/JK/2526/RA/0001`, type: "Labour Cess", amount: 465500, date: addDays(-7), status: "Deducted", created_at: now() },
      { id: uid(), project_id: pid, ra_bill_id: ra1Id, ra_no: `${prefix}/JK/2526/RA/0001`, type: "Security Deposit / Retention", amount: 2327500, date: addDays(-7), status: "Deducted", created_at: now() }
    );

    // BGs & Mobilisation Advances
    col(cid, "bgs").push(
      { id: uid(), bg_no: "JKB/GNG/BG/2025/104", bg_type: "Performance", project_id: pid, bank: "J&K Bank", amount: 8920000, margin_pct: 10, commission_pa: 1.5, issue_date: addDays(-38), expiry_date: addDays(540), claim_date: addDays(630), beneficiary: "Chief Engineer JKPDD Jammu", status: "Active", created_at: now() },
      { id: uid(), bg_no: "JKB/GNG/BG/2025/109", bg_type: "Mobilisation", project_id: pid, bank: "J&K Bank", amount: 17840000, margin_pct: 15, commission_pa: 1.5, issue_date: addDays(-35), expiry_date: addDays(22), claim_date: addDays(112), beneficiary: "Chief Engineer JKPDD Jammu", status: "Active", created_at: now() },
      { id: uid(), bg_no: "HDFC/JMU/EMD/2025/44", bg_type: "EMD", tender_id: `${cid}_t2`, bank: "HDFC Bank", amount: 1480000, margin_pct: 10, issue_date: addDays(-5), expiry_date: addDays(180), beneficiary: "CE Commercial HPSEBL Shimla", status: "Active", created_at: now() }
    );

    col(cid, "mob_advances").push({
      id: uid(),
      project_id: pid,
      amount: 17840000,
      recovered: 4655000,
      recovery_pct: 10,
      bg_no: "JKB/GNG/BG/2025/109",
      date: addDays(-34),
      status: "Outstanding",
      created_at: now(),
    });

    // Employees, Min Wages
    col(cid, "min_wages").push(
      { id: uid(), state: "JK", skill: "Unskilled", daily_rate: 420, effective_from: "2024-04-01" },
      { id: uid(), state: "JK", skill: "Skilled", daily_rate: 580, effective_from: "2024-04-01" },
      { id: uid(), state: "HP", skill: "Unskilled", daily_rate: 400, effective_from: "2024-04-01" },
      { id: uid(), state: "HP", skill: "Skilled", daily_rate: 550, effective_from: "2024-04-01" },
      { id: uid(), state: "PB", skill: "Skilled", daily_rate: 560, effective_from: "2024-04-01" }
    );

    const seededEmployees = [
      { id: `${cid}_e1`, number: `${prefix}/EMP/0001`, name: "Suresh Raina", emp_type: "Staff", designation: "Project Manager", department: "Projects", state: "JK", project_id: pid, salary: 95000, basic: 47500, email: "pm@jkeepl.in", alt_email: "pm.jammu@jkee.in", phone: "9419100001", doj: "2018-06-01", portal_role: "Project Manager", portal_access: "Granted", attendance_mode: "Geo + Selfie (Both)", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e2`, number: `${prefix}/EMP/0002`, name: "Tariq Lone", emp_type: "Staff", designation: "Site Engineer", department: "Execution", state: "JK", project_id: pid, salary: 48000, basic: 24000, email: "site@jkeepl.in", alt_email: "site.kishtwar@jkee.in", phone: "9419100002", doj: "2021-03-15", portal_role: "Site Engineer", portal_access: "Granted", attendance_mode: "Geo + Selfie (Both)", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e3`, number: `${prefix}/EMP/0003`, name: "Ramesh Kumar", emp_type: "Labour", skill: "Skilled", designation: "Lineman / Fitter", state: "JK", project_id: pid, daily_wage: 650, email: "ramesh.lineman@jkeepl.in", phone: "9419100003", doj: "2024-01-10", portal_role: "None (No Portal Access)", portal_access: "Revoked", attendance_mode: "Selfie Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e4`, number: `${prefix}/EMP/0004`, name: "Baldev Singh", emp_type: "Labour", skill: "Unskilled", designation: "Helper", state: "JK", project_id: pid, daily_wage: 450, email: "baldev.helper@jkeepl.in", phone: "9419100004", doj: "2024-05-01", portal_role: "Site Engineer", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 1 - Docs Pending", docs_verified: false, onboarding_docs: [{ name: "Aadhaar", verified: true, mandatory: true }, { name: "PAN", verified: false, mandatory: true }, { name: "Bank details", verified: true, mandatory: true }], status: "Active", created_at: now() },
      { id: `${cid}_e5`, number: `${prefix}/EMP/0005`, name: "Rajesh Sharma", emp_type: "Staff", designation: "Managing Director & Super Admin", department: "Board / Management", state: "JK", project_id: pid, salary: 250000, basic: 125000, email: "admin@jkeepl.in", alt_email: "admin@jkee.in", phone: "9419100005", doj: "2015-04-01", portal_role: "Super Admin", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e6`, number: `${prefix}/EMP/0006`, name: "Vikram Dogra", emp_type: "Staff", designation: "Director & MD", department: "Board / Management", state: "JK", project_id: pid, salary: 220000, basic: 110000, email: "director@jkeepl.in", alt_email: "director@jkee.in", phone: "9419100006", doj: "2015-04-01", portal_role: "Director", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e7`, number: `${prefix}/EMP/0007`, name: "Anil Verma", emp_type: "Staff", designation: "Tendering Head", department: "Tendering", state: "JK", project_id: pid, salary: 110000, basic: 55000, email: "tender@jkeepl.in", alt_email: "tender@jkee.in", phone: "9419100007", doj: "2017-08-10", portal_role: "Tendering Head", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e8`, number: `${prefix}/EMP/0008`, name: "Meena Kumari", emp_type: "Staff", designation: "Procurement Head", department: "Procurement", state: "JK", project_id: pid, salary: 88000, basic: 44000, email: "procurement@jkeepl.in", alt_email: "purchase@jkee.in", phone: "9419100008", doj: "2019-02-12", portal_role: "Procurement Head", portal_access: "Granted", attendance_mode: "Selfie Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e9`, number: `${prefix}/EMP/0009`, name: "Deepak Thakur", emp_type: "Staff", designation: "Store Keeper", department: "Stores", state: "JK", project_id: pid, salary: 42000, basic: 21000, email: "store@jkeepl.in", alt_email: "store@jkee.in", phone: "9419100009", doj: "2020-11-01", portal_role: "Store Keeper", portal_access: "Granted", attendance_mode: "Geo + Selfie (Both)", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e10`, number: `${prefix}/EMP/0010`, name: "Priya Bakshi", emp_type: "Staff", designation: "HR Manager", department: "HR & Admin", state: "JK", project_id: pid, salary: 78000, basic: 39000, email: "hr@jkeepl.in", alt_email: "hr@jkee.in", phone: "9419100010", doj: "2018-09-15", portal_role: "HR Manager", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e11`, number: `${prefix}/EMP/0011`, name: "CA Rakesh Gupta", emp_type: "Staff", designation: "Accounts Head", department: "Finance & Accounts", state: "JK", project_id: pid, salary: 125000, basic: 62500, email: "accounts@jkeepl.in", alt_email: "accounts@jkee.in", phone: "9419100011", doj: "2016-07-01", portal_role: "Accounts Head", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e12`, number: `${prefix}/EMP/0012`, name: "Imran Khan", emp_type: "Staff", designation: "Safety Officer", department: "EHS & Quality", state: "JK", project_id: pid, salary: 52000, basic: 26000, email: "safety@jkee.in", phone: "9419100012", doj: "2021-01-20", portal_role: "Safety Officer", portal_access: "Granted", attendance_mode: "Geo + Selfie (Both)", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
      { id: `${cid}_e13`, number: `${prefix}/EMP/0013`, name: "KPMG Audit Team", emp_type: "Staff", designation: "Statutory Auditor", department: "Audit", state: "JK", project_id: pid, salary: 0, basic: 0, email: "auditor@jkee.in", phone: "9419100013", doj: "2022-04-01", portal_role: "Auditor", portal_access: "Granted", attendance_mode: "Geo Only", onboarding_stage: "Stage 2 - Verified", docs_verified: true, status: "Active", created_at: now() },
    ];
    col(cid, "employees").push(...seededEmployees);

    // Link seeded users to their HR employee record
    for (const emp of seededEmployees) {
      for (const u of db.users) {
        const uEmail = (u.email || "").toLowerCase();
        if (uEmail === (emp.email || "").toLowerCase() || (emp.alt_email && uEmail === emp.alt_email.toLowerCase())) {
          if (!u.employee_id) u.employee_id = emp.id;
          if (!u.employee_number) u.employee_number = emp.number;
          (emp as any).user_id = u.id;
        }
      }
    }

    // Subcontractor WO & Bills (linked to Project WBS items w4 and w5)
    col(cid, "work_orders").push({
      id: `${cid}_wo1`,
      number: `${prefix}/JK/2526/WO/0001`,
      project_id: pid,
      subcontractor_id: `${cid}_sub1`,
      subcontractor_name: subs[0].name,
      subcontractor_email: "subcontractor@jkee.in",
      mobile_access_granted: true,
      date: addDays(-28),
      retention_pct: 5,
      advance: 500000,
      items: [
        { wbs_id: w4, code: "2.1", desc: "Erection of 9m PSC Pole incl. excavation & backfilling", uom: "Nos", qty: 1200, rate: 1850, done_qty: 450, amount: 2220000 },
        { wbs_id: w5, code: "2.2", desc: "Stringing & sagging of ACSR Dog 3-phase line", uom: "KM", qty: 85, rate: 42000, done_qty: 18, amount: 3570000 },
      ],
      subtotal: 5790000,
      gst_amount: 1042200,
      total: 6832200,
      rating: 4.5,
      status: "Approved",
      wo_status: "Active",
      locked: true,
      created_at: now(),
    });

    col(cid, "sub_bills").push({
      id: `${cid}_sb1`,
      number: `${prefix}/JK/2526/SB/0001`,
      project_id: pid,
      work_order_id: `${cid}_wo1`,
      subcontractor_id: `${cid}_sub1`,
      subcontractor_name: subs[0].name,
      date: addDays(-6),
      items: [
        { desc: "Erection of 9m PSC Pole", qty: 450, rate: 1850 },
        { desc: "Stringing of ACSR Dog", qty: 18, rate: 42000 },
      ],
      gross: 1588500,
      retention_pct: 5,
      retention_amt: 79425,
      advance_recovery: 150000,
      other_deductions: 31770,
      net_amount: 1327305,
      paid: 1000000,
      status: "Approved",
      locked: true,
      created_at: now(),
    });

    // Equipment, Vehicles, Insurance
    col(cid, "equipment").push(
      { id: `${cid}_eq1`, asset_code: "EQ-HYD-01", name: "14T Hydra Crane Escorts", type: "Crane", project_id: pid, site_id: s1, hourly_cost: 1400, next_maintenance: addDays(8), status: "Deployed", created_at: now() },
      { id: `${cid}_eq2`, asset_code: "EQ-DG-02", name: "62.5 kVA Silent DG Set Kirloskar", type: "DG Set", project_id: pid, site_id: s1, hourly_cost: 650, next_maintenance: addDays(40), status: "Deployed", created_at: now() }
    );
    col(cid, "vehicles").push({
      id: `${cid}_vh1`,
      reg_no: "JK02-CP-4521",
      type: "Bolero Camper 4WD",
      project_id: pid,
      insurance_expiry: addDays(11),
      fitness_expiry: addDays(190),
      puc_expiry: addDays(18),
      next_service: addDays(25),
      status: "Deployed",
      created_at: now(),
    });
    col(cid, "insurance").push({
      id: `${cid}_ins1`,
      policy_no: "NIACL/CAR/2025/88210",
      insurance_type: "CAR",
      insurer: "New India Assurance",
      project_id: pid,
      sum_insured: 180000000,
      premium: 425000,
      start_date: addDays(-35),
      expiry_date: addDays(15),
      status: "Active",
      created_at: now(),
    });

    // Safety, NCR, Checklists, Compliances, Tasks, Vault, Vouchers, Reminders
    col(cid, "checklists").push({
      id: `${cid}_ck1`,
      name: "33kV Line Stringing Safety & PPE Permit",
      category: "Safety",
      items: ["PTW / Line clear obtained", "Earthing rods fixed at both ends", "Full body harness for tower climbers", "First-aid box & insulated gloves at site"],
      created_at: now(),
    });
    col(cid, "ncrs").push({
      id: uid(),
      number: `${prefix}/JK/2526/NCR/0001`,
      project_id: pid,
      subcontractor_id: `${cid}_sub1`,
      wbs_id: w4,
      title: "Concrete muffing height 100mm short on pole #42-#48",
      category: "Quality",
      severity: "Minor",
      date: addDays(-5),
      due_date: addDays(3),
      status: "Open",
      created_at: now(),
    });
    col(cid, "compliances").push(
      { id: uid(), title: "GSTR-1 & GSTR-3B Filing (J&K, HP, PB)", authority: "GSTN", frequency: "Monthly", due_date: addDays(5), status: "Pending", created_at: now() },
      { id: uid(), title: "EPF & ESIC ECR Challan Payment", authority: "EPFO / ESIC", frequency: "Monthly", due_date: addDays(4), status: "Pending", created_at: now() },
      { id: uid(), title: "CLRA Labour Licence Renewal — Kishtwar", authority: "ALC Kishtwar", frequency: "Annual", due_date: addDays(12), status: "Pending", created_at: now() }
    );
    col(cid, "vault_docs").push(
      { id: uid(), category: "Registrations & Tax", name: "Certificate of Incorporation & MOA", doc_key: "COI", version: 1, issue_date: "2015-04-12", expiry_date: "", verified: true, status: "Active", created_at: now() },
      { id: uid(), category: "Licences", name: "Class-A Electrical Contractor Licence (J&K)", doc_key: "JK-CLASS-A", version: 3, issue_date: "2024-04-01", expiry_date: addDays(14), verified: true, status: "Active", created_at: now() },
      { id: uid(), category: "Financial & Eligibility", name: "Audited Balance Sheet & CA Turnover Certificate FY 23-24", doc_key: "ABS-2324", version: 1, issue_date: "2024-09-25", expiry_date: "", verified: true, status: "Active", created_at: now() }
    );
    col(cid, "tally_mappings").push(
      { id: uid(), map_type: "Voucher ledger", erp_key: "Purchase", tally_ledger: "EPC Material Purchases @18%" },
      { id: uid(), map_type: "Voucher ledger", erp_key: "Sales", tally_ledger: "EPC Contract Billing - State Utilities" },
      { id: uid(), map_type: "Party ledger", erp_key: vendors[0].name, tally_ledger: "Crompton Greaves - Sundry Creditor" }
    );
    col(cid, "vouchers").push(
      { id: uid(), voucher_type: "Purchase", amount: 12729840, ref_entity: "grns", ref_id: `${cid}_grn1`, ref_no: `${prefix}/JK/2526/GRN/0001`, project_id: pid, party: vendors[0].name, narration: "GRN purchase incl. GST", date: addDays(-10), status: "Pending", created_at: now() },
      { id: uid(), voucher_type: "Sales", amount: 54929000, ref_entity: "invoices", ref_id: inv1Id, ref_no: `${prefix}/JK/2526/INV/0001`, project_id: pid, party: "JKPDD", narration: "RA Bill 1", date: addDays(-7), status: "Synced", synced_at: now(), created_at: now() },
      { id: uid(), voucher_type: "Receipt", amount: 30000000, ref_entity: "receipts", ref_id: "r1", ref_no: `${prefix}/JK/2526/RCT/0001`, project_id: pid, party: "JKPDD", narration: "Client receipt RTGS", date: addDays(-2), status: "Pending", created_at: now() }
    );

    // Project Tasks (linked to WBS and Project)
    col(cid, "tasks").push(
      { id: uid(), title: "Submit OEM GTP & drawings for 5MVA Transformer to JKPDD CE", project_id: pid, assignee: "Suresh Raina", due_date: addDays(2), priority: "High", status: "In Progress", subtasks: [{ title: "Get signed GTP from CG", done: true }, { title: "Cover letter & 4 sets hardcopy", done: false }], created_at: now() },
      { id: uid(), title: "Complete control room roof casting & curing (WBS 1.1)", project_id: pid, assignee: "Tariq Lone", due_date: addDays(4), priority: "High", status: "In Progress", subtasks: [{ title: "Steel reinforcement check", done: true }, { title: "M25 concrete pour", done: false }], created_at: now() },
      { id: uid(), title: "Generate RA Bill 2 from non-billed DPR-0002 & DPR-0003", project_id: pid, assignee: "CA Rakesh Gupta", due_date: addDays(3), priority: "High", status: "Open", subtasks: [{ title: "Combine DPR quantities", done: false }, { title: "Verify retention & TDS", done: false }], created_at: now() },
      { id: uid(), title: "Prepare pre-bid queries for HPSEBL Solan tender", project_id: null, assignee: "Anil Verma", due_date: addDays(1), priority: "Medium", status: "Open", subtasks: [], created_at: now() }
    );

    // Reminders (including tender deadline reminders)
    col(cid, "reminders").push(
      { id: uid(), tender_id: `${cid}_t2`, title: "Pre-Bid Meeting: HPSEBL Baddi-II 33kV S/S", date: addDays(2), notes: "Submit cable trenching query before 11:00 AM", created_at: now() },
      { id: uid(), tender_id: `${cid}_t2`, title: "Bid Submission Deadline: HPSEBL Baddi-II (Corrigendum-I)", date: addDays(9), notes: "Upload digitally signed BOQ & EMD BG on HP tender portal", created_at: now() },
      { id: uid(), tender_id: `${cid}_t3`, title: "Bid Submission Deadline: PSPCL Ludhiana RMU", date: addDays(6), notes: "Pending Director/MD approval on pre-costing", created_at: now() }
    );

    // Default PDF & Email Templates in Template Studio
    DEFAULT_TEMPLATES.forEach((tpl) => {
      col(cid, "pdf_templates").push({
        id: uid(),
        name: tpl.name,
        kind: tpl.kind,
        language: tpl.language,
        subject: tpl.subject,
        html: tpl.html,
        version: 1,
        active: true,
        updated_at: now(),
        updated_by: "System",
      });
    });

    // Connected Mailboxes (both Company-level & User-linked Personal Mailboxes)
    col(cid, "mailboxes").push(
      {
        id: `${cid}_mb_company`,
        name: "Procurement Central Inbox",
        scope: "company",
        provider: "imap",
        host: "imap.gmail.com",
        port: 993,
        user: `procurement@${prefix.toLowerCase()}.in`,
        ssl: true,
        folder: "INBOX",
        active: true,
        status: "OK",
        last_uid: 14,
        last_sync: now(),
        created_at: now(),
      },
      {
        id: `${cid}_mb_admin`,
        name: "Rajesh Sharma — Personal Work Mailbox",
        scope: "personal",
        user_id: db.users[0].id,
        user_email: "admin@jkee.in",
        provider: "gmail_oauth",
        host: "imap.gmail.com",
        port: 993,
        user: "admin@jkee.in",
        ssl: true,
        folder: "INBOX",
        active: true,
        status: "OK",
        last_uid: 8,
        last_sync: now(),
        created_at: now(),
      }
    );

    // Sample Ingested Vendor Emails in Inbox
    col(cid, "inbox_emails").push(
      {
        id: uid(),
        mailbox_id: `${cid}_mb_company`,
        uid: "13",
        subject: `Re: [RFQ: ${prefix}/JK/2526/RFQ/0001] Quotation for 33/11kV 5MVA Transformer & VCB`,
        from: "Crompton Greaves <tenders@cgglobal.com>",
        to: `procurement@${prefix.toLowerCase()}.in`,
        date: now(),
        body: `Dear Procurement Team,\n\nPlease find our revised rates for RFQ ${prefix}/JK/2526/RFQ/0001:\n1. 33/11kV 5MVA Power Transformer: Rs. 46,50,000\n2. 33kV Outdoor VCB Panel 1250A: Rs. 3,72,000\n\nDelivery: 5 weeks FOR Kishtwar.\nRegards,\nArun Nair, CG Global`,
        preview: "Please find our revised rates for RFQ: 1. 33/11kV 5MVA Power Transformer: Rs. 46,50,000...",
        rfq_number: `${prefix}/JK/2526/RFQ/0001`,
        vendor_id: `${cid}_v1`,
        vendor_name: vendors[0].name,
        project_id: pid,
        tender_id: `${cid}_t1`,
        received_at: now(),
      },
      {
        id: uid(),
        mailbox_id: `${cid}_mb_company`,
        uid: "14",
        subject: `Quotation for HPSEBL/CE-COMM/2025/33KV-SOLAN XLPE Cable`,
        from: "KEI Industries <inst.north@kei-ind.com>",
        to: `procurement@${prefix.toLowerCase()}.in`,
        date: now(),
        body: `Dear Sir,\n\nAgainst your inquiry for HPSEBL Baddi-II tender, our rate for 33kV 3Cx300 sqmm XLPE Armoured Cable is Rs. 16,25,000 per KM ex-works.\n\nRegards,\nRohit Khanna, KEI Industries`,
        preview: "Against your inquiry for HPSEBL Baddi-II tender, our rate for 33kV 3Cx300 sqmm XLPE Armoured Cable is Rs. 16,25,000...",
        vendor_id: `${cid}_v3`,
        vendor_name: vendors[2].name,
        tender_id: `${cid}_t2`,
        received_at: now(),
      }
    );

    // Sample Sent Email Log
    col(cid, "email_log").push({
      id: uid(),
      to: "tenders@cgglobal.com",
      subject: `RFQ ${prefix}/JK/2526/RFQ/0001 — 33kV Transformers, VCBs & XLPE Cable`,
      html: `<div style="font-family:Inter,Arial,sans-serif;padding:16px"><h3>${prefix} — Request for Quotation</h3><p>Invited to quote for Kishtwar 33/11kV S/S.</p></div>`,
      status: "Sent",
      error: null,
      attached_to: [{ entity: "rfqs", entity_id: rfqId }, { entity: "projects", entity_id: pid }],
      at: now(),
    });

    // In-Portal Chat Messages & Meetings for Workspace Hub
    col(cid, "hub_messages").push(
      { id: uid(), channel: "general", sender: "Rajesh Sharma (MD)", role: "Director / MD", text: "Team, please ensure HPSEBL Baddi-II pre-costing sheet with all 5 heads is locked before Friday.", at: now() },
      { id: uid(), channel: "project-kishtwar", sender: "Suresh Raina (PM)", role: "Project Manager", text: "DPR-0002 and DPR-0003 for Kishtwar S/S are approved. Accounts can now combine them into RA Bill 0002.", at: now() },
      { id: uid(), channel: "procurement", sender: "Meena Kumari", role: "Procurement Head", text: "RFQ emails sent to CG, Polycab, and ABB for 33kV panels and XLPE cables.", at: now() }
    );

    col(cid, "hub_meetings").push(
      { id: uid(), title: "Kishtwar RDSS Weekly Progress & RA Bill Review", date: addDays(1), time: "11:00 AM", meet_url: "https://meet.google.com/new", organizer: "Rajesh Sharma", attendees: ["pm.jammu@jkee.in", "accounts@jkee.in", "site.kishtwar@jkee.in"], created_at: now() },
      { id: uid(), title: "Pre-Costing & Margin Review — HPSEBL Solan Tender", date: addDays(2), time: "03:30 PM", meet_url: "https://meet.google.com/new", organizer: "Anil Verma", attendees: ["director@jkee.in", "purchase@jkee.in"], created_at: now() }
    );

    // Connected Directory for Workspace Hub (supports up to 1,000 persons)
    col(cid, "hub_members").push(
      ...seededEmployees.map((e) => ({
        id: uid(),
        name: e.name,
        email: e.email,
        phone: e.phone,
        role: e.designation || e.portal_role || "Employee",
        group: "HR Employee",
        state: e.state || "JK",
        status: "Connected",
        added_at: now(),
      })),
      ...subs.map((s) => ({
        id: uid(),
        name: s.name,
        email: s.email,
        phone: s.phone,
        role: s.trade,
        group: "Subcontractor",
        state: s.state || "JK",
        status: "Connected",
        added_at: now(),
      })),
      ...vendors.map((v) => ({
        id: uid(),
        name: `${v.contact_person || v.name} (${v.name})`,
        email: v.email,
        phone: v.phone,
        role: v.category,
        group: "Vendor Partner",
        state: v.state || "JK",
        status: "Connected",
        added_at: now(),
      }))
    );

    // Pending Approvals
    const mrId = `${cid}_mr1`;
    col(cid, "requisitions").push({
      id: mrId,
      number: `${prefix}/JK/2526/MR/0001`,
      project_id: pid,
      site_id: s2,
      title: "Urgent requirement of 30kV Lightning Arresters & Stay Sets for Paddar Feeder",
      date: today(),
      required_by: addDays(7),
      items: [{ product_id: `${cid}_pr6`, desc: products[5].name, uom: "Set", qty: 18, rate: 28000, amount: 504000 }],
      subtotal: 504000,
      gst_amount: 90720,
      total: 594720,
      status: "Submitted",
      created_at: now(),
    });
    db.approvals.push({
      id: uid(),
      company_id: cid,
      entity: "requisitions",
      entity_id: mrId,
      title: `${prefix}/JK/2526/MR/0001 — Lightning Arresters`,
      project_id: pid,
      amount: 594720,
      levels: [{ role: "Project Manager", status: "Pending", by: null, at: null, remarks: "" }],
      current: 0,
      status: "Pending",
      submitted_by: "Tariq Lone",
      submitted_at: now(),
    });

    // Seed Pictorial Progress Tracking Systems for all projects
    for (const proj of col(cid, "projects")) {
      const vt =
        proj.id === pidOptcl || (proj.code || "").includes("OD-2605")
          ? buildOptclBaisingaVisualTracker(proj.id, prefix)
          : (proj.code || "").includes("NWR-2506") || (proj.id || "").includes("nwr_psi")
          ? buildNwrLuniBhildiRailwayVisualTracker(proj.id, prefix)
          : buildDefaultProjectVisualTracker(proj, prefix);
      col(cid, "visual_trackers").push(vt);
    }

    // Seed North Western Railway 2x25kV AC Traction Substation, 23 SP/SSP/BSP & SCADA Project (ELCJUPSI-LN-BLDI24-25T10R)
    ensureNwrLuniBhildiRailwayProject(cid, prefix, col);
  }

  persistDb();
}

function makeTowerRecord(
  numIdx: number,
  spec: {
    ap_code?: string;
    tower_type: string;
    body_ext: number;
    foundation_class: string;
    span_ahead_m: number;
    crossing?: string;
    band?: string;
    hold_reason?: string;
    agency?: string;
    tfr_ohm?: number;
    dpr_ref?: string;
    statuses: Partial<Record<string, VisualStatus>>;
  }
) {
  const milestones: Record<string, any> = {};
  for (const m of LINE_MILESTONES) {
    const st: VisualStatus = spec.statuses[m.key] || "not_started";
    milestones[m.key] = makeStepRecord(st, m, { dpr_ref: spec.dpr_ref || "" });
  }
  return {
    id: `tw_${numIdx}`,
    number: numIdx,
    ap_code: spec.ap_code || `${numIdx}`,
    tower_type: spec.tower_type,
    body_ext: spec.body_ext,
    foundation_class: spec.foundation_class,
    span_ahead_m: spec.span_ahead_m,
    crossing: spec.crossing || "",
    band: spec.band || "",
    hold_reason: spec.hold_reason || "",
    agency: spec.agency || "Gang-A (Balasore Line Crew)",
    tfr_ohm: spec.tfr_ohm ?? (spec.statuses.earthing === "completed" ? 6.4 : null),
    dpr_ref: spec.dpr_ref || "",
    milestones,
  };
}

function makeEquipmentRecord(
  id: string,
  spec: {
    type: string;
    tag: string;
    name: string;
    qty_label?: string;
    hold_reason?: string;
    owner?: string;
    dpr_ref?: string;
    statuses: Partial<Record<string, VisualStatus>>;
  }
) {
  const steps: Record<string, any> = {};
  for (const s of SUBSTATION_STEPS) {
    let defaultSt: VisualStatus = spec.statuses[s.key] || "not_started";
    // Per PDF Section 3.5: ICT / Reactors sit on plinths (S2 Structure = N/A); CRP/SAS sits indoors (S1, S2, S5 = N/A)
    if (!spec.statuses[s.key]) {
      if ((spec.type === "ICT" || spec.type === "REACTOR") && s.key === "S2") defaultSt = "na";
      if (spec.type === "CRP" && (s.key === "S1" || s.key === "S2" || s.key === "S5")) defaultSt = "na";
    }
    steps[s.key] = makeStepRecord(defaultSt, s, { dpr_ref: spec.dpr_ref || "" });
  }
  return {
    id,
    type: spec.type,
    tag: spec.tag,
    name: spec.name,
    qty_label: spec.qty_label || "1 Set",
    hold_reason: spec.hold_reason || "",
    owner: spec.owner || "Substation Erection Team",
    dpr_ref: spec.dpr_ref || "",
    steps,
  };
}

function inferCivilArchetypeServer(code: string, name: string, category: string): string {
  const text = `${code} ${name} ${category}`.toLowerCase();
  if (text.includes("building") || text.includes("control room") || text.includes("gis") || text.includes("admin") || text.includes("camp") || text.includes("quarters") || text.includes("house") || text.includes("colony")) {
    if (text.includes("fire") || text.includes("water tank") || text.includes("hydrant") || text.includes("deluge")) return "fire_water";
    return "building";
  }
  if (text.includes("ict") || text.includes("transformer") || text.includes("reactor") || text.includes("baffle") || text.includes("oil pit")) return "transformer_foundation";
  if (text.includes("gantry") || text.includes("plinth") || text.includes("switchyard foundation") || text.includes("equipment foundation")) return "equipment_foundation";
  if (text.includes("trench") || text.includes("duct")) return "cable_trench";
  if (text.includes("road") || text.includes("drain") || text.includes("culvert") || text.includes("harvesting") || text.includes("track")) return "road_drainage";
  if (text.includes("boundary") || text.includes("compound") || text.includes("fencing") || text.includes("grading") || text.includes("surfacing")) return "boundary_wall";
  if (text.includes("earth") || text.includes("mat") || text.includes("riser")) return "earthing_grid";
  if (text.includes("fire") || text.includes("hydrant") || text.includes("water")) return "fire_water";
  if (text.includes("solar") || text.includes("dg") || text.includes("lighting") || text.includes("mast") || text.includes("battery") || text.includes("sas") || text.includes("aux")) return "solar_aux";
  return "equipment_foundation";
}

function makeChevronPackage(
  id: string,
  code: string,
  name: string,
  category: string,
  stepTemplates: typeof CIVIL_CHEVRON_STEPS,
  statuses: Partial<Record<string, VisualStatus>>,
  extra: Record<string, any> = {}
) {
  const steps: Record<string, any> = {};
  for (const s of stepTemplates) {
    const st: VisualStatus = statuses[s.key] || "not_started";
    steps[s.key] = makeStepRecord(st, s, { dpr_ref: extra.dpr_ref || "" });
  }
  return {
    id,
    code,
    name,
    category,
    civil_archetype: extra.civil_archetype || inferCivilArchetypeServer(code, name, category),
    specs: extra.specs || "",
    budget_cr: extra.budget_cr || 0,
    hold_reason: extra.hold_reason || "",
    owner: extra.owner || "Civil & Systems Team",
    dpr_ref: extra.dpr_ref || "",
    steps,
  };
}

export function buildOptclBaisingaVisualTracker(projectId: string, prefix = "JKEE") {
  // 1. Build 47 Towers for 220kV D/C Balasore–Baisinga Transmission Line (12.25 km = 11.50 RKM + 0.75 RKM)
  const towers: Record<string, any>[] = [];
  const towerTypes = ["DA", "DA", "DB", "DC", "DD"];
  for (let i = 1; i <= 47; i++) {
    const isAngle = i === 1 || i === 5 || i === 9 || i === 13 || i === 17 || i === 18 || i === 22 || i === 26 || i === 31 || i === 36 || i === 41 || i === 47;
    const apNum = [1, 5, 9, 13, 17, 18, 22, 26, 31, 36, 41, 47].indexOf(i) + 1;
    const ap_code = i === 1 ? "G1" : i === 47 ? "G2" : isAngle ? `AP${apNum}` : `${i}`;
    const tType = i === 1 || i === 17 || i === 18 || i === 26 || i === 47 ? "DD" : isAngle ? "DC" : towerTypes[i % 3];
    const body_ext = i === 17 || i === 18 || i === 26 ? 9 : i % 4 === 0 ? 6 : i % 2 === 0 ? 3 : 0;
    const fClass = i === 17 || i === 18 ? "P" : i >= 6 && i <= 11 ? "W" : i >= 28 && i <= 33 ? "DFR" : "N";
    const span_ahead_m = i === 47 ? 0 : i === 17 ? 345 : 240 + ((i * 17) % 75);

    let crossing = "";
    if (i === 5) crossing = "400kV";
    else if (i === 10) crossing = "NH-16";
    else if (i === 17) crossing = "River";
    else if (i === 26) crossing = "Rly";
    else if (i === 35) crossing = "33kV";

    let band = "";
    if (i >= 6 && i <= 11) band = "High water table";
    else if (i === 13) band = "ROW issue";
    else if (i === 17 || i === 18) band = "Pile Foundation (Budhabalanga River)";
    else if (i >= 28 && i <= 33) band = "Forest area";

    let statuses: Partial<Record<string, VisualStatus>> = {};
    let hold_reason = "";
    let dpr_ref = "";

    if (i <= 5) {
      // Fully charged / ready section near Balasore 220kV GSS
      statuses = {
        excavation: "completed",
        foundation: "completed",
        erection: "completed",
        tack_welding: "completed",
        earthing: "completed",
        stringing: "completed",
        testing: "completed",
        commissioning: "completed",
      };
      dpr_ref = `${prefix}/OD/2627/DPR/0012`;
    } else if (i <= 12) {
      statuses = {
        excavation: "completed",
        foundation: "completed",
        erection: "completed",
        tack_welding: "completed",
        earthing: "completed",
        stringing: "completed",
        testing: i <= 9 ? "completed" : "in_progress",
        commissioning: "not_started",
      };
      dpr_ref = `${prefix}/OD/2627/DPR/0018`;
    } else if (i === 13) {
      // Critical ROW Hold Tower T13
      statuses = {
        excavation: "hold",
        foundation: "not_started",
        erection: "not_started",
        tack_welding: "not_started",
        earthing: "not_started",
        stringing: "not_started",
        testing: "not_started",
        commissioning: "not_started",
      };
      hold_reason = "ROW compensation & revenue demarcation stay at Village Remuna (Tehsildar hearing scheduled)";
    } else if (i <= 19) {
      // Includes Pile foundation towers T17 & T18
      statuses = {
        excavation: "completed",
        foundation: "completed",
        erection: "completed",
        tack_welding: "completed",
        earthing: "completed",
        stringing: "in_progress",
        testing: "not_started",
        commissioning: "not_started",
      };
      dpr_ref = `${prefix}/OD/2627/DPR/0024`;
    } else if (i <= 25) {
      statuses = {
        excavation: "completed",
        foundation: "completed",
        erection: i <= 22 ? "completed" : "in_progress",
        tack_welding: i <= 21 ? "in_progress" : "not_started",
        earthing: i <= 22 ? "completed" : "not_started",
        stringing: "not_started",
        testing: "not_started",
        commissioning: "not_started",
      };
      dpr_ref = `${prefix}/OD/2627/DPR/0029`;
    } else if (i === 29) {
      // Forest tree felling hold on T29
      statuses = {
        excavation: "completed",
        foundation: "hold",
        erection: "not_started",
      };
      hold_reason = "Social forestry Stage-II tree enumeration & felling permission awaited from DFO Baripada";
    } else if (i <= 34) {
      statuses = {
        excavation: "completed",
        foundation: i <= 31 ? "completed" : "in_progress",
        erection: i <= 28 ? "in_progress" : "not_started",
        tack_welding: "not_started",
        earthing: "not_started",
        stringing: "not_started",
        testing: "not_started",
        commissioning: "not_started",
      };
    } else if (i <= 43) {
      statuses = {
        excavation: "completed",
        foundation: i <= 38 ? "completed" : i <= 41 ? "in_progress" : "not_started",
        erection: "not_started",
      };
    } else if (i <= 45) {
      statuses = {
        excavation: "in_progress",
      };
    } else {
      statuses = {};
    }

    towers.push(
      makeTowerRecord(i, {
        ap_code,
        tower_type: tType,
        body_ext,
        foundation_class: fClass,
        span_ahead_m,
        crossing,
        band,
        hold_reason,
        dpr_ref,
        agency: i <= 24 ? "Gang-A (Balasore Section)" : "Gang-B (Baisinga Section)",
        tfr_ohm: statuses.earthing === "completed" ? Number((5.2 + (i % 4) * 0.9).toFixed(1)) : undefined,
        statuses,
      })
    );
  }

  // 2. Build 6 Substation Bays for 400/220kV GSS Baisinga & 2×220kV Bay Extension at Balasore
  const allDone: Partial<Record<string, VisualStatus>> = {
    S1: "completed",
    S2: "completed",
    S3: "completed",
    S4: "completed",
    S5: "completed",
    S6: "completed",
    S7: "completed",
    S8: "completed",
    S9: "completed",
    S10: "completed",
  };
  const nearDone: Partial<Record<string, VisualStatus>> = {
    S1: "completed",
    S2: "completed",
    S3: "completed",
    S4: "completed",
    S5: "completed",
    S6: "completed",
    S7: "completed",
    S8: "in_progress",
    S9: "not_started",
    S10: "not_started",
  };
  const midErection: Partial<Record<string, VisualStatus>> = {
    S1: "completed",
    S2: "completed",
    S3: "completed",
    S4: "in_progress",
    S5: "not_started",
    S6: "completed",
    S7: "in_progress",
    S8: "not_started",
    S9: "not_started",
    S10: "not_started",
  };
  const civilAndStructDone: Partial<Record<string, VisualStatus>> = {
    S1: "completed",
    S2: "completed",
    S3: "completed",
    S4: "not_started",
    S5: "not_started",
    S6: "in_progress",
    S7: "not_started",
    S8: "not_started",
    S9: "not_started",
    S10: "not_started",
  };

  const bays = [
    {
      id: "bay_401",
      code: "BAY-401 (400kV)",
      name: "500MVA ICT-1 Bay (400/220/33kV Auto Transformer #1)",
      voltage: "400kV",
      equipment: [
        makeEquipmentRecord("b401_la", { type: "LA", tag: "401-LA", name: "390kV Gapless Metal Oxide Surge Arrester (3 Nos)", statuses: allDone }),
        makeEquipmentRecord("b401_cvt", { type: "CVT", tag: "401-CVT", name: "420kV Capacitive Voltage Transformer (3 Nos)", statuses: allDone }),
        makeEquipmentRecord("b401_iso", { type: "ISO", tag: "401-89A/B", name: "420kV 4000A Motorised Horizontal Center-Break Isolator", statuses: allDone }),
        makeEquipmentRecord("b401_cb", { type: "CB", tag: "401-52", name: "420kV 4000A 63kA SF6 Circuit Breaker w/ PIR & CSD", statuses: nearDone }),
        makeEquipmentRecord("b401_ct", { type: "CT", tag: "401-CT", name: "420kV 4000A 5-Core Dead-Tank Current Transformer", statuses: allDone }),
        makeEquipmentRecord("b401_ict", {
          type: "ICT",
          tag: "ICT-1 (500MVA)",
          name: "500MVA 400/220/33kV Auto Transformer #1 w/ NIFPES & OLTC",
          statuses: { S1: "completed", S2: "na", S3: "completed", S4: "completed", S5: "completed", S6: "completed", S7: "completed", S8: "in_progress", S9: "not_started", S10: "not_started" },
        }),
        makeEquipmentRecord("b401_bpi", { type: "BPI", tag: "401-BPI", name: "420kV Bus Post Insulator & Twin Moose Busbar String", statuses: allDone }),
        makeEquipmentRecord("b401_mk", { type: "MK", tag: "401-MK", name: "IP55 Outdoor Stainless Steel Bay Marshalling Kiosk", statuses: allDone }),
        makeEquipmentRecord("b401_crp", {
          type: "CRP",
          tag: "401-CRP/SAS",
          name: "IEC 61850 Transformer Differential & BCU Relay Panel",
          statuses: { S1: "na", S2: "na", S3: "completed", S4: "completed", S5: "na", S6: "completed", S7: "completed", S8: "in_progress", S9: "not_started", S10: "not_started" },
        }),
      ],
    },
    {
      id: "bay_402",
      code: "BAY-402 (400kV)",
      name: "500MVA ICT-2 Bay (400/220/33kV Auto Transformer #2)",
      voltage: "400kV",
      equipment: [
        makeEquipmentRecord("b402_la", { type: "LA", tag: "402-LA", name: "390kV Surge Arrester (3 Nos)", statuses: nearDone }),
        makeEquipmentRecord("b402_cvt", { type: "CVT", tag: "402-CVT", name: "420kV Capacitive Voltage Transformer", statuses: nearDone }),
        makeEquipmentRecord("b402_iso", { type: "ISO", tag: "402-89A/B", name: "420kV 4000A Motorised Isolator w/ Double Earth Switch", statuses: nearDone }),
        makeEquipmentRecord("b402_cb", {
          type: "CB",
          tag: "402-52",
          name: "420kV 4000A SF6 Circuit Breaker w/ Controlled Switching Device",
          hold_reason: "CSD point-on-wave controller firmware & DCRM kit calibration awaited from OEM engineer",
          statuses: { S1: "completed", S2: "completed", S3: "completed", S4: "completed", S5: "completed", S6: "completed", S7: "completed", S8: "hold", S9: "not_started", S10: "not_started" },
        }),
        makeEquipmentRecord("b402_ct", { type: "CT", tag: "402-CT", name: "420kV 4000A Current Transformer (3 Nos)", statuses: nearDone }),
        makeEquipmentRecord("b402_ict", {
          type: "ICT",
          tag: "ICT-2 (500MVA)",
          name: "500MVA 400/220/33kV Auto Transformer #2 w/ NIFPES",
          statuses: { S1: "completed", S2: "na", S3: "completed", S4: "in_progress", S5: "not_started", S6: "completed", S7: "in_progress", S8: "not_started", S9: "not_started", S10: "not_started" },
        }),
        makeEquipmentRecord("b402_bpi", { type: "BPI", tag: "402-BPI", name: "420kV Bus Post Insulator Set", statuses: nearDone }),
        makeEquipmentRecord("b402_mk", { type: "MK", tag: "402-MK", name: "Outdoor Bay Marshalling Kiosk", statuses: nearDone }),
        makeEquipmentRecord("b402_crp", {
          type: "CRP",
          tag: "402-CRP/SAS",
          name: "IEC 61850 Numerical Transformer Protection & BCU Panel",
          statuses: { S1: "na", S2: "na", S3: "completed", S4: "completed", S5: "na", S6: "completed", S7: "in_progress", S8: "not_started", S9: "not_started", S10: "not_started" },
        }),
      ],
    },
    {
      id: "bay_403",
      code: "BAY-403 (400kV)",
      name: "400kV 2×125MVAr Bus Reactor & 2×80MVAr Line Reactor Bays",
      voltage: "400kV",
      equipment: [
        makeEquipmentRecord("b403_la", { type: "LA", tag: "403-LA", name: "390kV & 145kV Neutral Surge Arresters", statuses: midErection }),
        makeEquipmentRecord("b403_iso", { type: "ISO", tag: "403-89", name: "420kV 4000A Motorised Reactor Isolator", statuses: midErection }),
        makeEquipmentRecord("b403_cb", { type: "CB", tag: "403-52", name: "420kV 4000A SF6 Reactor Switching CB w/ CSD", statuses: midErection }),
        makeEquipmentRecord("b403_ct", { type: "CT", tag: "403-CT", name: "420kV 4000A Current Transformer", statuses: midErection }),
        makeEquipmentRecord("b403_ict", {
          type: "ICT",
          tag: "BR-1/2 (125MVAr)",
          name: "2×125MVAr Bus Reactors & 2×80MVAr Line Reactors w/ NIFPES",
          statuses: { S1: "completed", S2: "na", S3: "completed", S4: "in_progress", S5: "not_started", S6: "completed", S7: "not_started", S8: "not_started", S9: "not_started", S10: "not_started" },
        }),
        makeEquipmentRecord("b403_bpi", { type: "BPI", tag: "403-NGR", name: "Neutral Grounding Reactor (NGR) & Post Insulators", statuses: civilAndStructDone }),
        makeEquipmentRecord("b403_mk", { type: "MK", tag: "403-MK", name: "Reactor Bay Marshalling Kiosk", statuses: midErection }),
        makeEquipmentRecord("b403_crp", {
          type: "CRP",
          tag: "403-CRP/SAS",
          name: "Reactor Protection & BCU Panel",
          statuses: { S1: "na", S2: "na", S3: "completed", S4: "completed", S5: "na", S6: "completed", S7: "in_progress", S8: "not_started", S9: "not_started", S10: "not_started" },
        }),
      ],
    },
    {
      id: "bay_201",
      code: "BAY-201 (220kV)",
      name: "220kV Balasore Line Feeder Bay-1 (at Baisinga GSS)",
      voltage: "220kV",
      equipment: [
        makeEquipmentRecord("b201_la", { type: "LA", tag: "201-LA", name: "216kV 10kA Station Class Surge Arrester (3 Nos)", statuses: allDone }),
        makeEquipmentRecord("b201_wt", { type: "WT", tag: "201-WT", name: "220kV 1250A 1.0mH PLCC Wave Trap (B+N Phase)", statuses: allDone }),
        makeEquipmentRecord("b201_cvt", { type: "CVT", tag: "201-CVT", name: "245kV Capacitive Voltage Transformer (3 Nos)", statuses: allDone }),
        makeEquipmentRecord("b201_iso", { type: "ISO", tag: "201-89L", name: "245kV 1600A Line Isolator w/ Double Earth Switch", statuses: allDone }),
        makeEquipmentRecord("b201_cb", { type: "CB", tag: "201-52", name: "245kV 3150A 50kA SF6 Live-Tank Circuit Breaker", statuses: allDone }),
        makeEquipmentRecord("b201_ct", { type: "CT", tag: "201-CT", name: "245kV 1600A 5-Core Current Transformer (3 Nos)", statuses: allDone }),
        makeEquipmentRecord("b201_bpi", { type: "BPI", tag: "201-BPI", name: "245kV Bus Post Insulator Set", statuses: allDone }),
        makeEquipmentRecord("b201_mk", { type: "MK", tag: "201-MK", name: "220kV Bay Marshalling Kiosk", statuses: allDone }),
        makeEquipmentRecord("b201_crp", {
          type: "CRP",
          tag: "201-CRP/SAS",
          name: "220kV Numerical Distance Protection (Main-I & II) + BCU",
          statuses: { S1: "na", S2: "na", S3: "completed", S4: "completed", S5: "na", S6: "completed", S7: "completed", S8: "completed", S9: "completed", S10: "completed" },
        }),
      ],
    },
    {
      id: "bay_202",
      code: "BAY-202 (220kV)",
      name: "220kV Balasore Line Feeder Bay-2 & Bus Coupler (at Baisinga GSS)",
      voltage: "220kV",
      equipment: [
        makeEquipmentRecord("b202_la", { type: "LA", tag: "202-LA", name: "216kV Surge Arrester (3 Nos)", statuses: nearDone }),
        makeEquipmentRecord("b202_wt", { type: "WT", tag: "202-WT", name: "220kV 1250A Wave Trap", statuses: nearDone }),
        makeEquipmentRecord("b202_cvt", { type: "CVT", tag: "202-CVT", name: "245kV Capacitive Voltage Transformer", statuses: nearDone }),
        makeEquipmentRecord("b202_iso", { type: "ISO", tag: "202-89A/B", name: "245kV 1600A Tandem Bus & Line Isolators", statuses: nearDone }),
        makeEquipmentRecord("b202_cb", { type: "CB", tag: "202-52", name: "245kV 3150A SF6 Circuit Breaker", statuses: nearDone }),
        makeEquipmentRecord("b202_ct", { type: "CT", tag: "202-CT", name: "245kV 1600A Current Transformer", statuses: nearDone }),
        makeEquipmentRecord("b202_bpi", { type: "BPI", tag: "202-BPI", name: "245kV Bus Post Insulators", statuses: allDone }),
        makeEquipmentRecord("b202_mk", { type: "MK", tag: "202-MK", name: "Outdoor Marshalling Kiosk", statuses: nearDone }),
        makeEquipmentRecord("b202_crp", {
          type: "CRP",
          tag: "202-CRP/SAS",
          name: "220kV Line Distance Protection & Bus Coupler BCU Panel",
          statuses: { S1: "na", S2: "na", S3: "completed", S4: "completed", S5: "na", S6: "completed", S7: "completed", S8: "in_progress", S9: "not_started", S10: "not_started" },
        }),
      ],
    },
    {
      id: "bay_203",
      code: "BAL-EXT (2×220kV)",
      name: "2×220kV Baisinga Feeder Bay Extension (at Existing Balasore GSS)",
      voltage: "220kV",
      equipment: [
        makeEquipmentRecord("b203_la", { type: "LA", tag: "BAL-LA", name: "216kV Surge Arrester (6 Nos for 2 Bays)", statuses: allDone }),
        makeEquipmentRecord("b203_wt", { type: "WT", tag: "BAL-WT", name: "220kV 1250A Wave Trap (2 Nos)", statuses: allDone }),
        makeEquipmentRecord("b203_cvt", { type: "CVT", tag: "BAL-CVT", name: "245kV Capacitive Voltage Transformer (6 Nos)", statuses: allDone }),
        makeEquipmentRecord("b203_iso", { type: "ISO", tag: "BAL-89", name: "245kV 1600A Motorised Isolators (10 Sets)", statuses: nearDone }),
        makeEquipmentRecord("b203_cb", { type: "CB", tag: "BAL-52", name: "245kV 3150A SF6 Circuit Breakers (2 Sets)", statuses: nearDone }),
        makeEquipmentRecord("b203_ct", { type: "CT", tag: "BAL-CT", name: "245kV 1600A Current Transformers (6 Nos)", statuses: allDone }),
        makeEquipmentRecord("b203_bpi", { type: "BPI", tag: "BAL-BPI", name: "245kV Bus Post Insulators (12 Nos)", statuses: allDone }),
        makeEquipmentRecord("b203_mk", { type: "MK", tag: "BAL-MK", name: "Bay Marshalling Kiosks (2 Nos)", statuses: allDone }),
        makeEquipmentRecord("b203_crp", {
          type: "CRP",
          tag: "BAL-CRP/PLCC",
          name: "220kV Line Protection, FOTE & Digital PLCC Panels at Balasore",
          statuses: { S1: "na", S2: "na", S3: "completed", S4: "completed", S5: "na", S6: "completed", S7: "completed", S8: "completed", S9: "in_progress", S10: "not_started" },
        }),
      ],
    },
  ];

  // 3. Build 14 Civil & Common Systems Work Packages (6-Step Chevron Tracker)
  const civilPackages = [
    makeChevronPackage("cw_01", "CW-01", "Land Grading, Geotechnical Survey & Switchyard Surfacing", "Earthwork & Site Prep", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "completed", C6: "completed" }, { budget_cr: 5.8 }),
    makeChevronPackage("cw_02", "CW-02", "RCC Compound Boundary Wall (1,280 RM) & Security Fencing", "Boundary & Security", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "completed", C6: "in_progress" }, { budget_cr: 3.12 }),
    makeChevronPackage("cw_03", "CW-03", "Main Control Room & Administrative Building (1,685 Sqm)", "Buildings", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress", C5: "not_started", C6: "not_started" }, { budget_cr: 4.92 }),
    makeChevronPackage("cw_04", "CW-04", "2×500MVA ICT Raft Foundations, Rail-cum-Road Track & Burnt Oil Pit", "Transformer Civil", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "completed", C6: "completed" }, { budget_cr: 2.47 }),
    makeChevronPackage("cw_05", "CW-05", "2×125MVAr & 2×80MVAr Shunt Reactor Plinths & RCC Fire Walls", "Reactor Civil", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress", C5: "not_started", C6: "not_started" }, { budget_cr: 1.65 }),
    makeChevronPackage("cw_06", "CW-06", "400kV & 220kV Gantry Tower & Equipment Plinths (8,150 Cum M25/M30)", "Switchyard Foundations", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "in_progress", C6: "not_started" }, { budget_cr: 9.85 }),
    makeChevronPackage("cw_07", "CW-07", "RCC Cable Trenches with Precast Covers & Road Crossings (6,200 RM)", "Cable Trenches", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress", C5: "not_started", C6: "not_started" }, { budget_cr: 4.2 }),
    makeChevronPackage("cw_08", "CW-08", "Internal Concrete Roads (7m/3.5m), Storm Drainage & Rainwater Harvesting", "Roads & Drainage", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "in_progress", C4: "not_started", C5: "not_started", C6: "not_started" }, { budget_cr: 3.95 }),
    makeChevronPackage("cw_09", "CW-09", "Main MS Rod Earth Mat (40mm Dia, 56,660 RM) & Treated Earth Pits", "Earthing System", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "in_progress", C6: "not_started" }, { budget_cr: 6.1 }),
    makeChevronPackage("cw_10", "CW-10", "Fire Fighting Pump House, Hydrant Ring, Deluge & 620 Cum Water Tank", "Fire Protection", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "in_progress", C4: "not_started", C5: "not_started", C6: "not_started" }, { budget_cr: 2.85 }),
    makeChevronPackage("cw_11", "CW-11", "Switchyard LED Illumination, 8×30m High-Mast & 12×46m Lightning Masts", "Lighting & DSLP", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress", C5: "not_started", C6: "not_started" }, { budget_cr: 1.92 }),
    makeChevronPackage("cw_12", "CW-12", "500kVA Silent DG Set, LT Switchgear, 220V & 48V Ni-Cd Battery Banks", "Aux Power (AC/DC)", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress", C5: "not_started", C6: "not_started" }, { budget_cr: 2.4 }),
    makeChevronPackage("cw_13", "CW-13", "IEC 61850 Substation Automation System (SAS), FOTE & SLDC Telemetry", "SAS & Telecom", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "in_progress", C4: "not_started", C5: "not_started", C6: "not_started" }, { budget_cr: 3.45 }),
    makeChevronPackage("cw_14", "CW-14", "Executive Transit Camp, Security Gate Complex & 32.5kWp Rooftop Solar", "Colony & Solar", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "in_progress", C3: "not_started", C4: "not_started", C5: "not_started", C6: "not_started" }, { budget_cr: 2.68 }),
  ];

  // 4. Build 6 O&M / Pre-Commissioning Readiness Work Packages
  const omPackages = [
    makeChevronPackage("om_01", "OM-01", "220kV D/C Line Span Clearance, Drone & IR Thermography Patrol", "Line Patrol", OM_TRACKER_STEPS, { O1: "completed", O2: "completed", O3: "completed", O4: "in_progress", O5: "not_started", O6: "not_started" }),
    makeChevronPackage("om_02", "OM-02", "Dry-Season Tower Footing Resistance (TFR <= 10 Ω) & Counterpoise Audit", "Earthing Audit", OM_TRACKER_STEPS, { O1: "completed", O2: "completed", O3: "completed", O4: "completed", O5: "in_progress", O6: "not_started" }),
    makeChevronPackage("om_03", "OM-03", "500MVA ICT-1/2 Oil DGA, SFRA, Tan-Delta & NIFPES Nitrogen Injection Test", "Transformer Diagnostics", OM_TRACKER_STEPS, { O1: "completed", O2: "completed", O3: "in_progress", O4: "not_started", O5: "not_started", O6: "not_started" }),
    makeChevronPackage("om_04", "OM-04", "48F OPGW Bi-Directional OTDR Splice Loss & FOTE/PLCC Speech/Protection Link", "Telecom & Protection", OM_TRACKER_STEPS, { O1: "completed", O2: "completed", O3: "completed", O4: "in_progress", O5: "not_started", O6: "not_started" }),
    makeChevronPackage("om_05", "OM-05", "CEIG Statutory EHV Inspection, PTCC, SER Railway & NHAI Crossing Permits", "Statutory Clearances", OM_TRACKER_STEPS, { O1: "completed", O2: "completed", O3: "in_progress", O4: "not_started", O5: "not_started", O6: "not_started" }),
    makeChevronPackage("om_06", "OM-06", "Mandatory Spares Handover (₹2.02 Cr), O&M Manuals & 72h Trial Run", "Handover & O&M", OM_TRACKER_STEPS, { O1: "completed", O2: "in_progress", O3: "not_started", O4: "not_started", O5: "not_started", O6: "not_started" }),
  ];

  return {
    id: `vt_${projectId}`,
    project_id: projectId,
    updated_at: now(),
    dpr_history: [
      {
        id: "vdpr_1",
        dpr_no: `${prefix}/OD/2627/DPR/0024`,
        date: addDays(-5),
        author: "Tariq Lone (Site Engineer)",
        summary: "Pile cap concreting & tower erection completed on T17–T18 (Budhabalanga River crossing); stringing rollers hoisted on T14–T18.",
        items_updated: 6,
      },
      {
        id: "vdpr_2",
        dpr_no: `${prefix}/OD/2627/DPR/0028`,
        date: addDays(-2),
        author: "Suresh Raina (Project Manager)",
        summary: "500MVA ICT-1 turret & bushing erection completed (S4); 220kV Balasore Feeder Bay-1 pre-commissioning tests signed off (S8–S10).",
        items_updated: 8,
      },
    ],
    sheets: [
      {
        id: "sh_optcl_line",
        type: "transmission_line",
        title: "220kV D/C Balasore–Baisinga Transmission Line (12.25 km · 47 Towers)",
        subtitle: "PO 4200002251/A & B · ACSR Zebra + 48F OPGW · 45 DA/DB/DC/DD Towers + 2 River Pile Towers",
        voltage: "220kV D/C",
        line_length_km: 12.25,
        start_gantry: "220kV Balasore GSS Gantry",
        end_gantry: "400/220kV Baisinga GSS Gantry",
        towers,
      },
      {
        id: "sh_optcl_sub",
        type: "substation",
        title: "400/220kV GSS Baisinga (2×500MVA) & Balasore 2×220kV Bay Extension",
        subtitle: "PO 4200002251/A & B · 2×500MVA ICTs + 2×125MVAr Bus Reactors + 2×80MVAr Line Reactors + Associated Substation Civil & Buildings",
        voltage: "400/220kV",
        bays,
        civil_packages: civilPackages.map((cp) => ({ ...cp })),
      },
      {
        id: "sh_optcl_civil",
        type: "civil",
        title: "400/220kV GSS Baisinga — Civil Buildings, Foundations & Infrastructure (Pictorial C1–C6 Tracker)",
        subtitle: "PO 4200002251/B Civil-Substation (₹47.33 Cr) + Civil-Transformer (₹2.91 Cr) + Civil-Bay-Ext (₹2.93 Cr)",
        packages: civilPackages,
      },
      {
        id: "sh_optcl_om",
        type: "om",
        title: "Pre-Commissioning Patrol, Statutory Clearances & O&M Readiness Tracker",
        subtitle: "Drone/Thermography Patrol, TFR <=10Ω Audit, Oil DGA/SFRA, CEIG/PTCC & Mandatory Spares Handover",
        packages: omPackages,
      },
    ],
  };
}

export function createVisualSheetFromConfig(rawConfig: Record<string, any>) {
  const compPreset = rawConfig.component_key
    ? VISUAL_COMPONENT_CATALOG.find((c) => c.key === rawConfig.component_key)
    : undefined;
  const config: Record<string, any> = {
    ...(compPreset?.default_config || {}),
    ...rawConfig,
    type: rawConfig.type || compPreset?.sheet_type || compPreset?.default_config?.type || "transmission_line",
    component_key: rawConfig.component_key || compPreset?.key || undefined,
    short_tab: rawConfig.short_tab || compPreset?.short_tab || undefined,
  };
  if (!rawConfig.title && compPreset?.default_config?.title) {
    config.title = compPreset.default_config.title;
  }
  if (!rawConfig.subtitle && compPreset?.default_config?.subtitle) {
    config.subtitle = compPreset.default_config.subtitle;
  }

  const sheetType = config.type || "transmission_line";
  const sheetId = `sh_${uid()}`;
  const isRailwayOhe =
    config.component_key === "masts" ||
    config.component_key === "electrification" ||
    String(config.voltage || "").toLowerCase().includes("25kv") ||
    String(config.title || "").toLowerCase().includes("ohe") ||
    String(config.title || "").toLowerCase().includes("mast");

  if (sheetType === "transmission_line") {
    const count = Math.min(120, Math.max(4, Number(config.tower_count) || 20));
    const voltage = config.voltage || (isRailwayOhe ? "25kV AC 50Hz OHE" : "220kV D/C");
    const lengthKm = Number(config.line_length_km) || Number((count * (isRailwayOhe ? 0.06 : 0.28)).toFixed(2));
    const towers = [];
    const tTypes = isRailwayOhe ? ["BFB", "RSJ", "TTC", "PORTAL"] : ["DA", "DB", "DC", "DD"];
    const stepTemplates: VisualStepTemplate[] = isRailwayOhe ? RAILWAY_OHE_STEPS : LINE_MILESTONES;
    const isElectrificationFocus = config.component_key === "electrification";

    for (let i = 1; i <= count; i++) {
      const isAngle = i === 1 || i === count || i % 5 === 0;
      const statuses: Record<string, VisualStatus> = isElectrificationFocus
        ? i <= Math.floor(count * 0.45)
          ? {
              excavation: "completed",
              foundation: "completed",
              erection: "completed",
              tack_welding: "completed",
              earthing: "completed",
              stringing: "completed",
              testing: i <= Math.floor(count * 0.25) ? "completed" : "in_progress",
            }
          : i <= Math.floor(count * 0.75)
          ? {
              excavation: "completed",
              foundation: "completed",
              erection: "completed",
              tack_welding: "completed",
              earthing: "completed",
              stringing: "in_progress",
            }
          : {
              excavation: "completed",
              foundation: "completed",
              erection: "in_progress",
            }
        : i <= Math.floor(count * 0.3)
        ? { excavation: "completed", foundation: "completed", erection: "completed", tack_welding: "in_progress" }
        : i <= Math.floor(count * 0.6)
        ? { excavation: "completed", foundation: "completed", erection: "in_progress" }
        : i <= Math.floor(count * 0.8)
        ? { excavation: "completed", foundation: "in_progress" }
        : {};

      const rec = makeTowerRecord(i, {
        ap_code: isRailwayOhe
          ? i === 1
            ? "FP-1"
            : i === count
            ? "SP-1"
            : isAngle
            ? `ATD-${Math.ceil(i / 5)}`
            : `LOC-${i}`
          : i === 1
          ? "G1"
          : i === count
          ? "G2"
          : isAngle
          ? `AP${Math.ceil(i / 5)}`
          : `${i}`,
        tower_type: isAngle ? tTypes[3] : tTypes[i % 4],
        body_ext: isRailwayOhe ? 0 : i % 3 === 0 ? 3 : 0,
        foundation_class: i % 7 === 0 ? "W" : "N",
        span_ahead_m: i === count ? 0 : isRailwayOhe ? 54 : 260,
        agency: isRailwayOhe ? "OHE & Mast Erection Gang" : "Chenab Valley Electrical Works",
        statuses,
      });
      // Re-key subtasks with RAILWAY_OHE_STEPS if railway OHE
      if (isRailwayOhe) {
        for (const tpl of RAILWAY_OHE_STEPS) {
          const st: VisualStatus = statuses[tpl.key] || "not_started";
          rec.milestones[tpl.key] = makeStepRecord(st, tpl);
        }
      }
      towers.push(rec);
    }
    return {
      id: sheetId,
      type: "transmission_line",
      component_key: config.component_key || (isRailwayOhe ? "masts" : "transmission_towers"),
      short_tab:
        config.short_tab ||
        (config.component_key === "electrification"
          ? "Electrification"
          : isRailwayOhe
          ? "Masts & OHE"
          : "Transmission Line"),
      unit_prefix: isRailwayOhe ? "M" : "T",
      unit_label: isRailwayOhe ? "Mast / Portal" : "Tower",
      step_templates: stepTemplates,
      title:
        config.title ||
        (isRailwayOhe
          ? `${voltage} Railway OHE Masts & Electrification Tracker (${count} Masts)`
          : `${voltage} Transmission Line Visual Tracker (${count} Towers)`),
      subtitle:
        config.subtitle ||
        (isRailwayOhe
          ? `${lengthKm} TKM · House-per-Mast (R1–R8) Pictorial Progress Chart`
          : `${lengthKm} km · House-per-Tower Pictorial Progress Chart`),
      voltage,
      line_length_km: lengthKm,
      start_gantry: config.start_gantry || (isRailwayOhe ? "TSS Feeding Post (FP)" : "Sending End Gantry"),
      end_gantry: config.end_gantry || (isRailwayOhe ? "Sectioning Post (SP / SSP)" : "Receiving End Gantry"),
      towers,
    };
  }

  if (sheetType === "substation") {
    const isSsp = config.component_key === "ssp";
    const isTss = config.component_key === "tss";
    const bayNames: string[] =
      Array.isArray(config.bay_names) && config.bay_names.length > 0
        ? config.bay_names
        : typeof config.bay_names === "string" && config.bay_names.trim()
        ? config.bay_names.split(",").map((s: string) => s.trim()).filter(Boolean)
        : ["Feeder Bay-1", "Transformer Bay-1", "Bus Coupler Bay", "Feeder Bay-2"];
    const voltage = config.voltage || (isSsp ? "25kV AC OHE" : isTss ? "132/25kV AC" : "132/33kV");
    const bays = Array.isArray(config.bays) && config.bays.length > 0
      ? config.bays
      : bayNames.map((bName, idx) => ({
          id: `bay_${uid()}`,
          code: isSsp ? `SSP-0${idx + 1}` : isTss ? `TSS-0${idx + 1}` : `BAY-0${idx + 1}`,
          name: bName,
          voltage,
          equipment: isSsp
            ? [
                makeEquipmentRecord(`eq_${uid()}`, { type: "LA", tag: `SSP${idx + 1}-LA`, name: "25kV 10kA Gapless Surge Arrester", statuses: { S1: "completed", S2: "completed", S3: "completed", S4: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "PT", tag: `SSP${idx + 1}-PT`, name: "25kV Potential Transformer (Line Indication)", statuses: { S1: "completed", S2: "completed", S3: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "ISO", tag: `SSP${idx + 1}-89`, name: "25kV Double-Pole Manual/Motorised Isolator", statuses: { S1: "completed", S2: "completed", S3: "in_progress" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CB", tag: `SSP${idx + 1}-BM`, name: "25kV Outdoor Vacuum Interrupter (Bridging / Paralleling BM)", statuses: { S1: "completed", S2: "completed", S3: "completed", S4: "in_progress" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CT", tag: `SSP${idx + 1}-CT`, name: "25kV Protection & Metering CT", statuses: { S1: "completed", S2: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "ICT", tag: `SSP${idx + 1}-AT`, name: "25kV/230V 10kVA Auxiliary Supply Transformer", statuses: { S1: "completed", S2: "completed", S3: "in_progress" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "MK", tag: `SSP${idx + 1}-MK`, name: "Outdoor Marshalling & Battery Charger Kiosk", statuses: { S1: "completed", S2: "in_progress" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CRP", tag: `SSP${idx + 1}-RTU`, name: "SCADA Remote Terminal Unit (RTU) & Telecontrol Panel", statuses: { S1: "na", S2: "na", S3: "completed", S4: "in_progress" } }),
              ]
            : [
                makeEquipmentRecord(`eq_${uid()}`, { type: "LA", tag: `B${idx + 1}-LA`, name: "Surge Arrester (3 Nos)", statuses: { S1: "completed", S2: "completed", S3: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CVT", tag: `B${idx + 1}-CVT`, name: "Capacitive Voltage Transformer", statuses: { S1: "completed", S2: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "ISO", tag: `B${idx + 1}-89`, name: "Motorised Isolator w/ Earth Switch", statuses: { S1: "completed", S2: "in_progress" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CB", tag: `B${idx + 1}-52`, name: "SF6 / Vacuum Circuit Breaker", statuses: { S1: "completed", S3: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CT", tag: `B${idx + 1}-CT`, name: "Current Transformer (3 Nos)", statuses: { S1: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "ICT", tag: `B${idx + 1}-TR`, name: isTss ? "21.6/30.24 MVA 132/25kV Traction Power Transformer" : "Power / Auto Transformer", statuses: { S1: "completed", S2: "na", S3: "in_progress" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "MK", tag: `B${idx + 1}-MK`, name: "Outdoor Bay Marshalling Kiosk", statuses: { S1: "completed" } }),
                makeEquipmentRecord(`eq_${uid()}`, { type: "CRP", tag: `B${idx + 1}-CRP`, name: isTss ? "Traction Protection, RPC & SCADA RTU Panel" : "Control, Relay & SAS BCU Panel", statuses: { S1: "na", S2: "na", S3: "completed" } }),
              ],
        }));

    const defaultSubCivil = [
      makeChevronPackage(`scw_${uid()}`, "SS-BLD-01", "Main Control Room & Relay Building (G+1 RCC Framed)", "Buildings", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress" }, { civil_archetype: "building", budget_cr: 3.85, specs: "1,450 Sqm · RCC Framed + Cable Basement" }),
      makeChevronPackage(`scw_${uid()}`, "SS-FND-01", "Power Transformer / ICT Raft Foundations, Fire Wall & Burnt Oil Pit", "Transformer Civil", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "in_progress" }, { civil_archetype: "transformer_foundation", budget_cr: 2.1, specs: "M30 RCC Raft + Rail Track + 7.5m Baffle Wall" }),
      makeChevronPackage(`scw_${uid()}`, "SS-FND-02", "Switchyard Gantry Tower & Equipment Plinth Foundations", "Switchyard Foundations", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress" }, { civil_archetype: "equipment_foundation", budget_cr: 4.5, specs: "M25/M30 RCC Chimney & Pedestals" }),
      makeChevronPackage(`scw_${uid()}`, "SS-TRN-01", "RCC Cable Trenches with Precast Covers & Road Culverts", "Cable Trenches", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "in_progress" }, { civil_archetype: "cable_trench", budget_cr: 1.95, specs: "3,400 RM · 3-Tier GI Cable Trays" }),
      makeChevronPackage(`scw_${uid()}`, "SS-BND-01", "Compound Boundary Wall, Security Gate & Yard Surfacing", "Boundary & Security", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "completed", C5: "completed" }, { civil_archetype: "boundary_wall", budget_cr: 1.8, specs: "950 RM · 2.4m Brick/Precast + Concertina" }),
      makeChevronPackage(`scw_${uid()}`, "SS-ERT-01", "Main MS Rod Earth Mat Grid & Treated Bentonite Earth Pits", "Earthing System", CIVIL_CHEVRON_STEPS, { C1: "completed", C2: "completed", C3: "completed", C4: "in_progress" }, { civil_archetype: "earthing_grid", budget_cr: 2.4, specs: "40mm MS Rod · R_grid < 0.5 Ω" }),
    ];

    return {
      id: sheetId,
      type: "substation",
      component_key: config.component_key || "grid_substation_bays",
      short_tab: config.short_tab || (isSsp ? "SSP / SP" : isTss ? "TSS" : "Grid Substation"),
      title: config.title || `${voltage} Substation Bay-Wise Equipment & Civil Tracker`,
      subtitle: config.subtitle || `${bays.length} Switchyard Bays (S1–S10) + Associated Substation Buildings & Civil Foundations (C1–C6)`,
      voltage,
      bays,
      civil_packages: Array.isArray(config.civil_packages) ? config.civil_packages : defaultSubCivil,
    };
  }

  if (sheetType === "civil") {
    const isTrackOrRoad =
      config.component_key === "civil_track_laying" ||
      config.component_key === "civil_roads";
    const stepTemplates: VisualStepTemplate[] =
      Array.isArray(config.step_templates) && config.step_templates.length > 0
        ? config.step_templates
        : isTrackOrRoad
        ? CIVIL_ROADS_TRACK_STEPS
        : CIVIL_CHEVRON_STEPS;
    const pkgNames: string[] =
      Array.isArray(config.package_names) && config.package_names.length > 0
        ? config.package_names
        : typeof config.package_names === "string" && config.package_names.trim()
        ? config.package_names.split(",").map((s: string) => s.trim()).filter(Boolean)
        : [
            "Land Grading & Compound Wall",
            "Control Room & Admin Building",
            "Transformer & Reactor Plinth Foundations",
            "Switchyard Gantry & Equipment Foundations",
            "RCC Cable Trenches & Concrete Roads",
            "Main Earth Grid, Fire Fighting & Yard Lighting",
          ];
    const codePrefix =
      config.component_key === "foundations"
        ? "FND"
        : config.component_key === "civil_track_laying"
        ? "TRK"
        : config.component_key === "civil_roads"
        ? "RD"
        : "CW";
    const k1 = stepTemplates[0]?.key || "C1";
    const k2 = stepTemplates[1]?.key || "C2";
    const k3 = stepTemplates[2]?.key || "C3";
    const packages = pkgNames.map((pName, idx) =>
      makeChevronPackage(`cw_${uid()}`, `${codePrefix}-0${idx + 1}`, pName, config.short_tab || "Civil & Common", stepTemplates, {
        [k1]: "completed",
        [k2]: idx < 3 ? "completed" : "in_progress",
        [k3]: idx === 0 ? "in_progress" : "not_started",
      })
    );
    return {
      id: sheetId,
      type: "civil",
      component_key: config.component_key || "civil_buildings",
      short_tab: config.short_tab || "Civil Works",
      step_templates: stepTemplates,
      title: config.title || "Civil & Common Systems (6-Step Chevron Tracker)",
      subtitle: config.subtitle || `${packages.length} Work Packages · Pictorial Progress Chevrons`,
      packages,
    };
  }

  // O&M or S&T (Signalling & Telecom) specialized works
  const isSt = config.component_key === "s_and_t";
  const stepTemplates: VisualStepTemplate[] =
    Array.isArray(config.step_templates) && config.step_templates.length > 0
      ? config.step_templates
      : isSt
      ? RAILWAY_ST_STEPS
      : OM_TRACKER_STEPS;
  const omNames: string[] =
    Array.isArray(config.package_names) && config.package_names.length > 0
      ? config.package_names
      : typeof config.package_names === "string" && config.package_names.trim()
      ? config.package_names.split(",").map((s: string) => s.trim()).filter(Boolean)
      : [
          "Line & Switchyard IR Thermography Patrol",
          "Hotspot & Insulator Defect Rectification",
          "Tower Footing Resistance (TFR) & Earth Grid Measurement",
          "Transformer Oil BDV / DGA & Protection Relay Audit",
          "ROW Tree Trimming & Statutory CEIG Compliance",
        ];
  const codePrefix = isSt ? "ST" : "OM";
  const k1 = stepTemplates[0]?.key || "O1";
  const k2 = stepTemplates[1]?.key || "O2";
  const k3 = stepTemplates[2]?.key || "O3";
  const packages = omNames.map((pName, idx) =>
    makeChevronPackage(`om_${uid()}`, `${codePrefix}-0${idx + 1}`, pName, config.short_tab || (isSt ? "S&T Works" : "O&M Works"), stepTemplates, {
      [k1]: "completed",
      [k2]: idx < 2 ? "completed" : "in_progress",
      [k3]: idx === 0 ? "in_progress" : "not_started",
    })
  );
  return {
    id: sheetId,
    type: "om",
    component_key: config.component_key || (isSt ? "s_and_t" : "om_patrol"),
    short_tab: config.short_tab || (isSt ? "S&T" : "O&M"),
    step_templates: stepTemplates,
    title: config.title || (isSt ? "Signalling & Telecommunication (S&T) Visual Tracker" : "O&M, Patrol & Diagnostic Visual Tracker"),
    subtitle: config.subtitle || `${packages.length} Work Packages · Pictorial Lifecycle Chevrons`,
    packages,
  };
}

export function buildDefaultProjectVisualTracker(project: Record<string, any>, prefix = "JKEE") {
  const pName = project.name || "EPC Project";
  const lineSheet = createVisualSheetFromConfig({
    type: "transmission_line",
    title: `${project.code} — Feeder & Line Visual Progress Chart (20 Towers/Poles)`,
    subtitle: `${pName} · House-per-Tower Pictorial Progress System`,
    voltage: "33kV / 66kV",
    tower_count: 20,
    line_length_km: 8.5,
  });
  const subSheet = createVisualSheetFromConfig({
    type: "substation",
    title: `${project.code} — Switchyard Bay-Wise Equipment Visual Tracker`,
    subtitle: `${pName} · Equipment S1–S10 Pictorial Matrix`,
    voltage: "33/11kV",
    bay_names: ["Incoming Feeder Bay-1", "Power Transformer Bay-1", "Power Transformer Bay-2", "Outgoing Feeder Bay-1"],
  });
  const civilSheet = createVisualSheetFromConfig({
    type: "civil",
    title: `${project.code} — Civil & Common Systems (6-Step Chevron Tracker)`,
    subtitle: `${pName} · Civil, Earthing, Control Room & Yard Services`,
  });
  const omSheet = createVisualSheetFromConfig({
    type: "om",
    title: `${project.code} — O&M & Pre-Commissioning Visual Tracker`,
    subtitle: `${pName} · Patrol, Testing & Statutory Handover`,
  });

  return {
    id: `vt_${project.id}`,
    project_id: project.id,
    updated_at: now(),
    dpr_history: [
      {
        id: `vdpr_${uid()}`,
        dpr_no: `${prefix}/2526/DPR/0003`,
        date: today(),
        author: "Tariq Lone (Site Engineer)",
        summary: "Initial site progress synced to Pictorial Visual Tracking System.",
        items_updated: 5,
      },
    ],
    sheets: [lineSheet, subSheet, civilSheet, omSheet],
  };
}

