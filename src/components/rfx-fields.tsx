import type { FieldConfig, FieldValue } from "@/lib/fields";
import { formatValue, isRequired, optionsOf } from "@/lib/fields";
import { inputClass } from "./ui";

const LONG_TEXT = new Set(["technical_specification", "scope_summary", "required_guarantees", "penalty_rules", "evaluation_method", "required_norms"]);

/** Groups fields in the order of field_config (display folders of the data model). */
export function groupFields(fields: FieldConfig[]): [string, FieldConfig[]][] {
  const groups = new Map<string, FieldConfig[]>();
  for (const f of fields) groups.set(f.field_group, [...(groups.get(f.field_group) ?? []), f]);
  return [...groups.entries()];
}

/** Editable input for one field, typed by field_config. */
export function FieldInput({ field, value, stageType }: { field: FieldConfig; value: FieldValue; stageType: string }) {
  const required = isRequired(field, stageType);
  const label = (
    <span>
      {field.label}
      {field.unit && <span className="font-normal text-[#566074]"> ({field.unit})</span>}
      {required && <span className="text-[#8F1D1D]"> *</span>}
      {field.storage === "JSON" && <span className="ml-1 rounded bg-[#F4F5F8] px-1 text-[10px] font-normal text-[#566074]">spec</span>}
    </span>
  );
  if (field.field_type === "BOOL") {
    return (
      <label className="flex min-h-9 items-start gap-3 font-semibold">
        <input type="checkbox" name={field.field_name} defaultChecked={Boolean(value)} className="mt-0.5 h-5 w-5 accent-[#1F3A93]" />
        {label}
      </label>
    );
  }
  let control;
  if (field.field_type === "CHOICE") {
    control = (
      <select name={field.field_name} defaultValue={value == null ? "" : String(value)} className={inputClass}>
        <option value="">–</option>
        {optionsOf(field).map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (field.field_type === "TEXT" && LONG_TEXT.has(field.field_name)) {
    control = <textarea name={field.field_name} defaultValue={value == null ? "" : String(value)} rows={3} className={`${inputClass} py-2`} />;
  } else {
    control = (
      <input
        name={field.field_name}
        type={field.field_type === "DATE" ? "date" : "text"}
        inputMode={field.field_type === "NUMBER" ? "decimal" : undefined}
        defaultValue={value == null ? "" : String(value)}
        className={inputClass}
      />
    );
  }
  return (
    <label className={`flex flex-col gap-1 font-semibold ${LONG_TEXT.has(field.field_name) ? "md:col-span-2" : ""}`}>
      {label}
      {control}
    </label>
  );
}

/** Read-only view of one field. */
export function FieldView({ field, value }: { field: FieldConfig; value: FieldValue }) {
  return (
    <div className={LONG_TEXT.has(field.field_name) ? "md:col-span-2" : ""}>
      <div className="text-xs font-semibold uppercase tracking-wide text-[#566074]">{field.label}</div>
      <div className="whitespace-pre-line">{formatValue(field, value)}</div>
    </div>
  );
}
