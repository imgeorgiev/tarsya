// Bilingual concept dictionary. Every phrase in a group maps to the same
// concept, so "фар", "headlight" and "headlamp" match each other.
// Phrases are normalised with keyOf(), so only one inflection is needed.

import { keyOf, tokenize } from "./normalize";

const GROUPS: Record<string, string[]> = {
  headlight: ["фар", "фарове", "headlight", "headlamp", "head light", "front light", "ксенон", "xenon"],
  taillight: ["стоп", "стопове", "заден стоп", "тейллайт", "taillight", "tail light", "rear light"],
  fog_light: ["халоген", "фар за мъгла", "fog light", "foglight"],
  bulb: ["крушка", "крушки", "bulb", "led крушка"],
  mirror: ["огледало", "огледала", "mirror", "wing mirror"],
  bumper: ["броня", "брони", "bumper"],
  bonnet: ["преден капак", "капак двигател", "bonnet", "hood"],
  door: ["врата", "врати", "door"],
  fender: ["калник", "калници", "fender", "wing"],
  windscreen: ["предно стъкло", "челно стъкло", "windscreen", "windshield"],
  glass: ["стъкло", "стъкла", "glass", "window"],
  grille: ["решетка", "grille", "grill"],
  engine: ["двигател", "мотор", "двигатели", "engine", "motor", "долен блок", "short block", "long block"],
  cylinder_head: ["глава", "цилиндрова глава", "head gasket", "cylinder head", "гарнитура на глава"],
  crankshaft: ["колянов вал", "коленвал", "колянов", "crankshaft", "crank"],
  camshaft: ["разпределителен вал", "ексцентриков вал", "гърбичен вал", "camshaft", "cam"],
  turbo: ["турбо", "турбина", "turbo", "turbocharger"],
  injector: ["дюза", "дюзи", "инжектор", "injector", "injectors", "nozzle"],
  injection_pump: ["горивна помпа", "помпа гориво", "гнп", "injection pump", "fuel pump", "дизелова помпа"],
  water_pump: ["водна помпа", "water pump"],
  oil_pump: ["маслена помпа", "oil pump"],
  pump: ["помпа", "помпи", "pump"],
  hydraulic: ["хидравлика", "хидравличен", "хидравлична", "хидравлично", "hydraulic", "hydraulics"],
  hydraulic_pump: ["хидравлична помпа", "hydraulic pump", "хидропомпа", "хидравлична помпа нш", "нш"],
  hydraulic_cylinder: ["хидравличен цилиндър", "хидроцилиндър", "hydraulic cylinder", "hydraulic ram", "ram"],
  hydraulic_hose: ["маркуч", "маркучи", "hose", "hydraulic hose"],
  distributor: ["разпределител", "хидроразпределител", "control valve", "distributor"],
  gearbox: ["скоростна кутия", "скоростни кутии", "кутия", "скорости", "gearbox", "transmission", "трансмисия", "автоматик", "automatic gearbox"],
  clutch: ["съединител", "амбреаж", "феродо", "clutch", "clutch kit", "диск съединител", "clutch disc"],
  flywheel: ["маховик", "двумасов маховик", "flywheel", "dual mass flywheel", "dmf"],
  differential: ["диференциал", "differential", "заден мост", "rear axle", "мост", "axle"],
  driveshaft: ["кардан", "полуоска", "полуоски", "driveshaft", "cv joint", "кардан вал", "propshaft"],
  pto: ["вом", "pto", "водещ вал", "power take off"],
  alternator: ["алтернатор", "генератор", "динамо", "alternator", "generator", "dynamo"],
  starter: ["стартер", "starter", "starter motor"],
  battery: ["акумулатор", "акумулатори", "battery"],
  ecu: ["компютър", "ecu", "компютър двигател", "control unit", "блок управление", "модул"],
  sensor: ["датчик", "сензор", "датчици", "sensor"],
  wiring: ["кабелна", "кабели", "инсталация", "wiring", "harness", "cable"],
  radiator: ["радиатор", "radiator", "воден радиатор"],
  intercooler: ["интеркулер", "intercooler"],
  ac: ["климатик", "климатична", "компресор климатик", "ac compressor", "air conditioning", "a/c"],
  compressor: ["компресор", "compressor"],
  fan: ["перка", "вентилатор", "fan", "cooling fan"],
  thermostat: ["термостат", "thermostat"],
  shock: ["амортисьор", "амортисьори", "shock absorber", "shock", "shocks", "damper", "struts"],
  spring: ["пружина", "пружини", "ресьор", "ресьори", "spring", "springs", "leaf spring"],
  control_arm: ["носач", "носачи", "control arm", "wishbone"],
  hub: ["главина", "лагер", "лагери", "wheel bearing", "hub", "bearing"],
  steering: ["кормилна", "кормилна рейка", "рейка", "steering", "steering rack", "кормилно", "хидравличен волан", "power steering"],
  brake: ["спирачка", "спирачки", "спирачен", "brake", "brakes"],
  brake_disc: ["диск", "дискове", "спирачни дискове", "brake disc", "rotor", "rotors"],
  brake_pad: ["накладки", "накладка", "brake pads", "pads"],
  caliper: ["апарат", "спирачен апарат", "caliper", "calliper"],
  tyre: ["гума", "гуми", "tyre", "tire", "tyres", "tires", "зимни гуми", "летни гуми"],
  rim: ["джанта", "джанти", "rim", "rims", "alloy wheels", "wheel", "wheels", "капла"],
  seat: ["седалка", "седалки", "seat", "seats"],
  dashboard: ["табло", "dashboard", "dash", "километраж", "cluster", "instrument cluster"],
  steering_wheel: ["волан", "steering wheel"],
  airbag: ["еърбег", "airbag", "въздушна възглавница"],
  filter: ["филтър", "филтри", "filter", "filters"],
  oil: ["масло", "oil"],
  belt: ["ремък", "ремъци", "ангренажен", "ангренаж", "timing belt", "belt", "верига", "timing chain"],
  exhaust: ["ауспух", "гърне", "exhaust", "muffler", "dpf", "катализатор", "catalytic converter", "egr"],
  piston: ["бутало", "бутала", "piston", "pistons", "сегменти", "piston rings", "гилзи", "liner"],
  gasket: ["гарнитура", "гарнитури", "gasket", "seal", "семеринг", "уплътнение"],
  winter: ["зимни", "зимна", "зимен", "winter", "snow"],
  summer: ["летни", "лятна", "летен", "summer"],
  all_season: ["всесезонни", "all season", "all-season"],
  plough: ["плуг", "плугове", "plough", "plow"],
  harrow: ["брана", "дискова брана", "harrow", "disc harrow", "култиватор", "cultivator"],
  seeder: ["сеялка", "сеялки", "seeder", "seed drill", "drill"],
  sprayer: ["пръскачка", "sprayer"],
  header: ["хедер", "жътварка", "header", "жатка"],
  bucket: ["кофа", "кофи", "bucket"],
  tooth: ["зъб", "зъби", "teeth", "tooth", "ножове", "blade", "knives"],
  track: ["верига", "вериги", "track", "tracks", "ролки", "rollers"],
  cabin: ["кабина", "cabin", "cab"],
  tractor: ["трактор", "трактори", "tractor", "tractors"],
  combine: ["комбайн", "комбайни", "combine", "harvester"],
  excavator: ["багер", "багери", "excavator", "digger", "backhoe"],
  loader: ["товарач", "челен товарач", "loader", "front loader", "телескопичен товарач", "telehandler"],
  truck: ["камион", "камиони", "тир", "влекач", "truck", "lorry"],
  van: ["бус", "бусове", "ван", "van"],
  motorcycle: ["мотор", "мотоциклет", "motorcycle", "motorbike"],
  car: ["кола", "коли", "автомобил", "car"],
  part: ["част", "части", "part", "parts", "резервни части", "spare parts"],
  used: ["употребяван", "употребявана", "втора употреба", "used", "second hand"],
  new: ["нов", "нова", "ново", "нови", "new", "brand new"],
  left: ["ляв", "лява", "ляво", "left", "lh", "driver side"],
  right: ["десен", "дясна", "дясно", "right", "rh", "passenger side"],
  front: ["преден", "предна", "предно", "предни", "front"],
  rear: ["заден", "задна", "задно", "задни", "rear", "back"],
  diesel: ["дизел", "дизелов", "diesel", "tdi", "cdi", "hdi", "crdi", "dci"],
  petrol: ["бензин", "бензинов", "petrol", "gasoline", "gas"],
  fuel_tank: ["резервоар", "fuel tank", "tank"],
};

export type Concept = { id: string; keys: string[] };

let compiled: Concept[] | null = null;

/** Synonym phrases compiled to key sequences, longest phrases first. */
export function concepts(): Concept[] {
  if (compiled) return compiled;
  const out: Concept[] = [];
  for (const [id, phrases] of Object.entries(GROUPS)) {
    for (const p of phrases) {
      const ks = tokenize(p).map(keyOf);
      if (ks.length) out.push({ id, keys: ks });
    }
  }
  out.sort((a, b) => b.keys.length - a.keys.length);
  compiled = out;
  return out;
}

/** Concepts mentioned in a sequence of keys (multi-word phrases take priority). */
export function conceptsIn(seq: string[]): Set<string> {
  const found = new Set<string>();
  const all = concepts();
  for (let i = 0; i < seq.length; i++) {
    for (const c of all) {
      if (c.keys.length > seq.length - i) continue;
      let ok = true;
      for (let j = 0; j < c.keys.length; j++) {
        if (seq[i + j] !== c.keys[j]) {
          ok = false;
          break;
        }
      }
      if (ok) found.add(c.id);
    }
  }
  return found;
}

/** Concept ids a single key belongs to (single-word phrases only). */
export function conceptsOfKey(key: string): string[] {
  const ids: string[] = [];
  for (const c of concepts()) if (c.keys.length === 1 && c.keys[0] === key) ids.push(c.id);
  return ids;
}
