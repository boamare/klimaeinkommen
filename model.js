/* Klimaeinkommen Schweiz — Annahmen und Emissionsfaktoren.
   Alle Werte an einem Ort, damit sie nachvollziehbar und änderbar bleiben.
   Quellen stehen bei jedem Block. */

/* ============================================================
   Auszahlung
   ============================================================ */

const MODEL = {
  avgT:      10.2,       // t CO2e pro Person und Jahr, Schweizer Verbrauch (Landis 2025)
  residents: 9000000,
  units:     8460000,    // Erwachsene 1,0 · Kinder 0,5 · Alleinlebende 1,5 (Cleantech21)
  deduction: 0.02,       // Verwaltung, Forschung, Härtefallfonds
  startYear: 2028,
  endYear:   2050,
  minPrice:  100,
  maxPrice:  400,

  /* Auffüll-Logik: Erhoben wird nur die Differenz zwischen dem einheitlichen
     Preis und dem, was eine Quelle heute schon an echten Klimaabgaben trägt.

     Entscheidend ist, was als Klimaabgabe zählt. Die Mineralölsteuer ist
     KEINE: Sie ist eine Strassenverkehrsabgabe, zweckgebunden für Strassen-
     bau und -unterhalt, erhoben auf dem Liter und nicht auf der Tonne CO2.
     Sie darf deshalb nicht als bezahlter CO2-Preis angerechnet werden.
     Benzin und Diesel tragen heute also nichts an Klimaabgaben und zahlen
     den vollen Preis. Die Mineralölsteuer bleibt davon unberührt, wo sie ist.

     Angerechnet wird nur die CO2-Abgabe auf Brennstoffen, die tatsächlich
     eine Klimaabgabe ist und bereits pro Kopf rückverteilt wird.

     Aufteilung der 10,2 t pro Person und Jahr: */
  sources: [
    { t: 1.2, paid: 0   },   // Auto, Benzin und Diesel — keine Klimaabgabe heute
    { t: 1.5, paid: 120 },   // fossile Heizung — CO2-Abgabe
    { t: 7.5, paid: 0   }    // Fliegen, Ernährung, Güter, Strom, Bau
  ]
};

/* Was eine Quelle heute schon an echten Klimaabgaben trägt, in Franken je Tonne.
   Treibstoffe: nichts. Die Mineralölsteuer (Benzin 76,82 Rp./l, Diesel
   79,57 Rp./l) ist eine zweckgebundene Strassenverkehrsabgabe und kein
   CO2-Preis — sie fliesst in den Strassenfonds, nicht an die Bevölkerung.
   Heizöl und Gas: CO2-Abgabe, seit 2022                               → 120
   Quelle: BAFU CO2-Abgabe                                                     */
const PAID = { fuel: 0, heat: 120, none: 0 };

/* ============================================================
   Emissionsfaktoren für den Rechner

   Ernährung   kg CO2e pro kg: Rind 13,6 · Schwein 4,6 · Poulet 4,0 ·
               Fisch 5,0 · Crevetten 12,5 · Käse 7 · Gemüse 0,2
               Eine Portion = 150 g. Quellen: Umweltbundesamt/IFEU,
               oekotest, SRF, WWF Schweiz.
   Fliegen     t CO2e pro Person und Retourflug, mit Kondensstreifen-
               wirkung. Zürich–London 0,6 · Kanaren 1,2 ·
               Zürich–New York 2,3 · Bangkok 4,3. Quelle: myclimate, ESU.
   Heizen      kWh pro m² und Jahr nach Gebäudezustand, mal kg CO2 je kWh
               nach Energieträger. Quellen: Beobachter, BFE, BAFU.
   Auto        kg CO2e pro km inkl. Herstellung, Schweizer Strommix
               111 g/kWh. Quellen: BFE, PSI.
   Konsum      t pro Person und Jahr. Secondhand halbiert die Emissionen
               gegenüber neu. Quellen: PostFinance CO2-Rechner, Blick/Greenpeace.
   ============================================================ */

const DETAIL = {
  food: {
    per: "eq", paid: PAID.none,
    base: 1.3,                       // Brot, Gemüse, Getränke, Auswärtsessen, Abfall
    fields: [
      { k:"beef",   kind:"n", unit:"wk", opts:[0,1,2,3,4,5,7],    f:0.106  },
      { k:"pork",   kind:"n", unit:"wk", opts:[0,1,2,3,4,5,7,10], f:0.0335 },
      { k:"fish",   kind:"n", unit:"wk", opts:[0,1,2,3,4],        f:0.039  },
      { k:"shrimp", kind:"n", unit:"mo", opts:[0,1,2,4,8],        f:0.0225 },
      { k:"dairy",  kind:"o", opts:["none","low","mid","high"], v:[0,0.15,0.35,0.60] }
    ]
  },

  fly: {
    per: "house", paid: PAID.none,
    fields: [
      { k:"short", kind:"n", unit:"yr", opts:[0,1,2,3,4,6,8], f:0.6 },
      { k:"med",   kind:"n", unit:"yr", opts:[0,1,2,3,4],     f:1.2 },
      { k:"long",  kind:"n", unit:"yr", opts:[0,1,2,3,4],     f:2.3 },
      { k:"far",   kind:"n", unit:"yr", opts:[0,1,2,3],       f:4.3 }
    ]
  },

  heat: {
    per: "house",
    /* sectorPaid: Der Aufschlag wird auf dem Preisniveau erhoben, das der
       Bereich heute schon trägt. Sonst würde die saubere Wahl bestraft —
       eine Wärmepumpe zahlte den vollen Preis, eine Ölheizung dank der
       CO2-Abgabe nur die Differenz. paidBy bleibt der ehrliche Wert dafür,
       was eine Option heute tatsächlich an Abgaben kostet. */
    sectorPaid: PAID.heat,
    paidBy: { pump:PAID.none, wood:PAID.none, dist:PAID.none,
              gas:PAID.heat,  oil:PAID.heat,  elec:PAID.none },
    fields: [
      { k:"carrier", kind:"o", opts:["pump","wood","dist","gas","oil","elec"],
        v:[0.032, 0.030, 0.100, 0.230, 0.300, 0.111] },      // kg CO2 je kWh
      { k:"area",    kind:"n", unit:"m2", opts:[40,60,80,100,120,150,200,250] },
      { k:"cond",    kind:"o", opts:["old","part","ren","new"], v:[200,130,70,40] }
    ]
  },

  car: {
    per: "house",
    /* Treibstoffe tragen heute keine Klimaabgabe (siehe PAID oben), darum
       ist hier nichts anzurechnen: jede Antriebsart zahlt den vollen Preis
       auf ihre eigenen Emissionen. Die saubere Wahl bleibt damit von selbst
       die günstigere — ein Elektroauto verursacht ein Viertel der Emissionen
       eines Benziners und zahlt entsprechend ein Viertel. */
    sectorPaid: PAID.fuel,
    paidBy: { none:PAID.none, ev:PAID.none, hybrid:PAID.fuel,
              petrol:PAID.fuel, diesel:PAID.fuel },
    fields: [
      { k:"drive", kind:"o", opts:["none","ev","hybrid","petrol","diesel"],
        v:[0, 0.05, 0.14, 0.20, 0.19] },                      // kg CO2e je km
      { k:"km",    kind:"n", unit:"km", opts:[0,3000,5000,8000,12000,15000,20000,30000,40000] }
    ]
  },

  stuff: {
    per: "eq", paid: PAID.none, scale: "size",
    fields: [
      { k:"clothes", kind:"o", opts:["second","few","mid","many"], v:[0.10,0.25,0.45,0.90] },
      { k:"tech",    kind:"o", opts:["long","mid","new"],          v:[0.10,0.25,0.50] },
      { k:"rest",    kind:"o", opts:["low","mid","high"],          v:[2.9,3.9,5.3] }
    ]
  }
};

/* Grobe Stufen: jede Reglerstellung ist eine fertige Detaileinstellung.
   So rechnen beide Eingabearten mit demselben Modell. */
const PRESETS = {
  food: [
    { beef:0, pork:0, fish:0, shrimp:0, dairy:"none" },
    { beef:0, pork:1, fish:1, shrimp:0, dairy:"low"  },
    { beef:2, pork:4, fish:1, shrimp:1, dairy:"mid"  },
    { beef:3, pork:5, fish:1, shrimp:2, dairy:"high" },
    { beef:7, pork:3, fish:1, shrimp:4, dairy:"high" }
  ],
  fly: [
    { short:0, med:0, long:0, far:0 },
    { short:1, med:0, long:0, far:0 },
    { short:3, med:0, long:0, far:0 },
    { short:2, med:0, long:1, far:0 },
    { short:2, med:1, long:2, far:0 },
    { short:4, med:0, long:2, far:2 }
  ],
  heat: [
    { carrier:"pump", cond:"ren"  },
    { carrier:"wood", cond:"part" },
    { carrier:"gas",  cond:"part" },
    { carrier:"oil",  cond:"part" }
  ],
  car: [
    { drive:"none",   km:0 },
    { drive:"ev",     km:12000 },
    { drive:"petrol", km:12000 },
    { drive:"petrol", km:18000 },
    { drive:"petrol", km:30000 }
  ],
  stuff: [
    { clothes:"second", tech:"long", rest:"low"  },
    { clothes:"few",    tech:"long", rest:"low"  },
    { clothes:"mid",    tech:"mid",  rest:"mid"  },
    { clothes:"many",   tech:"mid",  rest:"high" },
    { clothes:"many",   tech:"new",  rest:"high" }
  ]
};

/* Was einzelne Dinge verursachen, für die Liste «was wird teurer» */
const ITEMS = [
  { key:"flug",    kg:2300,  paid:PAID.none },
  { key:"rind",    kg:13.6,  paid:PAID.none },
  { key:"crev",    kg:12.5,  paid:PAID.none },
  { key:"kaese",   kg:7.0,   paid:PAID.none },
  { key:"poulet",  kg:4.0,   paid:PAID.none },
  { key:"gemuese", kg:0.2,   paid:PAID.none },
  { key:"tshirt",  kg:11,    paid:PAID.none },
  { key:"oel",     kg:2.65,  paid:PAID.heat },
  { key:"benzin",  kg:2.33,  paid:PAID.fuel }
];

/* Emissionen entlang des gesetzlichen Absenkpfads (1990 = 100, heute rund 73) */
const PATH_INDEX = { 2028:61, 2030:50, 2035:37.5, 2040:25, 2045:12.5, 2050:1 };
const INDEX_TODAY = 73;

/* Haushaltsgrösse: geteilte Wohnung, geteilte Geräte */
const KID_SHARE = 0.5;
const SIZE_EFF  = { 1:1.25, 2:1.0, 3:0.93, 4:0.88, 5:0.85 };

