import { db } from "./db";

/**
 * Form fields of the RFx, described by the field_config table (DECISIONS.md D5, D6).
 * General fields are columns of rfx; domain fields live in rfx.spec_json. Both are read and written here.
 */
export type FieldType = "TEXT" | "NUMBER" | "DATE" | "BOOL" | "CHOICE";
export type FieldConfig = {
  field_config_id: number;
  field_name: string;
  label: string;
  field_group: string;
  storage: "COLUMN" | "JSON";
  field_type: FieldType;
  unit: string | null;
  options: string | null;
  visible_in_stages: string;
  required_in_stages: string;
  sort_order: number;
};

export type FieldValue = string | number | boolean | null;

const stagesOf = (list: string) => list.split(",").map((s) => s.trim()).filter(Boolean);

export function allFields(): FieldConfig[] {
  return db().prepare("SELECT * FROM field_config ORDER BY sort_order").all() as FieldConfig[];
}

/** Fields the form shows for a stage type (RFI, RFS, RFP, RFQ, CUSTOM). */
export function fieldsForStage(stageType: string): FieldConfig[] {
  return allFields().filter((f) => {
    const stages = stagesOf(f.visible_in_stages);
    return stages.includes("ALL") || stages.includes(stageType);
  });
}

export function isRequired(field: FieldConfig, stageType: string): boolean {
  return stagesOf(field.required_in_stages).includes(stageType);
}

export function optionsOf(field: FieldConfig): string[] {
  return field.options ? field.options.split("|").map((o) => o.trim()) : [];
}

/** Value of one field from an rfx row (column or spec_json). */
export function readField(rfx: Record<string, unknown>, field: FieldConfig): FieldValue {
  if (field.storage === "JSON") {
    const spec = JSON.parse(String(rfx.spec_json ?? "{}")) as Record<string, FieldValue>;
    return spec[field.field_name] ?? null;
  }
  const value = rfx[field.field_name];
  if (field.field_type === "BOOL") return value == null ? null : Boolean(value);
  return (value as FieldValue) ?? null;
}

/** Turns form input into a typed value; returns an error text for invalid input. */
export function parseInput(field: FieldConfig, raw: FormDataEntryValue | null): { value: FieldValue } | { error: string } {
  if (field.field_type === "BOOL") return { value: raw === "on" || raw === "true" };
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text === "") return { value: null };
  switch (field.field_type) {
    case "NUMBER": {
      const n = Number(text.replace(",", "."));
      return Number.isFinite(n) ? { value: n } : { error: `${field.label}: please enter a number.` };
    }
    case "DATE":
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? { value: text } : { error: `${field.label}: please enter a date.` };
    case "CHOICE":
      return optionsOf(field).includes(text) ? { value: text } : { error: `${field.label}: please pick one of the options.` };
    default:
      return { value: text };
  }
}

/** Writes typed values into the rfx row: columns directly, domain fields merged into spec_json. */
export function writeFields(rfxId: string, values: Map<FieldConfig, FieldValue>) {
  const database = db();
  const row = database.prepare("SELECT spec_json FROM rfx WHERE rfx_id = ?").get(rfxId) as { spec_json: string } | undefined;
  if (!row) throw new Error(`Unknown tender ${rfxId}`);
  const spec = JSON.parse(row.spec_json || "{}") as Record<string, FieldValue>;
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  for (const [field, value] of values) {
    if (field.storage === "JSON") {
      if (value === null) delete spec[field.field_name];
      else spec[field.field_name] = value;
      continue;
    }
    // Column names come from field_config, never from the request; still check them.
    if (!/^[a-z_]+$/.test(field.field_name)) throw new Error(`Invalid field name ${field.field_name}`);
    sets.push(`"${field.field_name}" = ?`);
    params.push(typeof value === "boolean" ? (value ? 1 : 0) : value);
  }
  sets.push("spec_json = ?");
  params.push(JSON.stringify(spec));
  database.prepare(`UPDATE rfx SET ${sets.join(", ")} WHERE rfx_id = ?`).run(...params, rfxId);
}

/** Display text of a value, with unit. */
export function formatValue(field: FieldConfig, value: FieldValue): string {
  if (value === null || value === "") return "–";
  if (field.field_type === "BOOL") return value ? "Yes" : "No";
  if (field.field_type === "NUMBER" && typeof value === "number") {
    return `${value.toLocaleString("en-GB")}${field.unit ? ` ${field.unit}` : ""}`;
  }
  if (field.field_type === "DATE") return formatDate(String(value));
  return String(value);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Whole days from now until a date (negative when past); null without a date. */
export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400_000);
}
