export const COUNTRY_NAMES =
  "AF Afghanistan|AL Albania|DZ Algeria|AD Andorra|AO Angola|AG Antigua and Barbuda|AR Argentina|AM Armenia|AU Australia|AT Austria|AZ Azerbaijan|BS Bahamas|BH Bahrain|BD Bangladesh|BB Barbados|BY Belarus|BE Belgium|BZ Belize|BJ Benin|BT Bhutan|BO Bolivia|BA Bosnia and Herzegovina|BW Botswana|BR Brazil|BN Brunei|BG Bulgaria|BF Burkina Faso|BI Burundi|CV Cabo Verde|KH Cambodia|CM Cameroon|CA Canada|CF Central African Republic|TD Chad|CL Chile|CN China|CO Colombia|KM Comoros|CG Congo|CR Costa Rica|CI Côte d'Ivoire|HR Croatia|CU Cuba|CY Cyprus|CZ Czechia|CD DR Congo|DK Denmark|DJ Djibouti|DM Dominica|DO Dominican Republic|EC Ecuador|EG Egypt|SV El Salvador|GQ Equatorial Guinea|ER Eritrea|EE Estonia|SZ Eswatini|ET Ethiopia|FJ Fiji|FI Finland|FR France|GA Gabon|GM Gambia|GE Georgia|DE Germany|GH Ghana|GR Greece|GD Grenada|GT Guatemala|GN Guinea|GW Guinea-Bissau|GY Guyana|HT Haiti|VA Holy See|HN Honduras|HU Hungary|IS Iceland|IN India|ID Indonesia|IR Iran|IQ Iraq|IE Ireland|IL Israel|IT Italy|JM Jamaica|JP Japan|JO Jordan|KZ Kazakhstan|KE Kenya|KI Kiribati|KW Kuwait|KG Kyrgyzstan|LA Laos|LV Latvia|LB Lebanon|LS Lesotho|LR Liberia|LY Libya|LI Liechtenstein|LT Lithuania|LU Luxembourg|MG Madagascar|MW Malawi|MY Malaysia|MV Maldives|ML Mali|MT Malta|MH Marshall Islands|MR Mauritania|MU Mauritius|MX Mexico|FM Micronesia|MD Moldova|MC Monaco|MN Mongolia|ME Montenegro|MA Morocco|MZ Mozambique|MM Myanmar|NA Namibia|NR Nauru|NP Nepal|NL Netherlands|NZ New Zealand|NI Nicaragua|NE Niger|NG Nigeria|KP North Korea|MK North Macedonia|NO Norway|OM Oman|PK Pakistan|PW Palau|PS Palestine|PA Panama|PG Papua New Guinea|PY Paraguay|PE Peru|PH Philippines|PL Poland|PT Portugal|QA Qatar|RO Romania|RU Russia|RW Rwanda|KN Saint Kitts and Nevis|LC Saint Lucia|VC Saint Vincent and the Grenadines|WS Samoa|SM San Marino|ST Sao Tome and Principe|SA Saudi Arabia|SN Senegal|RS Serbia|SC Seychelles|SL Sierra Leone|SG Singapore|SK Slovakia|SI Slovenia|SB Solomon Islands|SO Somalia|ZA South Africa|KR South Korea|SS South Sudan|ES Spain|LK Sri Lanka|SD Sudan|SR Suriname|SE Sweden|CH Switzerland|SY Syria|TJ Tajikistan|TZ Tanzania|TH Thailand|TL Timor-Leste|TG Togo|TO Tonga|TT Trinidad and Tobago|TN Tunisia|TR Turkey|TM Turkmenistan|TV Tuvalu|UG Uganda|UA Ukraine|AE United Arab Emirates|GB United Kingdom|US United States|UY Uruguay|UZ Uzbekistan|VU Vanuatu|VE Venezuela|VN Vietnam|YE Yemen|ZM Zambia|ZW Zimbabwe";

export const COUNTRIES = COUNTRY_NAMES.split("|")
  .map((s) => ({ code: s.slice(0, 2), name: s.slice(3) }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const CMAP = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

export const POPULAR = [
  "US", "GB", "AE", "SG", "AU", "CA", "DE", "PT", "JP", "IN", "NZ", "IE",
];

export const CUR = Object.fromEntries(
  "AFAFN ALALL DZDZD ADEUR AOAOA AGXCD ARARS AMAMD AUAUD ATEUR AZAZN BSBSD BHBHD BDBDT BBBBD BYBYN BEEUR BZBZD BJXOF BTBTN BOBOB BABAM BWBWP BRBRL BNBND BGEUR BFXOF BIBIF CVCVE KHKHR CMXAF CACAD CFXAF TDXAF CLCLP CNCNY COCOP KMKMF CGXAF CRCRC CIXOF HREUR CUCUP CYEUR CZCZK CDCDF DKDKK DJDJF DMXCD DODOP ECUSD EGEGP SVUSD GQXAF ERERN EEEUR SZSZL ETETB FJFJD FIEUR FREUR GAXAF GMGMD GEGEL DEEUR GHGHS GREUR GDXCD GTGTQ GNGNF GWXOF GYGYD HTHTG VAEUR HNHNL HUHUF ISISK ININR IDIDR IRIRR IQIQD IEEUR ILILS ITEUR JMJMD JPJPY JOJOD KZKZT KEKES KIAUD KWKWD KGKGS LALAK LVEUR LBLBP LSLSL LRLRD LYLYD LICHF LTEUR LUEUR MGMGA MWMWK MYMYR MVMVR MLXOF MTEUR MHUSD MRMRU MUMUR MXMXN FMUSD MDMDL MCEUR MNMNT MEEUR MAMAD MZMZN MMMMK NANAD NRAUD NPNPR NLEUR NZNZD NINIO NEXOF NGNGN KPKPW MKMKD NONOK OMOMR PKPKR PWUSD PSILS PAPAB PGPGK PYPYG PEPEN PHPHP PLPLN PTEUR QAQAR RORON RURUB RWRWF KNXCD LCXCD VCXCD WSWST SMEUR STSTN SASAR SNXOF RSRSD SCSCR SLSLE SGSGD SKEUR SIEUR SBSBD SOSOS ZAZAR KRKRW SSSSP ESEUR LKLKR SDSDG SRSRD SESEK CHCHF SYSYP TJTJS TZTZS THTHB TLUSD TGXOF TOTOP TTTTD TNTND TRTRY TMTMT TVAUD UGUGX UAUAH AEAED GBGBP USUSD UYUYU UZUZS VUVUV VEVES VNVND YEYER ZMZMW ZWZWG"
    .split(" ")
    .map((t) => [t.slice(0, 2), t.slice(2)])
);

export const EXTRA_NAMES = { TW: "Taiwan", HK: "Hong Kong", MO: "Macao" };

export const DIAL = {
  AD: 376, AE: 971, AF: 93, AG: 1, AL: 355, AM: 374, AO: 244, AR: 54, AT: 43, AU: 61, AZ: 994,
  BA: 387, BB: 1, BD: 880, BE: 32, BF: 226, BG: 359, BH: 973, BI: 257, BJ: 229, BN: 673, BO: 591,
  BR: 55, BS: 1, BT: 975, BW: 267, BY: 375, BZ: 501, CA: 1, CD: 243, CF: 236, CG: 242, CH: 41,
  CI: 225, CL: 56, CM: 237, CN: 86, CO: 57, CR: 506, CU: 53, CV: 238, CY: 357, CZ: 420, DE: 49,
  DJ: 253, DK: 45, DM: 1, DO: 1, DZ: 213, EC: 593, EE: 372, EG: 20, ER: 291, ES: 34, ET: 251,
  FI: 358, FJ: 679, FM: 691, FR: 33, GA: 241, GB: 44, GD: 1, GE: 995, GH: 233, GM: 220, GN: 224,
  GQ: 240, GR: 30, GT: 502, GW: 245, GY: 592, HN: 504, HR: 385, HT: 509, HU: 36, ID: 62, IE: 353,
  IL: 972, IN: 91, IQ: 964, IR: 98, IS: 354, IT: 39, JM: 1, JO: 962, JP: 81, KE: 254, KG: 996,
  KH: 855, KI: 686, KM: 269, KN: 1, KP: 850, KR: 82, KW: 965, KZ: 7, LA: 856, LB: 961, LC: 1,
  LI: 423, LK: 94, LR: 231, LS: 266, LT: 370, LU: 352, LV: 371, LY: 218, MA: 212, MC: 377, MD: 373,
  ME: 382, MG: 261, MH: 692, MK: 389, ML: 223, MM: 95, MN: 976, MR: 222, MT: 356, MU: 230, MV: 960,
  MW: 265, MX: 52, MY: 60, MZ: 258, NA: 264, NE: 227, NG: 234, NI: 505, NL: 31, NO: 47, NP: 977,
  NR: 674, NZ: 64, OM: 968, PA: 507, PE: 51, PG: 675, PH: 63, PK: 92, PL: 48, PS: 970, PT: 351,
  PW: 680, PY: 595, QA: 974, RO: 40, RS: 381, RU: 7, RW: 250, SA: 966, SB: 677, SC: 248, SD: 249,
  SE: 46, SG: 65, SI: 386, SK: 421, SL: 232, SM: 378, SN: 221, SO: 252, SR: 597, SS: 211, ST: 239,
  SV: 503, SY: 963, SZ: 268, TD: 235, TG: 228, TH: 66, TJ: 992, TL: 670, TM: 993, TN: 216, TO: 676,
  TR: 90, TT: 1, TV: 688, TZ: 255, UA: 380, UG: 256, US: 1, UY: 598, UZ: 998, VA: 39, VC: 1,
  VE: 58, VN: 84, VU: 678, WS: 685, YE: 967, ZA: 27, ZM: 260, ZW: 263,
};

/* Damodaran (NYU Stern), country equity risk premiums, January 5, 2026 update */
export const ERP = {
  AL: 8.89, DZ: 10.06, AD: 6.3, AO: 12.64, AR: 13.94, AM: 8.89, AU: 4.23, AT: 4.59, AZ: 7.08,
  BS: 10.06, BH: 11.35, BD: 11.35, BB: 11.35, BY: 30.89, BE: 5.01, BZ: 13.94, BJ: 10.06, BO: 19.77,
  BA: 12.64, BW: 6.3, BR: 7.47, BN: 5.01, BG: 6.3, BF: 13.94, KH: 11.35, CM: 13.94, CA: 4.23,
  CV: 11.35, CL: 5.33, CN: 5.14, CO: 7.08, CD: 12.64, CG: 15.89, CR: 8.13, CI: 8.13, HR: 5.78,
  CU: 19.77, CY: 5.78, CZ: 5.01, DK: 4.23, DO: 8.13, EC: 17.18, EG: 13.94, SV: 12.64, EE: 5.14,
  ET: 15.89, FJ: 10.06, FI: 4.59, FR: 5.01, GA: 15.89, GM: 11.35, GE: 8.13, DE: 4.23, GH: 13.94,
  GR: 7.08, GT: 7.47, GN: 15.89, GW: 13.94, GY: 6.3, HT: 17.18, HN: 10.06, HU: 6.69, IS: 5.14,
  IN: 7.08, ID: 6.69, IR: 13.94, IQ: 13.94, IE: 5.01, IL: 6.3, IT: 6.69, JM: 8.89, JP: 5.14,
  JO: 8.89, KZ: 6.3, KE: 13.94, KR: 4.87, KP: 19.77, KW: 5.14, KG: 12.64, LA: 15.89, LV: 5.78,
  LB: 30.89, LR: 15.89, LY: 8.13, LI: 4.23, LT: 5.33, LU: 4.23, MK: 8.89, MG: 12.64, MW: 17.18,
  MY: 5.78, MV: 15.89, ML: 15.89, MT: 5.33, MU: 7.08, MX: 6.69, MD: 12.64, MN: 10.06, ME: 10.06,
  MA: 7.47, MZ: 17.18, MM: 19.77, NA: 10.06, NP: 8.89, NL: 4.23, NZ: 4.23, NI: 11.35, NE: 17.18,
  NG: 12.64, NO: 4.23, OM: 7.08, PK: 13.94, PA: 7.08, PG: 11.35, PY: 7.08, PE: 6.3, PH: 6.69,
  PL: 5.33, PT: 5.78, QA: 4.87, RO: 7.08, RU: 8.13, RW: 11.35, SA: 5.01, SN: 13.94, RS: 8.13,
  SL: 12.64, SG: 4.23, SK: 5.78, SI: 5.78, SB: 13.94, SO: 17.18, ZA: 8.13, ES: 5.78, LK: 19.77,
  VC: 12.64, SD: 30.89, SR: 13.94, SZ: 11.35, SE: 4.23, CH: 4.23, SY: 19.77, TJ: 12.64, TZ: 10.06,
  TH: 6.3, TG: 12.64, TT: 8.13, TN: 13.94, TR: 8.89, UG: 12.64, UA: 19.77, AE: 4.87, GB: 5.01,
  US: 4.46, UY: 6.3, UZ: 8.89, VE: 30.89, VN: 8.13, YE: 19.77, ZM: 15.89, ZW: 15.89,
};

export const ERP_SRC = {
  label: "Damodaran (NYU Stern), country equity risk premiums, January 5, 2026",
  url: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/ctryprem.html",
};

export const EXAMPLES = [
  {
    name: "Indian living in India",
    desc: "Citizen, pays tax in India",
    p: { origin: "IN", originStatus: "citizen", citizenship: "IN", originRes: "resident" },
  },
  {
    name: "Norwegian living in Russia",
    desc: "On a work visa",
    p: { origin: "RU", originStatus: "visa", citizenship: "NO", originRes: "resident" },
  },
  {
    name: "New Zealander with an OCI card",
    desc: "Lives in NZ, holds India's OCI",
    p: { origin: "NZ", originStatus: "citizen", citizenship: "NZ", originRes: "resident", diasporaCountries: ["IN"] },
  },
  {
    name: "American in the UAE",
    desc: "UAE residence visa",
    p: { origin: "AE", originStatus: "visa", citizenship: "US", originRes: "nonresident" },
  },
  {
    name: "Indian with a US green card",
    desc: "Permanent resident of the US",
    p: { origin: "US", originStatus: "pr", citizenship: "IN", originRes: "resident" },
  },
  {
    name: "Singaporean in Singapore",
    desc: "Citizen, pays tax there",
    p: { origin: "SG", originStatus: "citizen", citizenship: "SG", originRes: "resident" },
  },
];

export const CURRENCY_CHOICES = [
  "USD", "EUR", "GBP", "INR", "AED", "SGD", "AUD", "CAD", "NZD", "JPY", "CHF", "CNY",
];
