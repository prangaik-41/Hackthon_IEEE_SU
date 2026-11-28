import { Plus, Trash2 } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CONTENT_TABLES, type FieldDef } from "@/lib/content-schema";
import { saveContentAction, deleteContentAction } from "@/app/admin/actions";
import { toLocalInput, cn } from "@/lib/utils";

type Row = Record<string, unknown> & { id: string };

function FieldInput({ f, row, prefix, uuidOptions }: { f: FieldDef; row?: Row; prefix: string; uuidOptions?: { value: string; label: string }[] }) {
  const id = `${prefix}-${f.name}`;
  const value = row?.[f.name];
  if (f.type === "bool") {
    return <Checkbox id={id} name={f.name} defaultChecked={row ? Boolean(value) : f.name !== "send_email" && f.name !== "pinned"} label={f.label} className={f.wide ? "sm:col-span-2" : ""} />;
  }
  return (
    <Field label={f.label} htmlFor={id} required={f.required} hint={f.hint} className={cn(f.wide && "sm:col-span-2")}>
      {f.type === "textarea" ? (
        <Textarea id={id} name={f.name} defaultValue={(value as string) ?? ""} rows={3} required={f.required} />
      ) : f.type === "select" || f.type === "uuid" ? (
        <Select id={id} name={f.name} defaultValue={(value as string) ?? (f.type === "uuid" ? "" : f.options?.[0]?.value)} required={f.required}>
          {f.type === "uuid" ? <option value="">All rounds</option> : null}
          {(f.type === "uuid" ? uuidOptions : f.options)?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      ) : f.type === "datetime" ? (
        <Input id={id} name={f.name} type="datetime-local" defaultValue={toLocalInput(value as string)} />
      ) : f.type === "date" ? (
        <Input id={id} name={f.name} type="date" defaultValue={(value as string) ?? ""} />
      ) : f.type === "list" ? (
        <Textarea id={id} name={f.name} rows={3} defaultValue={Array.isArray(value) ? value.join(",\n") : ""} />
      ) : (
        <Input id={id} name={f.name} type={f.type === "int" || f.type === "number" ? "number" : "text"} step={f.type === "number" ? "0.01" : undefined} defaultValue={(value as string | number | undefined) ?? ""} required={f.required} />
      )}
    </Field>
  );
}

/** Generic CRUD editor driven by CONTENT_TABLES (validated again on the server). */
export function ContentEditor({ table, rows, description, uuidOptions }: { table: keyof typeof CONTENT_TABLES; rows: Row[]; description?: string; uuidOptions?: { value: string; label: string }[] }) {
  const def = CONTENT_TABLES[table];
  return (
    <Card>
      <CardHeader title={def.title} description={description} />
      <CardBody className="space-y-4">
        {rows.length === 0 ? <p className="text-sm text-muted">Nothing here yet.</p> : null}
        {rows.map((row) => (
          <details key={row.id} className="group rounded-2xl border border-line">
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <span className="truncate">{String(row[def.labelField] ?? "Untitled")}</span>
              <span className="flex items-center gap-2 text-xs font-normal text-muted">
                {"is_active" in row ? (row.is_active ? "Active" : "Inactive") : "is_published" in row ? (row.is_published ? "Published" : "Draft") : null}
                <span className="text-electric group-open:hidden">Edit</span>
              </span>
            </summary>
            <div className="border-t border-line p-4">
              <ActionForm action={saveContentAction} className="grid gap-4 sm:grid-cols-2">
                <input type="hidden" name="_table" value={def.table} />
                <input type="hidden" name="_id" value={row.id} />
                {def.fields.map((f) => <FieldInput key={f.name} f={f} row={row} prefix={row.id} uuidOptions={uuidOptions} />)}
                <div className="sm:col-span-2"><SubmitButton size="sm" pendingLabel="Saving…">Save</SubmitButton></div>
              </ActionForm>
              <ActionForm action={deleteContentAction} confirm="Delete this item permanently?" confirmLabel="Delete" confirmTone="danger" className="mt-3" showInlineError={false}>
                <input type="hidden" name="_table" value={def.table} />
                <input type="hidden" name="_id" value={row.id} />
                <SubmitButton variant="ghost" size="sm" className="text-red-600"><Trash2 className="size-4" /> Delete</SubmitButton>
              </ActionForm>
            </div>
          </details>
        ))}
        <details className="rounded-2xl border border-dashed border-electric/50 bg-electric/[0.02]">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-semibold text-electric [&::-webkit-details-marker]:hidden"><Plus className="size-4" /> Add new</summary>
          <div className="border-t border-line p-4">
            <ActionForm action={saveContentAction} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="_table" value={def.table} />
              {def.fields.map((f) => <FieldInput key={f.name} f={f} prefix={`new-${def.table}`} uuidOptions={uuidOptions} />)}
              <div className="sm:col-span-2"><SubmitButton size="sm" pendingLabel="Creating…">Create</SubmitButton></div>
            </ActionForm>
          </div>
        </details>
      </CardBody>
    </Card>
  );
}
