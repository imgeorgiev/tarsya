"use client";

import { useState } from "react";
import { MAKES, VEHICLE_TYPES, makesForType } from "@/data/vehicles";
import { useI18n } from "@/i18n/client";

type Props = {
  defaults?: { vt?: string | null; make?: string | null; model?: string | null };
  names?: { vt: string; make: string; model: string };
  required?: boolean;
  anyLabels?: boolean; // show "any" options (search) vs "select…" (post form)
  onChange?: (v: { vt: string; make: string; model: string }) => void;
  layout?: "stack" | "grid";
};

export function VehicleFilter({ defaults, names = { vt: "vt", make: "make", model: "model" }, required, anyLabels = true, onChange, layout = "stack" }: Props) {
  const { t } = useI18n();
  const [vt, setVt] = useState(defaults?.vt ?? "");
  const [make, setMake] = useState(defaults?.make ?? "");
  const [model, setModel] = useState(defaults?.model ?? "");

  const makes = makesForType(vt || null);
  const models = MAKES.find((m) => m.name === make)?.models ?? [];

  const update = (next: { vt: string; make: string; model: string }) => {
    setVt(next.vt);
    setMake(next.make);
    setModel(next.model);
    onChange?.(next);
  };

  return (
    <div className={layout === "grid" ? "grid gap-3 sm:grid-cols-3" : "space-y-3"}>
      <div>
        <label className="label" htmlFor={`f-${names.vt}`}>{t.search.vehicleType}</label>
        <select
          id={`f-${names.vt}`}
          name={names.vt}
          className="input"
          value={vt}
          required={required}
          onChange={(e) => {
            const v = e.target.value;
            const keepMake = makesForType(v || null).some((m) => m.name === make);
            update({ vt: v, make: keepMake ? make : "", model: keepMake ? model : "" });
          }}
        >
          <option value="">{anyLabels ? t.search.anyType : t.post.select}</option>
          {VEHICLE_TYPES.map((v) => (
            <option key={v} value={v}>{t.vehicleTypes[v]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`f-${names.make}`}>{t.search.make}</label>
        <select
          id={`f-${names.make}`}
          name={names.make}
          className="input"
          value={make}
          onChange={(e) => {
            const m = e.target.value;
            const mk = MAKES.find((x) => x.name === m);
            const nextVt = vt || (mk && mk.types.length === 1 ? mk.types[0] : "");
            update({ vt: nextVt, make: m, model: "" });
          }}
        >
          <option value="">{t.search.anyMake}</option>
          {makes.map((m) => (
            <option key={m.name} value={m.name}>{m.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`f-${names.model}`}>{t.search.model}</label>
        <select
          id={`f-${names.model}`}
          name={names.model}
          className="input"
          value={model}
          disabled={!make}
          onChange={(e) => update({ vt, make, model: e.target.value })}
        >
          <option value="">{t.search.anyModel}</option>
          {models.map((m) => (
            <option key={m.name} value={m.name}>{m.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
