import type { PartCategory } from "@/data/vehicles";
import { keys } from "./normalize";
import { conceptsIn } from "./synonyms";

const CONCEPT_CATEGORY: Record<string, PartCategory> = {
  headlight: "LIGHTING", taillight: "LIGHTING", fog_light: "LIGHTING", bulb: "LIGHTING",
  gearbox: "TRANSMISSION", clutch: "TRANSMISSION", flywheel: "TRANSMISSION", differential: "TRANSMISSION", driveshaft: "TRANSMISSION",
  engine: "ENGINE", turbo: "ENGINE", injector: "ENGINE", injection_pump: "ENGINE", cylinder_head: "ENGINE", piston: "ENGINE",
  gasket: "ENGINE", belt: "ENGINE", oil_pump: "ENGINE", exhaust: "ENGINE",
  hydraulic: "HYDRAULICS", hydraulic_pump: "HYDRAULICS", hydraulic_cylinder: "HYDRAULICS", hydraulic_hose: "HYDRAULICS", distributor: "HYDRAULICS",
  alternator: "ELECTRICAL", starter: "ELECTRICAL", battery: "ELECTRICAL", ecu: "ELECTRICAL", sensor: "ELECTRICAL", wiring: "ELECTRICAL",
  radiator: "COOLING", intercooler: "COOLING", ac: "COOLING", fan: "COOLING", thermostat: "COOLING", water_pump: "COOLING",
  shock: "SUSPENSION", spring: "SUSPENSION", control_arm: "SUSPENSION", hub: "SUSPENSION", steering: "SUSPENSION", track: "SUSPENSION",
  brake: "BRAKES", brake_disc: "BRAKES", brake_pad: "BRAKES", caliper: "BRAKES",
  tyre: "WHEELS", rim: "WHEELS",
  seat: "INTERIOR", dashboard: "INTERIOR", steering_wheel: "INTERIOR", airbag: "INTERIOR",
  filter: "SERVICE", oil: "SERVICE",
  plough: "ATTACHMENTS", harrow: "ATTACHMENTS", seeder: "ATTACHMENTS", sprayer: "ATTACHMENTS", header: "ATTACHMENTS",
  bucket: "ATTACHMENTS", tooth: "ATTACHMENTS", pto: "ATTACHMENTS", loader: "ATTACHMENTS",
  bumper: "BODY", bonnet: "BODY", door: "BODY", fender: "BODY", mirror: "BODY", windscreen: "BODY", glass: "BODY",
  grille: "BODY", cabin: "BODY", fuel_tank: "BODY",
};

// more specific concepts win over generic ones ("hydraulic pump" over "pump")
const PRIORITY = ["hydraulic_pump", "water_pump", "oil_pump", "injection_pump", "hydraulic_cylinder", "gearbox", "headlight", "taillight"];

export function guessCategory(text: string): PartCategory | undefined {
  const found = conceptsIn(keys(text));
  for (const p of PRIORITY) if (found.has(p)) return CONCEPT_CATEGORY[p];
  for (const c of found) if (CONCEPT_CATEGORY[c]) return CONCEPT_CATEGORY[c];
  return undefined;
}
