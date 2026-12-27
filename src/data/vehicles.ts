// Vehicle taxonomy used by filters, the posting form and the query parser.
// Aliases are matched after normalisation (see lib/search/normalize.ts), so
// Cyrillic, Latin and "shlyokavitsa" spellings can all be listed here.

export const VEHICLE_TYPES = [
  "CAR",
  "VAN",
  "TRUCK",
  "MOTORCYCLE",
  "TRACTOR",
  "COMBINE",
  "CONSTRUCTION",
  "OTHER",
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export type Generation = {
  name: string; // shown to users, e.g. "V" or "E46"
  aliases: string[]; // tokens that follow (or replace) the model name
  from: number;
  to: number;
  standalone?: boolean; // alias alone is enough to identify make+model (e.g. "e46")
};

export type Model = {
  name: string;
  aliases?: string[];
  gens?: Generation[];
  distinctive?: boolean; // model alias alone identifies the make (e.g. "golf")
};

export type Make = {
  name: string;
  aliases: string[];
  types: VehicleType[];
  models: Model[];
};

const g = (name: string, from: number, to: number, aliases: string[] = [], standalone = false): Generation => ({
  name,
  from,
  to,
  aliases: [name.toLowerCase(), ...aliases],
  standalone,
});

export const MAKES: Make[] = [
  // ---------------------------------------------------------------- cars
  {
    name: "Volkswagen",
    aliases: ["vw", "volkswagen", "фолксваген", "фолцваген", "фолксфаген", "folksvagen", "фв"],
    types: ["CAR", "VAN"],
    models: [
      {
        name: "Golf",
        aliases: ["голф", "golf"],
        distinctive: true,
        gens: [
          g("III", 1991, 1998, ["3", "mk3"]),
          g("IV", 1997, 2006, ["4", "mk4"]),
          g("V", 2003, 2009, ["5", "mk5"]),
          g("VI", 2008, 2013, ["6", "mk6"]),
          g("VII", 2012, 2020, ["7", "mk7"]),
          g("VIII", 2019, 2026, ["8", "mk8"]),
        ],
      },
      {
        name: "Passat",
        aliases: ["пасат", "passat", "pasat"],
        distinctive: true,
        gens: [g("B5", 1996, 2005, ["б5"]), g("B6", 2005, 2010, ["б6"]), g("B7", 2010, 2015, ["б7"]), g("B8", 2014, 2023, ["б8"])],
      },
      { name: "Polo", aliases: ["поло", "polo"], distinctive: true },
      { name: "Touran", aliases: ["туран", "touran"], distinctive: true },
      { name: "Tiguan", aliases: ["тигуан", "tiguan"], distinctive: true },
      { name: "Touareg", aliases: ["туарег", "touareg"], distinctive: true },
      { name: "Caddy", aliases: ["кади", "caddy"], distinctive: true },
      { name: "Transporter", aliases: ["транспортер", "transporter", "t4", "t5", "t6"], distinctive: true },
      { name: "Crafter", aliases: ["крафтер", "crafter"], distinctive: true },
    ],
  },
  {
    name: "BMW",
    aliases: ["bmw", "бмв", "бемве", "beemer"],
    types: ["CAR", "MOTORCYCLE"],
    models: [
      {
        name: "3 Series",
        aliases: ["3 серия", "3 series", "серия 3", "320", "320d", "330", "330d", "318"],
        gens: [
          g("E36", 1990, 2000, ["е36"], true),
          g("E46", 1998, 2006, ["е46"], true),
          g("E90", 2005, 2012, ["е90", "e91", "е91"], true),
          g("F30", 2011, 2019, ["ф30", "f31"], true),
        ],
      },
      {
        name: "5 Series",
        aliases: ["5 серия", "5 series", "серия 5", "520", "520d", "525", "530", "530d"],
        gens: [g("E39", 1995, 2004, ["е39"], true), g("E60", 2003, 2010, ["е60", "e61", "е61"], true), g("F10", 2010, 2017, ["ф10"], true)],
      },
      { name: "X3", aliases: ["х3", "x3"], gens: [g("E83", 2003, 2010, ["е83"], true), g("F25", 2010, 2017, [], true)] },
      { name: "X5", aliases: ["х5", "x5"], gens: [g("E53", 1999, 2006, ["е53"], true), g("E70", 2006, 2013, ["е70"], true)] },
      { name: "1 Series", aliases: ["1 серия", "1 series", "118", "120d"], gens: [g("E87", 2004, 2011, ["е87"], true)] },
      { name: "R 1200 GS", aliases: ["r1200gs", "1200gs", "gs"], distinctive: false },
    ],
  },
  {
    name: "Mercedes-Benz",
    aliases: ["mercedes", "мерцедес", "мерцедез", "mercedes-benz", "mercedes benz", "мерц", "merc", "mb", "мб"],
    types: ["CAR", "VAN", "TRUCK"],
    models: [
      {
        name: "C-Class",
        aliases: ["c класа", "ц класа", "c-class", "c class", "c220", "c200"],
        gens: [g("W202", 1993, 2001, ["в202"], true), g("W203", 2000, 2007, ["в203"], true), g("W204", 2007, 2014, ["в204"], true)],
      },
      {
        name: "E-Class",
        aliases: ["e класа", "е класа", "e-class", "e class", "e220", "e270", "e320"],
        gens: [g("W124", 1984, 1997, ["в124"], true), g("W210", 1995, 2003, ["в210"], true), g("W211", 2002, 2009, ["в211"], true), g("W212", 2009, 2016, ["в212"], true)],
      },
      { name: "ML", aliases: ["ml", "мл", "ml270", "ml320"], gens: [g("W163", 1997, 2005, ["в163"], true), g("W164", 2005, 2011, ["в164"], true)] },
      { name: "Sprinter", aliases: ["спринтер", "sprinter"], distinctive: true },
      { name: "Vito", aliases: ["вито", "vito"], distinctive: true },
      { name: "Actros", aliases: ["актрос", "actros"], distinctive: true },
      { name: "Atego", aliases: ["атего", "atego"], distinctive: true },
    ],
  },
  {
    name: "Audi",
    aliases: ["audi", "ауди"],
    types: ["CAR"],
    models: [
      { name: "A3", aliases: ["а3", "a3"], gens: [g("8L", 1996, 2003), g("8P", 2003, 2012)] },
      { name: "A4", aliases: ["а4", "a4"], gens: [g("B5", 1994, 2001, ["б5"]), g("B6", 2000, 2004, ["б6"]), g("B7", 2004, 2008, ["б7"]), g("B8", 2007, 2015, ["б8"])] },
      { name: "A6", aliases: ["а6", "a6"], gens: [g("C5", 1997, 2004, ["ц5", "с5"]), g("C6", 2004, 2011, ["ц6", "с6"])] },
      { name: "Q7", aliases: ["q7", "ку7"] },
    ],
  },
  {
    name: "Opel",
    aliases: ["opel", "опел"],
    types: ["CAR", "VAN"],
    models: [
      { name: "Astra", aliases: ["астра", "astra"], distinctive: true, gens: [g("G", 1998, 2004, ["г"]), g("H", 2004, 2010, ["х"]), g("J", 2009, 2015, ["й", "ж"])] },
      { name: "Corsa", aliases: ["корса", "corsa"], distinctive: true },
      { name: "Vectra", aliases: ["вектра", "vectra"], distinctive: true },
      { name: "Insignia", aliases: ["инсигния", "insignia"], distinctive: true },
      { name: "Zafira", aliases: ["зафира", "zafira"], distinctive: true },
    ],
  },
  {
    name: "Toyota",
    aliases: ["toyota", "тойота"],
    types: ["CAR"],
    models: [
      { name: "Corolla", aliases: ["корола", "corolla", "korola"], distinctive: true },
      { name: "Avensis", aliases: ["авенсис", "avensis"], distinctive: true },
      { name: "RAV4", aliases: ["рав4", "rav4", "rav 4", "рав 4"], distinctive: true },
      { name: "Yaris", aliases: ["ярис", "yaris"], distinctive: true },
      { name: "Hilux", aliases: ["хайлукс", "hilux"], distinctive: true },
    ],
  },
  {
    name: "Renault",
    aliases: ["renault", "рено", "reno"],
    types: ["CAR", "VAN", "TRUCK"],
    models: [
      { name: "Clio", aliases: ["клио", "clio"], distinctive: true },
      { name: "Megane", aliases: ["меган", "megane", "megan"], distinctive: true },
      { name: "Laguna", aliases: ["лагуна", "laguna"], distinctive: true },
      { name: "Scenic", aliases: ["сценик", "scenic"], distinctive: true },
      { name: "Master", aliases: ["мастер", "master"] },
      { name: "Magnum", aliases: ["магнум", "magnum"] },
    ],
  },
  {
    name: "Peugeot",
    aliases: ["peugeot", "пежо", "pejo", "pezho"],
    types: ["CAR", "VAN"],
    models: [
      { name: "206", aliases: ["206"] },
      { name: "307", aliases: ["307"] },
      { name: "308", aliases: ["308"] },
      { name: "407", aliases: ["407"] },
      { name: "Partner", aliases: ["партнер", "partner"] },
    ],
  },
  {
    name: "Ford",
    aliases: ["ford", "форд"],
    types: ["CAR", "VAN"],
    models: [
      { name: "Focus", aliases: ["фокус", "focus"], distinctive: true, gens: [g("Mk1", 1998, 2004, ["1"]), g("Mk2", 2004, 2011, ["2"]), g("Mk3", 2010, 2018, ["3"])] },
      { name: "Mondeo", aliases: ["мондео", "mondeo"], distinctive: true },
      { name: "Fiesta", aliases: ["фиеста", "fiesta"], distinctive: true },
      { name: "Transit", aliases: ["транзит", "transit"], distinctive: true },
    ],
  },
  {
    name: "Škoda",
    aliases: ["skoda", "шкода", "škoda"],
    types: ["CAR"],
    models: [
      { name: "Octavia", aliases: ["октавия", "octavia", "oktavia"], distinctive: true, gens: [g("I", 1996, 2010, ["1"]), g("II", 2004, 2013, ["2"]), g("III", 2012, 2020, ["3"])] },
      { name: "Fabia", aliases: ["фабия", "fabia"], distinctive: true },
      { name: "Superb", aliases: ["суперб", "superb"], distinctive: true },
    ],
  },
  {
    name: "Dacia",
    aliases: ["dacia", "дачия", "dachia"],
    types: ["CAR"],
    models: [
      { name: "Logan", aliases: ["логан", "logan"], distinctive: true },
      { name: "Duster", aliases: ["дъстър", "duster", "дастер"], distinctive: true },
      { name: "Sandero", aliases: ["сандеро", "sandero"], distinctive: true },
    ],
  },
  {
    name: "Honda",
    aliases: ["honda", "хонда"],
    types: ["CAR", "MOTORCYCLE"],
    models: [
      { name: "Civic", aliases: ["сивик", "civic"], distinctive: true },
      { name: "Accord", aliases: ["акорд", "accord"], distinctive: true },
      { name: "CBR 600", aliases: ["cbr", "cbr600"], distinctive: true },
    ],
  },
  // ---------------------------------------------------------------- trucks
  {
    name: "MAN",
    aliases: ["man", "ман"],
    types: ["TRUCK"],
    models: [
      { name: "TGA", aliases: ["tga"], distinctive: true },
      { name: "TGX", aliases: ["tgx"], distinctive: true },
      { name: "TGS", aliases: ["tgs"], distinctive: true },
      { name: "TGL", aliases: ["tgl"], distinctive: true },
    ],
  },
  {
    name: "Scania",
    aliases: ["scania", "скания"],
    types: ["TRUCK"],
    models: [
      { name: "R-series", aliases: ["r420", "r450", "r480", "r500", "r серия"] },
      { name: "S-series", aliases: ["s500", "s450", "s серия"] },
      { name: "G-series", aliases: ["g410", "g серия"] },
    ],
  },
  {
    name: "Volvo",
    aliases: ["volvo", "волво"],
    types: ["CAR", "TRUCK", "CONSTRUCTION"],
    models: [
      { name: "FH", aliases: ["fh", "fh12", "fh13", "fh16"], distinctive: true },
      { name: "FM", aliases: ["fm"] },
      { name: "XC90", aliases: ["xc90"], distinctive: true },
      { name: "V70", aliases: ["v70"], distinctive: true },
      { name: "EC210", aliases: ["ec210"], distinctive: true },
    ],
  },
  {
    name: "DAF",
    aliases: ["daf", "даф"],
    types: ["TRUCK"],
    models: [
      { name: "XF", aliases: ["xf", "xf105", "xf95"], distinctive: true },
      { name: "CF", aliases: ["cf", "cf85"] },
      { name: "LF", aliases: ["lf"] },
    ],
  },
  {
    name: "Iveco",
    aliases: ["iveco", "ивеко"],
    types: ["TRUCK", "VAN"],
    models: [
      { name: "Daily", aliases: ["дейли", "daily"], distinctive: true },
      { name: "Stralis", aliases: ["стралис", "stralis"], distinctive: true },
      { name: "Eurocargo", aliases: ["еврокарго", "eurocargo"], distinctive: true },
    ],
  },
  {
    name: "Fiat",
    aliases: ["fiat", "фиат"],
    types: ["CAR", "VAN"],
    models: [
      { name: "Ducato", aliases: ["дукато", "ducato"], distinctive: true },
      { name: "Punto", aliases: ["пунто", "punto"], distinctive: true },
      { name: "Doblo", aliases: ["добло", "doblo"], distinctive: true },
    ],
  },
  // ---------------------------------------------------------------- tractors & combines
  {
    name: "John Deere",
    aliases: ["john deere", "джон дийр", "джондиър", "джон диър", "jd", "дж дийр", "deere", "дийр"],
    types: ["TRACTOR", "COMBINE"],
    models: [
      { name: "6110", aliases: ["6110"] },
      { name: "6610", aliases: ["6610"] },
      { name: "6930", aliases: ["6930"] },
      { name: "6R", aliases: ["6r", "6155r", "6195r"] },
      { name: "8R", aliases: ["8r", "8370r"] },
      { name: "3050", aliases: ["3050"] },
      { name: "1065", aliases: ["1065"] },
      { name: "W540", aliases: ["w540"], distinctive: true },
    ],
  },
  {
    name: "New Holland",
    aliases: ["new holland", "ню холанд", "нюхоланд", "nh", "ню холънд", "ню-холанд"],
    types: ["TRACTOR", "COMBINE"],
    models: [
      { name: "TD5", aliases: ["td5", "тд5", "td5.110", "td 5"], distinctive: true },
      { name: "T6", aliases: ["t6", "т6", "t6070", "t6.155"] },
      { name: "TD80", aliases: ["td80", "тд80"], distinctive: true },
      { name: "TM", aliases: ["tm", "tm140", "tm155"] },
      { name: "CX", aliases: ["cx", "cx8080", "cx5080"] },
      { name: "TC", aliases: ["tc", "tc5080", "tc56"] },
    ],
  },
  {
    name: "Massey Ferguson",
    aliases: ["massey ferguson", "масей фъргюсън", "масей фергюсон", "мф", "mf", "massey", "масей", "ферги", "fergie"],
    types: ["TRACTOR", "COMBINE"],
    models: [
      { name: "135", aliases: ["135"] },
      { name: "165", aliases: ["165"] },
      { name: "240", aliases: ["240"] },
      { name: "6290", aliases: ["6290"] },
      { name: "5455", aliases: ["5455"] },
      { name: "7480", aliases: ["7480"] },
    ],
  },
  {
    name: "Case IH",
    aliases: ["case", "case ih", "кейс"],
    types: ["TRACTOR", "COMBINE", "CONSTRUCTION"],
    models: [
      { name: "Puma", aliases: ["пума", "puma"] },
      { name: "JX", aliases: ["jx", "jx90"] },
      { name: "Maxxum", aliases: ["maxxum", "максъм"] },
      { name: "580", aliases: ["580", "580sk"] },
    ],
  },
  {
    name: "Claas",
    aliases: ["claas", "клаас", "клас"],
    types: ["TRACTOR", "COMBINE"],
    models: [
      { name: "Lexion", aliases: ["лексион", "lexion"], distinctive: true },
      { name: "Dominator", aliases: ["доминатор", "dominator"], distinctive: true },
      { name: "Mega", aliases: ["мега", "mega"] },
      { name: "Arion", aliases: ["арион", "arion"], distinctive: true },
      { name: "Axion", aliases: ["аксион", "axion"], distinctive: true },
    ],
  },
  {
    name: "Fendt",
    aliases: ["fendt", "фендт", "фент"],
    types: ["TRACTOR"],
    models: [
      { name: "312 Vario", aliases: ["312"] },
      { name: "716 Vario", aliases: ["716"] },
      { name: "939 Vario", aliases: ["939"] },
      { name: "Farmer", aliases: ["farmer", "фармер"] },
    ],
  },
  {
    name: "Deutz-Fahr",
    aliases: ["deutz", "дойц", "deutz-fahr", "deutz fahr", "дойц фар"],
    types: ["TRACTOR", "COMBINE"],
    models: [
      { name: "Agrotron", aliases: ["агротрон", "agrotron"], distinctive: true },
      { name: "Agroplus", aliases: ["агроплюс", "agroplus"], distinctive: true },
      { name: "DX", aliases: ["dx", "dx 6.30"] },
    ],
  },
  {
    name: "Zetor",
    aliases: ["zetor", "зетор"],
    types: ["TRACTOR"],
    models: [
      { name: "5245", aliases: ["5245"] },
      { name: "7211", aliases: ["7211"] },
      { name: "7745", aliases: ["7745"] },
      { name: "Forterra", aliases: ["forterra", "фортера"], distinctive: true },
      { name: "Proxima", aliases: ["proxima", "проксима"], distinctive: true },
    ],
  },
  {
    name: "Belarus (MTZ)",
    aliases: ["мтз", "mtz", "беларус", "belarus", "беларус мтз"],
    types: ["TRACTOR"],
    models: [
      { name: "80", aliases: ["80", "80.1"] },
      { name: "82", aliases: ["82", "82.1"] },
      { name: "892", aliases: ["892"] },
      { name: "1221", aliases: ["1221"] },
    ],
  },
  {
    name: "YuMZ",
    aliases: ["юмз", "yumz", "iumz", "umz", "юмз 6"],
    types: ["TRACTOR"],
    models: [{ name: "6", aliases: ["6", "6л", "6кл"] }],
  },
  {
    name: "Kubota",
    aliases: ["kubota", "кубота"],
    types: ["TRACTOR", "CONSTRUCTION"],
    models: [
      { name: "M-series", aliases: ["m7060", "m5091", "m серия"] },
      { name: "B-series", aliases: ["b2420", "b серия"] },
      { name: "KX", aliases: ["kx", "kx057"] },
    ],
  },
  {
    name: "Niva (SK-5)",
    aliases: ["нива", "niva", "ск-5", "ск5", "sk5"],
    types: ["COMBINE"],
    models: [{ name: "SK-5", aliases: ["ск-5", "ск5", "sk-5"] }],
  },
  // ---------------------------------------------------------------- construction
  {
    name: "JCB",
    aliases: ["jcb", "джей си би", "жсб", "джсб"],
    types: ["CONSTRUCTION"],
    models: [
      { name: "3CX", aliases: ["3cx", "3цх"], distinctive: true },
      { name: "4CX", aliases: ["4cx", "4цх"], distinctive: true },
      { name: "JS200", aliases: ["js200", "js"] },
      { name: "531-70", aliases: ["531", "531-70", "телескопичен"] },
    ],
  },
  {
    name: "Caterpillar",
    aliases: ["caterpillar", "cat", "катерпилар", "кат"],
    types: ["CONSTRUCTION"],
    models: [
      { name: "428", aliases: ["428", "428e", "428f"] },
      { name: "320", aliases: ["320", "320d"] },
      { name: "D6", aliases: ["d6"] },
    ],
  },
  {
    name: "Komatsu",
    aliases: ["komatsu", "комацу"],
    types: ["CONSTRUCTION"],
    models: [
      { name: "PC210", aliases: ["pc210"], distinctive: true },
      { name: "WB93", aliases: ["wb93"], distinctive: true },
    ],
  },
  {
    name: "Bobcat",
    aliases: ["bobcat", "бобкат", "бобкет"],
    types: ["CONSTRUCTION"],
    models: [
      { name: "S175", aliases: ["s175"], distinctive: true },
      { name: "S530", aliases: ["s530"], distinctive: true },
      { name: "E35", aliases: ["e35"] },
    ],
  },
  // ---------------------------------------------------------------- motorcycles
  {
    name: "Yamaha",
    aliases: ["yamaha", "ямаха"],
    types: ["MOTORCYCLE"],
    models: [
      { name: "R6", aliases: ["r6"] },
      { name: "MT-07", aliases: ["mt07", "mt-07"], distinctive: true },
      { name: "XT 600", aliases: ["xt600"], distinctive: true },
    ],
  },
  {
    name: "Simson",
    aliases: ["simson", "симсон"],
    types: ["MOTORCYCLE"],
    models: [{ name: "S51", aliases: ["s51", "с51"], distinctive: true }],
  },
];

export function makesForType(type?: string | null): Make[] {
  if (!type) return MAKES;
  return MAKES.filter((m) => m.types.includes(type as VehicleType));
}

export function findMake(name?: string | null): Make | undefined {
  if (!name) return undefined;
  return MAKES.find((m) => m.name === name);
}

export function findModel(makeName?: string | null, modelName?: string | null): Model | undefined {
  return findMake(makeName)?.models.find((m) => m.name === modelName);
}

export const PART_CATEGORIES = [
  "ENGINE",
  "TRANSMISSION",
  "BODY",
  "LIGHTING",
  "SUSPENSION",
  "BRAKES",
  "ELECTRICAL",
  "COOLING",
  "INTERIOR",
  "WHEELS",
  "HYDRAULICS",
  "ATTACHMENTS",
  "SERVICE",
  "WHOLE",
] as const;
export type PartCategory = (typeof PART_CATEGORIES)[number];

export const CONDITIONS = ["NEW", "USED", "REFURB", "ANY"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const FUELS = ["DIESEL", "PETROL", "LPG", "HYBRID", "ELECTRIC"] as const;

export const DELIVERY = ["ECONT", "SPEEDY", "PICKUP"] as const;

export type City = { bg: string; en: string; aliases: string[] };

export const CITIES: City[] = [
  { bg: "София", en: "Sofia", aliases: ["софия", "sofia", "sofiq", "sofiya"] },
  { bg: "Пловдив", en: "Plovdiv", aliases: ["пловдив", "plovdiv"] },
  { bg: "Варна", en: "Varna", aliases: ["варна", "varna"] },
  { bg: "Бургас", en: "Burgas", aliases: ["бургас", "burgas"] },
  { bg: "Русе", en: "Ruse", aliases: ["русе", "ruse", "rousse"] },
  { bg: "Стара Загора", en: "Stara Zagora", aliases: ["стара загора", "stara zagora", "ст загора"] },
  { bg: "Плевен", en: "Pleven", aliases: ["плевен", "pleven"] },
  { bg: "Сливен", en: "Sliven", aliases: ["сливен", "sliven"] },
  { bg: "Добрич", en: "Dobrich", aliases: ["добрич", "dobrich"] },
  { bg: "Шумен", en: "Shumen", aliases: ["шумен", "shumen"] },
  { bg: "Перник", en: "Pernik", aliases: ["перник", "pernik"] },
  { bg: "Хасково", en: "Haskovo", aliases: ["хасково", "haskovo"] },
  { bg: "Ямбол", en: "Yambol", aliases: ["ямбол", "yambol"] },
  { bg: "Пазарджик", en: "Pazardzhik", aliases: ["пазарджик", "pazardzhik", "pazardjik"] },
  { bg: "Благоевград", en: "Blagoevgrad", aliases: ["благоевград", "blagoevgrad"] },
  { bg: "Велико Търново", en: "Veliko Tarnovo", aliases: ["велико търново", "veliko tarnovo", "търново", "tarnovo", "в търново"] },
  { bg: "Враца", en: "Vratsa", aliases: ["враца", "vratsa", "vraca"] },
  { bg: "Габрово", en: "Gabrovo", aliases: ["габрово", "gabrovo"] },
  { bg: "Видин", en: "Vidin", aliases: ["видин", "vidin"] },
  { bg: "Монтана", en: "Montana", aliases: ["монтана", "montana"] },
  { bg: "Кърджали", en: "Kardzhali", aliases: ["кърджали", "kardzhali", "kardjali"] },
  { bg: "Ловеч", en: "Lovech", aliases: ["ловеч", "lovech"] },
  { bg: "Силистра", en: "Silistra", aliases: ["силистра", "silistra"] },
  { bg: "Търговище", en: "Targovishte", aliases: ["търговище", "targovishte"] },
  { bg: "Разград", en: "Razgrad", aliases: ["разград", "razgrad"] },
  { bg: "Смолян", en: "Smolyan", aliases: ["смолян", "smolyan"] },
  { bg: "Кюстендил", en: "Kyustendil", aliases: ["кюстендил", "kyustendil"] },
  { bg: "Асеновград", en: "Asenovgrad", aliases: ["асеновград", "asenovgrad"] },
  { bg: "Казанлък", en: "Kazanlak", aliases: ["казанлък", "kazanlak"] },
  { bg: "Димитровград", en: "Dimitrovgrad", aliases: ["димитровград", "dimitrovgrad"] },
  { bg: "Дупница", en: "Dupnitsa", aliases: ["дупница", "dupnitsa"] },
  { bg: "Карлово", en: "Karlovo", aliases: ["карлово", "karlovo"] },
];

export function cityLabel(bgName: string | null | undefined, locale: string): string {
  if (!bgName) return "";
  const c = CITIES.find((x) => x.bg === bgName);
  return c ? (locale === "en" ? c.en : c.bg) : bgName;
}
