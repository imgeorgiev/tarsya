// Demo data: a demo account plus a handful of sellers, ~45 listings for
// cars, vans, trucks, tractors, combines and construction machinery.
import type { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";

export const DEMO_EMAIL = "demo@tarsya.bg";
export const DEMO_PASSWORD = "demo1234";

type U = { key: string; email: string; name: string; phone: string; city: string; business?: string; daysAgo: number };

const USERS: U[] = [
  { key: "demo", email: DEMO_EMAIL, name: "Иван Демо", phone: "+359 888 123 456", city: "Пловдив", daysAgo: 400 },
  { key: "morga", email: "avtomorga@tarsya.bg", name: "Стефан Колев", phone: "+359 887 456 789", city: "Пловдив", business: "Автоморга Пловдив", daysAgo: 900 },
  { key: "agro", email: "agro@tarsya.bg", name: "Петър Димитров", phone: "+359 896 222 333", city: "Стара Загора", business: "Агро Части ЕООД", daysAgo: 700 },
  { key: "trucks", email: "trucks@tarsya.bg", name: "Николай Иванов", phone: "+359 878 111 222", city: "София", business: "Truck Parts Sofia", daysAgo: 500 },
  { key: "georgi", email: "georgi@tarsya.bg", name: "Георги Петров", phone: "+359 899 765 432", city: "Варна", daysAgo: 200 },
  { key: "maria", email: "maria@tarsya.bg", name: "Мария Иванова", phone: "+359 885 909 808", city: "Добрич", daysAgo: 150 },
  { key: "euro", email: "euro@tarsya.bg", name: "Daniel Kraus", phone: "+359 882 303 404", city: "Русе", business: "Euro Machinery Parts", daysAgo: 300 },
];

type L = {
  ref?: string;
  by: string;
  kind: "WANTED" | "FOR_SALE";
  title: string;
  desc: string;
  lang?: "bg" | "en";
  vt: string;
  make?: string;
  model?: string;
  yf?: number;
  yt?: number;
  engine?: string;
  fuel?: string;
  cat: string;
  oem?: string;
  cond: string;
  price?: number;
  budget?: number;
  neg?: boolean;
  city?: string;
  delivery?: string[];
  hours: number;
  views?: number;
};

const ALL_DELIVERY = ["ECONT", "SPEEDY", "PICKUP"];

const LISTINGS: L[] = [
  // ------------------------------------------------------------------ demo account
  {
    ref: "golfLight", by: "demo", kind: "WANTED", title: "Търся ляв фар за VW Golf 5",
    desc: "Търся ляв фар (халоген, не ксенон) за Голф 5 хечбек, 2006 г. Може и употребяван, но без счупени крепежи и без пукнатини по стъклото. Спешно – до края на седмицата. Доставка с Еконт до Пловдив.",
    vt: "CAR", make: "Volkswagen", model: "Golf", yf: 2003, yt: 2009, engine: "1.9 TDI", fuel: "DIESEL", cat: "LIGHTING", cond: "USED", budget: 80, delivery: ["ECONT", "SPEEDY"], hours: 20, views: 64,
  },
  {
    ref: "mtzPump", by: "demo", kind: "WANTED", title: "Хидравлична помпа за МТЗ 82",
    desc: "Търся хидравлична помпа НШ-32 за трактор МТЗ 82.1. Старата тече по вала. Нова или запазена употребявана. Може доставка с Еконт до с. Труд, обл. Пловдив.",
    vt: "TRACTOR", make: "Belarus (MTZ)", model: "82", cat: "HYDRAULICS", oem: "НШ-32", cond: "ANY", budget: 250, delivery: ["ECONT", "PICKUP"], hours: 50, views: 41,
  },
  {
    ref: "jdAlt", by: "demo", kind: "FOR_SALE", title: "Алтернатор за John Deere 6610",
    desc: "Рециклиран алтернатор 14V 120A, тестван на стенд, 6 месеца гаранция. Пасва на John Deere серия 6010–6910. Възможен преглед на място в Пловдив или изпращане с наложен платеж.",
    vt: "TRACTOR", make: "John Deere", model: "6610", yf: 2001, yt: 2006, fuel: "DIESEL", cat: "ELECTRICAL", oem: "RE69384", cond: "REFURB", price: 220, city: "Пловдив", delivery: ALL_DELIVERY, hours: 72, views: 88,
  },
  {
    by: "demo", kind: "FOR_SALE", title: "Джанти 16\" 5x112 за VW / Audi / Škoda",
    desc: "Оригинални алуминиеви джанти 16 цола, 5x112, ET45, централен отвор 57.1. Без изкривявания, леки драскотини по едната. Стават за Golf 5/6, Passat B6, Octavia II, Audi A3 8P.",
    vt: "CAR", make: "Volkswagen", yf: 2004, yt: 2015, cat: "WHEELS", cond: "USED", price: 260, neg: true, city: "Пловдив", delivery: ["SPEEDY", "PICKUP"], hours: 120, views: 102,
  },
  {
    ref: "corollaBumper", by: "demo", kind: "WANTED", title: "Предна броня за Toyota Corolla 2008",
    desc: "Търся предна броня за Тойота Корола седан, 2008 г., цвят сив металик (1G3). Може и небоядисана.",
    vt: "CAR", make: "Toyota", model: "Corolla", yf: 2007, yt: 2010, fuel: "PETROL", cat: "BODY", cond: "ANY", budget: 150, delivery: ["ECONT", "SPEEDY"], hours: 6, views: 12,
  },
  {
    ref: "harrowBlades", by: "demo", kind: "WANTED", title: "Ножове за дискова брана – 20 бр.",
    desc: "Търся комплект ножове (дискове) за дискова брана, диаметър 560 мм, назъбени. Нови.",
    vt: "TRACTOR", cat: "ATTACHMENTS", cond: "NEW", budget: 120, delivery: ["ECONT", "PICKUP"], hours: 200, views: 23,
  },

  // ------------------------------------------------------------------ Автоморга Пловдив
  {
    ref: "golfLightSale", by: "morga", kind: "FOR_SALE", title: "Ляв фар VW Golf 5, халоген, оригинален Hella",
    desc: "Оригинален ляв фар Hella за Голф 5 (2003–2008), халогенен. Запазен, без пукнатини, всички крепежи цели. Изпращаме в деня на поръчката. Гаранция 14 дни за монтаж.",
    vt: "CAR", make: "Volkswagen", model: "Golf", yf: 2003, yt: 2009, cat: "LIGHTING", oem: "1K6941005", cond: "USED", price: 65, city: "Пловдив", delivery: ALL_DELIVERY, hours: 30, views: 57,
  },
  {
    ref: "e46Box", by: "morga", kind: "FOR_SALE", title: "Скоростна кутия BMW E46 330d, 6-степенна",
    desc: "Ръчна 6-степенна скоростна кутия от BMW E46 330d (204 к.с.), 2004 г., 180 000 км. Работеща, без шумове, свалена от катастрофирал автомобил. Може да се види на място.",
    vt: "CAR", make: "BMW", model: "3 Series", yf: 1998, yt: 2006, engine: "330d", fuel: "DIESEL", cat: "TRANSMISSION", oem: "GS6-37DZ", cond: "USED", price: 550, neg: true, city: "Пловдив", delivery: ALL_DELIVERY, hours: 40, views: 130,
  },
  {
    by: "morga", kind: "FOR_SALE", title: "Двигател 1.9 TDI BXE за VW Golf 5 / Passat B6",
    desc: "Двигател 1.9 TDI, код BXE, 105 к.с., 210 000 км. Видим в работа преди демонтаж. Продава се без навесно оборудване.",
    vt: "CAR", make: "Volkswagen", model: "Golf", yf: 2003, yt: 2010, engine: "1.9 TDI BXE", fuel: "DIESEL", cat: "ENGINE", cond: "USED", price: 950, city: "Пловдив", delivery: ["SPEEDY", "PICKUP"], hours: 90, views: 75,
  },
  {
    by: "morga", kind: "FOR_SALE", title: "Огледало дясно Mercedes C-Class W203, ел. прибиране",
    desc: "Дясно огледало за Мерцедес C класа W203, с електрическо прибиране и подгряване, 7 пина. Цвят сребрист 744.",
    vt: "CAR", make: "Mercedes-Benz", model: "C-Class", yf: 2000, yt: 2007, cat: "BODY", cond: "USED", price: 45, city: "Пловдив", delivery: ALL_DELIVERY, hours: 15, views: 19,
  },
  {
    by: "morga", kind: "FOR_SALE", title: "Турбина за Opel Astra H 1.7 CDTI",
    desc: "Рециклирана турбина Garrett за Опел Астра H 1.7 CDTI (Z17DTH). Нов ротор и уплътнения, 12 месеца гаранция.",
    vt: "CAR", make: "Opel", model: "Astra", yf: 2004, yt: 2010, engine: "1.7 CDTI", fuel: "DIESEL", cat: "ENGINE", cond: "REFURB", price: 280, city: "Пловдив", delivery: ALL_DELIVERY, hours: 100, views: 48,
  },
  {
    by: "morga", kind: "FOR_SALE", title: "Предна броня Toyota Corolla E15, сива",
    desc: "Предна броня за Toyota Corolla E15 седан (2007–2013), сив металик. Две леки драскотини долу, всички щипки цели.",
    vt: "CAR", make: "Toyota", model: "Corolla", yf: 2007, yt: 2013, cat: "BODY", cond: "USED", price: 120, city: "Пловдив", delivery: ["SPEEDY", "PICKUP"], hours: 10, views: 14,
  },
  {
    by: "morga", kind: "FOR_SALE", title: "Стоп десен за Škoda Octavia II комби",
    desc: "Десен заден стоп за Шкода Октавия 2 комби, 2004–2008. Без пукнатини.",
    vt: "CAR", make: "Škoda", model: "Octavia", yf: 2004, yt: 2008, cat: "LIGHTING", cond: "USED", price: 35, city: "Пловдив", delivery: ALL_DELIVERY, hours: 160, views: 22,
  },
  {
    by: "morga", kind: "FOR_SALE", title: "Компютър двигател (ECU) Renault Megane 1.5 dCi",
    desc: "Компютър за двигател 1.5 dCi K9K, Renault Megane II. Може да се програмира за вашия автомобил срещу доплащане.",
    vt: "CAR", make: "Renault", model: "Megane", yf: 2002, yt: 2008, engine: "1.5 dCi", fuel: "DIESEL", cat: "ELECTRICAL", oem: "8200513163", cond: "USED", price: 90, city: "Пловдив", delivery: ALL_DELIVERY, hours: 230, views: 31,
  },
  {
    by: "morga", kind: "WANTED", title: "Изкупуваме автомобили за части – всички марки",
    desc: "Изкупуваме катастрофирали, неработещи и стари автомобили за части. Плащане веднага, собствен транспорт в цяла Южна България.",
    vt: "CAR", cat: "WHOLE", cond: "ANY", city: "Пловдив", delivery: ["PICKUP"], hours: 300, views: 210,
  },

  // ------------------------------------------------------------------ Агро Части
  {
    by: "agro", kind: "FOR_SALE", title: "Хидравлична помпа НШ-32 за МТЗ 80 / 82 – нова",
    desc: "Нова хидравлична помпа НШ-32М-3 за трактори МТЗ 80, 82, ЮМЗ 6. Лява ротация. Налична в склада в Стара Загора, изпращаме с наложен платеж и преглед.",
    vt: "TRACTOR", make: "Belarus (MTZ)", model: "82", cat: "HYDRAULICS", oem: "НШ-32М-3", cond: "NEW", price: 185, city: "Стара Загора", delivery: ALL_DELIVERY, hours: 60, views: 77,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Комплект филтри за New Holland TD5",
    desc: "Маслен, горивен, въздушен и хидравличен филтър за New Holland TD5.85 – TD5.115. Оригинални CNH.",
    vt: "TRACTOR", make: "New Holland", model: "TD5", yf: 2011, yt: 2024, cat: "SERVICE", cond: "NEW", price: 75, city: "Стара Загора", delivery: ALL_DELIVERY, hours: 25, views: 30,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Съединител (феродо + притискател) Massey Ferguson 135 / 165",
    desc: "Комплект съединител за Massey Ferguson 135, 165, 240. Двоен диск, 11 цола. Ново, производство Великобритания.",
    vt: "TRACTOR", make: "Massey Ferguson", model: "135", cat: "TRANSMISSION", cond: "NEW", price: 210, city: "Стара Загора", delivery: ALL_DELIVERY, hours: 80, views: 44,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Предна гума 11.2-24 за трактор",
    desc: "Нова тракторна гума 11.2-24, 8PR. Става за предна ос на МТЗ 82, Zetor, Same. Отстъпка при 2 бр.",
    vt: "TRACTOR", cat: "WHEELS", cond: "NEW", price: 240, city: "Стара Загора", delivery: ["SPEEDY", "PICKUP"], hours: 140, views: 26,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Дюзи за Zetor 7211 – 4 бр., рециклирани",
    desc: "Комплект 4 дюзи за Zetor 7211 / 7245, рециклирани и настроени на стенд. Гаранция 6 месеца.",
    vt: "TRACTOR", make: "Zetor", model: "7211", cat: "ENGINE", cond: "REFURB", price: 160, city: "Стара Загора", delivery: ALL_DELIVERY, hours: 190, views: 38,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Стартер 12V редукторен за ЮМЗ 6 / МТЗ",
    desc: "Нов редукторен стартер 12V, 2.7 kW. Пасва на ЮМЗ 6, МТЗ 80/82 с двигател Д-240. Значително по-лек от оригиналния.",
    vt: "TRACTOR", make: "YuMZ", model: "6", cat: "ELECTRICAL", cond: "NEW", price: 145, city: "Стара Загора", delivery: ALL_DELIVERY, hours: 260, views: 52,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Ножове за дискова брана 560 мм – комплект 20 бр.",
    desc: "Назъбени дискове за брана, Ø560 мм, дебелина 5 мм, борова стомана. Цената е за комплект от 20 броя.",
    vt: "TRACTOR", cat: "ATTACHMENTS", cond: "NEW", price: 110, city: "Стара Загора", delivery: ["SPEEDY", "PICKUP"], hours: 35, views: 40,
  },
  {
    by: "agro", kind: "FOR_SALE", title: "Хедер за Claas Dominator – 4.5 м",
    desc: "Житен хедер 4.5 м за Claas Dominator 86 / 96 / 108. Работил миналия сезон, ножовете са сменени. Без транспортна количка.",
    vt: "COMBINE", make: "Claas", model: "Dominator", cat: "ATTACHMENTS", cond: "USED", price: 2800, neg: true, city: "Стара Загора", delivery: ["PICKUP"], hours: 330, views: 95,
  },

  // ------------------------------------------------------------------ Truck Parts Sofia
  {
    by: "trucks", kind: "FOR_SALE", title: "Задни ресьори за MAN TGA",
    desc: "Комплект задни ресьори за MAN TGA 18.xxx, 3 листа. Свалени от камион с 400 000 км, без пукнатини.",
    vt: "TRUCK", make: "MAN", model: "TGA", yf: 2000, yt: 2008, cat: "SUSPENSION", cond: "USED", price: 380, city: "София", delivery: ["PICKUP", "SPEEDY"], hours: 55, views: 33,
  },
  {
    by: "trucks", kind: "FOR_SALE", lang: "en", title: "Remanufactured turbo for Scania R420",
    desc: "Remanufactured Holset turbocharger for Scania R420 / R480 (DT12). Exchange unit, 12-month warranty. Old core accepted for €150 off.",
    vt: "TRUCK", make: "Scania", model: "R-series", yf: 2004, yt: 2013, engine: "DT12", fuel: "DIESEL", cat: "ENGINE", cond: "REFURB", price: 690, city: "София", delivery: ALL_DELIVERY, hours: 110, views: 61,
  },
  {
    by: "trucks", kind: "FOR_SALE", title: "Десен фар за DAF XF105",
    desc: "Десен фар за DAF XF105, оригинален, с електрическа регулировка. Леко матирано стъкло, полира се.",
    vt: "TRUCK", make: "DAF", model: "XF", yf: 2005, yt: 2013, cat: "LIGHTING", cond: "USED", price: 140, city: "София", delivery: ALL_DELIVERY, hours: 18, views: 20,
  },
  {
    by: "trucks", kind: "FOR_SALE", title: "Спирачни дискове и накладки Mercedes Sprinter 906",
    desc: "Предни спирачни дискове (300 мм) и накладки Brembo за Mercedes Sprinter 906 / VW Crafter. Нови, в кутия.",
    vt: "VAN", make: "Mercedes-Benz", model: "Sprinter", yf: 2006, yt: 2018, cat: "BRAKES", cond: "NEW", price: 130, city: "София", delivery: ALL_DELIVERY, hours: 70, views: 27,
  },
  {
    by: "trucks", kind: "FOR_SALE", title: "Скоростна кутия за Iveco Daily 2.3 HPI",
    desc: "6-степенна скоростна кутия за Iveco Daily 2.3 HPI, 2007–2011. Работеща, гаранция за монтаж.",
    vt: "VAN", make: "Iveco", model: "Daily", yf: 2007, yt: 2011, engine: "2.3 HPI", fuel: "DIESEL", cat: "TRANSMISSION", cond: "USED", price: 750, city: "София", delivery: ["SPEEDY", "PICKUP"], hours: 210, views: 58,
  },
  {
    by: "trucks", kind: "WANTED", title: "Търсим двигател D2676 за MAN TGX",
    desc: "Търсим работещ двигател MAN D2676 LF за TGX 18.440, Euro 5. Може и за основен ремонт, ако цената е добра.",
    vt: "TRUCK", make: "MAN", model: "TGX", yf: 2007, yt: 2016, engine: "D2676", fuel: "DIESEL", cat: "ENGINE", cond: "ANY", budget: 5000, city: "София", delivery: ["PICKUP"], hours: 95, views: 47,
  },

  // ------------------------------------------------------------------ Георги (private, Варна)
  {
    by: "georgi", kind: "WANTED", title: "Търся скоростна кутия за BMW E46 330d",
    desc: "Търся 6-степенна ръчна скоростна кутия за BMW E46 330d. Моята вие на 5-та предавка. Предпочитам с гаранция за монтаж.",
    vt: "CAR", make: "BMW", model: "3 Series", yf: 1998, yt: 2006, engine: "330d", fuel: "DIESEL", cat: "TRANSMISSION", cond: "USED", budget: 600, city: "Варна", delivery: ["ECONT", "SPEEDY"], hours: 12, views: 36,
  },
  {
    ref: "focusMirror", by: "georgi", kind: "WANTED", lang: "en", title: "Need left mirror for Ford Focus Mk2",
    desc: "Looking for a left (driver side) electric wing mirror for a 2008 Ford Focus Mk2 hatchback. Colour doesn't matter, I'll paint it.",
    vt: "CAR", make: "Ford", model: "Focus", yf: 2004, yt: 2011, cat: "BODY", cond: "USED", budget: 50, city: "Варна", delivery: ["ECONT", "SPEEDY"], hours: 33, views: 18,
  },
  {
    by: "georgi", kind: "FOR_SALE", title: "Зимни гуми 205/55 R16 Michelin – 4 бр.",
    desc: "Michelin Alpin 6, 205/55 R16, грайфер 6 мм, DOT 2022. Карани два сезона. Без джанти.",
    vt: "CAR", cat: "WHEELS", cond: "USED", price: 180, city: "Варна", delivery: ["ECONT", "PICKUP"], hours: 45, views: 67,
  },
  {
    by: "georgi", kind: "WANTED", title: "Търся дюзи за Passat B5 1.9 TDI",
    desc: "Търся 4 дюзи за VW Passat B5.5 1.9 TDI 130 к.с. (AVF). Рециклирани с гаранция или запазени оригинални.",
    vt: "CAR", make: "Volkswagen", model: "Passat", yf: 2000, yt: 2005, engine: "1.9 TDI AVF", fuel: "DIESEL", cat: "ENGINE", cond: "ANY", budget: 300, city: "Варна", delivery: ["ECONT", "SPEEDY"], hours: 130, views: 29,
  },
  {
    by: "georgi", kind: "FOR_SALE", title: "Резервоар за Simson S51",
    desc: "Оригинален резервоар за Симсон S51, без ръжда отвътре. Боядисан преди 2 години, червен.",
    vt: "MOTORCYCLE", make: "Simson", model: "S51", cat: "BODY", cond: "USED", price: 60, city: "Варна", delivery: ["ECONT", "SPEEDY"], hours: 280, views: 15,
  },

  // ------------------------------------------------------------------ Мария (farmer, Добрич)
  {
    by: "maria", kind: "WANTED", title: "Търся кабина за трактор Зетор 7211",
    desc: "Търся кабина за Зетор 7211 / 7245 в добро състояние, със стъкла. Транспорт до Добрич – мога да организирам.",
    vt: "TRACTOR", make: "Zetor", model: "7211", cat: "BODY", cond: "USED", budget: 900, city: "Добрич", delivery: ["PICKUP"], hours: 70, views: 25,
  },
  {
    by: "maria", kind: "WANTED", title: "Търся хедер за слънчоглед за Claas Lexion",
    desc: "Търся хедер за слънчоглед, 8 реда / 6 м, съвместим с Claas Lexion 450–480. Може и друга марка с адаптер.",
    vt: "COMBINE", make: "Claas", model: "Lexion", cat: "ATTACHMENTS", cond: "USED", budget: 8000, neg: true, city: "Добрич", delivery: ["PICKUP"], hours: 150, views: 42,
  },
  {
    by: "maria", kind: "WANTED", title: "Търся дюзи за Джон Дийр 6610",
    desc: "Трябват ми 4 дюзи за John Deere 6610 (двигател 6068). Предпочитам нови или рециклирани с гаранция.",
    vt: "TRACTOR", make: "John Deere", model: "6610", yf: 2001, yt: 2006, cat: "ENGINE", cond: "ANY", budget: 400, city: "Добрич", delivery: ["ECONT", "SPEEDY"], hours: 22, views: 21,
  },
  {
    by: "maria", kind: "FOR_SALE", title: "Сеялка пневматична 8-редова – отлично състояние",
    desc: "Пневматична сеялка за окопни култури, 8 реда, Gaspardo. Сяла е на 300 дка миналата година. Пълна документация.",
    vt: "TRACTOR", cat: "ATTACHMENTS", cond: "USED", price: 4500, neg: true, city: "Добрич", delivery: ["PICKUP"], hours: 240, views: 89,
  },

  // ------------------------------------------------------------------ Euro Machinery Parts (English)
  {
    by: "euro", kind: "FOR_SALE", lang: "en", title: "Bucket teeth for JCB 3CX – set of 5",
    desc: "Heavy-duty bucket teeth with pins for JCB 3CX / 4CX backhoe loader buckets. Aftermarket, hardened steel. Price is for a set of 5.",
    vt: "CONSTRUCTION", make: "JCB", model: "3CX", cat: "ATTACHMENTS", oem: "531/03205", cond: "NEW", price: 95, city: "Русе", delivery: ALL_DELIVERY, hours: 28, views: 34,
  },
  {
    by: "euro", kind: "FOR_SALE", lang: "en", title: "Hydraulic pump for JCB 3CX / 4CX",
    desc: "Remanufactured main hydraulic gear pump for JCB 3CX and 4CX (2000–2010). Tested on a bench, 6-month warranty. Delivered on a pallet.",
    vt: "CONSTRUCTION", make: "JCB", model: "3CX", yf: 2000, yt: 2010, cat: "HYDRAULICS", oem: "20/925590", cond: "REFURB", price: 1450, city: "Русе", delivery: ["SPEEDY", "PICKUP"], hours: 85, views: 49,
  },
  {
    by: "euro", kind: "FOR_SALE", lang: "en", title: "Track rollers for Komatsu PC210",
    desc: "Bottom track rollers for Komatsu PC200 / PC210 excavators. New, aftermarket, sealed bearings. Price per roller.",
    vt: "CONSTRUCTION", make: "Komatsu", model: "PC210", cat: "SUSPENSION", cond: "NEW", price: 120, city: "Русе", delivery: ALL_DELIVERY, hours: 175, views: 18,
  },
  {
    by: "euro", kind: "WANTED", lang: "en", title: "Looking for a front loader for Fendt 312",
    desc: "Looking for a front loader with brackets for a Fendt 312 Vario (2010+). Quicke or Stoll preferred, with joystick control.",
    vt: "TRACTOR", make: "Fendt", model: "312 Vario", yf: 2010, yt: 2024, cat: "ATTACHMENTS", cond: "USED", budget: 3500, city: "Русе", delivery: ["PICKUP"], hours: 48, views: 37,
  },
  {
    by: "euro", kind: "FOR_SALE", lang: "en", title: "Radiator for Bobcat S175 skid steer",
    desc: "Used radiator and oil cooler combo for Bobcat S175 / S185. Pressure tested, no leaks.",
    vt: "CONSTRUCTION", make: "Bobcat", model: "S175", cat: "COOLING", cond: "USED", price: 320, city: "Русе", delivery: ["SPEEDY", "PICKUP"], hours: 220, views: 16,
  },
  {
    by: "euro", kind: "FOR_SALE", lang: "en", title: "Hydraulic cylinder for New Holland TD5 front loader",
    desc: "Lift cylinder for a New Holland TD5 front loader, new, 70 mm bore. Fits loaders with standard Euro mounts.",
    vt: "TRACTOR", make: "New Holland", model: "TD5", cat: "HYDRAULICS", cond: "NEW", price: 260, city: "Русе", delivery: ALL_DELIVERY, hours: 64, views: 22,
  },
];

const OFFERS: { on: string; by: string; price: number; cond: string; msg: string; status?: string; hours: number }[] = [
  { on: "golfLight", by: "morga", price: 65, cond: "USED", msg: "Здравейте! Имаме оригинален ляв фар Hella, халоген, без драскотини. Изпращаме още днес с Еконт, гаранция за монтаж.", hours: 18 },
  { on: "golfLight", by: "georgi", price: 55, cond: "USED", msg: "Имам един от разбита кола, работи, но стъклото е леко пожълтяло. Мога да пратя снимки.", hours: 9 },
  { on: "mtzPump", by: "agro", price: 185, cond: "NEW", msg: "Нова помпа НШ-32М-3, налична в склада в Стара Загора. Изпращаме с наложен платеж и преглед.", hours: 40 },
  { on: "corollaBumper", by: "morga", price: 120, cond: "USED", msg: "Имаме броня за E15 в сиво, две малки драскотини долу. Мога да пратя снимки във Viber.", hours: 3 },
  { on: "harrowBlades", by: "agro", price: 110, cond: "NEW", msg: "Комплект 20 бр. назъбени дискове 560 мм, бор. стомана. Изпращаме веднага.", status: "ACCEPTED", hours: 150 },
  { on: "focusMirror", by: "demo", price: 40, cond: "USED", msg: "I have one from my old Focus, electric, silver. Can send it with Econt tomorrow.", status: "ACCEPTED", hours: 26 },
];

const CONVERSATIONS: { on: string; other: string; msgs: { from: "owner" | "other"; body: string; hours: number }[]; unread?: boolean }[] = [
  {
    on: "jdAlt",
    other: "maria",
    unread: true,
    msgs: [
      { from: "other", body: "Здравейте, алтернаторът става ли за 6610 с климатик?", hours: 30 },
      { from: "owner", body: "Здравейте! Да, става – 120A е, точно за версията с климатик.", hours: 29 },
      { from: "other", body: "Чудесно. Може ли да го пратите с Еконт до Добрич с наложен платеж?", hours: 2 },
    ],
  },
  {
    on: "golfLight",
    other: "morga",
    unread: true,
    msgs: [{ from: "other", body: "Здравейте, изпратих ви оферта за фара. Ако искате, мога да пратя още снимки на крепежите.", hours: 17 }],
  },
];

const iso = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString();

export function seed(conn: DatabaseSync) {
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  const userIds: Record<string, number> = {};
  const listingIds: Record<string, number> = {};
  const owners: Record<number, number> = {};

  conn.exec("BEGIN");
  try {
    const insUser = conn.prepare(
      "INSERT INTO users (email, password_hash, name, phone, city, is_business, company_name, created_at) VALUES (?,?,?,?,?,?,?,?)",
    );
    for (const u of USERS) {
      const r = insUser.run(u.email, hash, u.name, u.phone, u.city, u.business ? 1 : 0, u.business ?? null, iso(u.daysAgo * 24));
      userIds[u.key] = Number(r.lastInsertRowid);
    }

    const insListing = conn.prepare(`INSERT INTO listings
      (user_id, kind, title, description, lang, vehicle_type, make, model, year_from, year_to, engine, fuel,
       part_category, oem_number, condition, price, budget_max, negotiable, city, delivery, images, status, views, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'[]','ACTIVE',?,?,?)`);
    // insert oldest first so ids roughly follow time
    for (const l of [...LISTINGS].sort((a, b) => b.hours - a.hours)) {
      const uid = userIds[l.by];
      const user = USERS.find((u) => u.key === l.by)!;
      const r = insListing.run(
        uid, l.kind, l.title, l.desc, l.lang ?? "bg", l.vt, l.make ?? null, l.model ?? null, l.yf ?? null, l.yt ?? null,
        l.engine ?? null, l.fuel ?? null, l.cat, l.oem ?? null, l.cond, l.price ?? null, l.budget ?? null, l.neg ? 1 : 0,
        l.city ?? user.city, JSON.stringify(l.delivery ?? ALL_DELIVERY), l.views ?? 0, iso(l.hours), iso(l.hours),
      );
      const id = Number(r.lastInsertRowid);
      if (l.ref) listingIds[l.ref] = id;
      owners[id] = uid;
    }

    const insOffer = conn.prepare("INSERT INTO offers (listing_id, seller_id, price, condition, message, status, created_at) VALUES (?,?,?,?,?,?,?)");
    for (const o of OFFERS) insOffer.run(listingIds[o.on], userIds[o.by], o.price, o.cond, o.msg, o.status ?? "PENDING", iso(o.hours));

    const insConv = conn.prepare("INSERT INTO conversations (listing_id, owner_id, other_id, updated_at) VALUES (?,?,?,?)");
    const insMsg = conn.prepare("INSERT INTO messages (conversation_id, sender_id, body, read_at, created_at) VALUES (?,?,?,?,?)");
    for (const c of CONVERSATIONS) {
      const lid = listingIds[c.on];
      const owner = owners[lid];
      const other = userIds[c.other];
      const last = c.msgs[c.msgs.length - 1];
      const conv = Number(insConv.run(lid, owner, other, iso(last.hours)).lastInsertRowid);
      c.msgs.forEach((m, i) => {
        const isLast = i === c.msgs.length - 1;
        insMsg.run(conv, m.from === "owner" ? owner : other, m.body, isLast && c.unread ? null : iso(m.hours), iso(m.hours));
      });
    }
    conn.exec("COMMIT");
  } catch (e) {
    conn.exec("ROLLBACK");
    throw e;
  }
}
