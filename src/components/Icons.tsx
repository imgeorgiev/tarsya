import { Bus, Car, Cog, Forklift, Motorbike, Tractor, Truck, Wheat, type LucideProps } from "lucide-react";

const MAP = {
  CAR: Car,
  VAN: Bus,
  TRUCK: Truck,
  MOTORCYCLE: Motorbike,
  TRACTOR: Tractor,
  COMBINE: Wheat,
  CONSTRUCTION: Forklift,
  OTHER: Cog,
} as const;

export function VehicleIcon({ vt, ...props }: { vt?: string | null } & Omit<LucideProps, "type">) {
  const Icon = MAP[(vt ?? "OTHER") as keyof typeof MAP] ?? Cog;
  return <Icon {...props} />;
}

export function Logo({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-want-600 text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="m15 15 5 5" />
          <path d="M10.5 7.5v6M7.5 10.5h6" />
        </svg>
      </span>
      <span className="text-xl font-extrabold tracking-tight text-ink">{label}</span>
    </span>
  );
}
