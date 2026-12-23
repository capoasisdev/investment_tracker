export const FIELD_VALUES = {
  originRes: ["resident", "nonresident"],
  isCitizen: ["yes", "no"],
  destRes: ["none", "temporary", "permanent"],
  propCategory: ["residential", "commercial", "agricultural"],
};

export const STATUS = {
  Available: { c: "s-ok", r: 0, plain: "Yes, you can", icon: "✓" },
  Conditional: { c: "s-cond", r: 1, plain: "Yes, with conditions", icon: "!" },
  "Approval required": { c: "s-appr", r: 2, plain: "Only with approval", icon: "⧖" },
  Unverified: { c: "s-unv", r: 3, plain: "We need more information", icon: "?" },
  Restricted: { c: "s-rest", r: 4, plain: "Not allowed for you", icon: "✕" },
};

export const ASSETS = {
  property: {
    name: "Property",
    verb: "buy property",
    blurb: "A home, flat, shop or office",
  },
  listed: {
    name: "Shares & funds",
    verb: "invest in shares and funds",
    blurb: "Stocks, index funds (ETFs), REITs, bonds",
  },
  deposits: {
    name: "Savings deposits",
    verb: "open a savings or fixed deposit",
    blurb: "Bank savings and fixed deposits",
  },
};

export const TYPES = {
  apartment: "Apartment",
  house: "House",
  townhouse: "Townhouse",
  commercial: "Commercial",
  land: "Land",
};

export const FREQ = {
  weekly: 52,
  fortnightly: 26,
  monthly: 12,
  annual: 1,
};

export const TOPICS = [
  ["documents", "Documents you'll need"],
  ["accounts", "Accounts and who handles it"],
  ["remittance", "Moving your money"],
  ["taxes", "Taxes and reporting"],
  ["repatriation", "Bringing money back home"],
];

export const GLOSSARY = {
  "gross yield":
    "Yearly rent as a percentage of the price. A ₹1 crore flat earning ₹4 lakh rent a year has a 4% gross yield.",
  "net yield":
    "What's left after empty months and running costs (repairs, insurance, fees), as a percentage of everything you paid including taxes and fees. Before loan costs and income tax.",
  "withholding tax":
    "Tax taken automatically before money is paid to you — for example, a slice of your rent, interest or dividends kept by the country where you invest.",
  repatriation:
    "Sending your money (rent, profits or sale proceeds) back to your home country.",
  "policy rate":
    "The main interest rate set by a country's central bank. Loan and savings rates usually move with it.",
  "tax resident":
    "The country where you count as living for tax purposes — usually where you spend most of the year. It decides where you pay tax on your income.",
  "diaspora status":
    "A special status some countries give to former citizens or people of their origin — for example India's OCI card — which can unlock extra rights to invest.",
  "acquisition costs":
    "One-off costs when you buy: stamp duty or transfer tax, legal fees, registration and agent fees.",
  vacancy:
    "The share of the year a rental property sits empty with no rent coming in.",
  ETF: "An exchange-traded fund: one share that holds a basket of many companies, so you spread your risk.",
  REIT: "A company that owns rent-earning property and is listed on the stock market, so you can invest in property through shares.",
  "dividend yield":
    "Yearly dividends paid by a share as a percentage of its price.",
  "bond yield":
    "The yearly return you'd earn on a bond if you hold it until it's repaid.",
  remittance:
    "Sending money from one country to another through a bank or licensed transfer service.",
};

export const RISK = {
  deposit: ["Low", "low"],
  bond: ["Low", "low"],
  property: ["Medium", "med"],
  reit: ["Medium", "med"],
  etf: ["Medium", "med"],
  stock: ["Higher", "high"],
};

export const RISK_MIX = {
  safe: {
    label: "Safe",
    desc: "Protect my money first",
    mix: { deposit: 50, bond: 30, etf: 15, reit: 5 },
  },
  balanced: {
    label: "Balanced",
    desc: "Some ups and downs are fine",
    mix: { deposit: 25, bond: 20, etf: 35, reit: 20 },
  },
  growth: {
    label: "Growth",
    desc: "Grow it over 5+ years",
    mix: { deposit: 10, bond: 10, etf: 50, reit: 30 },
  },
};

export const BUCKET = {
  deposit: { name: "Savings / fixed deposit", asset: "deposits", risk: "low" },
  bond: { name: "Government bond", asset: "listed", risk: "low" },
  etf: { name: "Index fund (ETF)", asset: "listed", risk: "med" },
  reit: { name: "Property fund (REIT)", asset: "listed", risk: "med" },
};

export const TABS = [
  ["summary", "Summary"],
  ["rules", "Rules in detail"],
  ["property", "Property prices"],
  ["markets", "Shares & savings"],
  ["calculator", "Calculator"],
  ["sources", "Sources"],
];

export const PROV_GROUPS = {
  realEstate: { t: "Real estate agencies & portals" },
  stockBrokers: { t: "Stock brokers" },
  banks: { t: "Banks" },
  companyFormation: { t: "Company setup services" },
  lawyers: { t: "Law firms" },
  regulators: { t: "Check a licence (official registers)" },
};

export const PROV_FOR = {
  property: ["realEstate", "lawyers", "banks", "regulators"],
  listed: ["stockBrokers", "banks", "regulators"],
  deposits: ["banks", "regulators"],
  business: ["companyFormation", "lawyers", "banks", "regulators"],
};

export const WCOLS = [
  {
    k: "gdp",
    label: "GDP",
    unit: "US$ bn",
    dp: 0,
    tip: "Size of the economy: the total value of everything produced in a year, in billions of US dollars.",
  },
  {
    k: "growth",
    label: "GDP growth",
    unit: "%",
    dp: 1,
    sign: true,
    tip: "How much the economy grew last year, after inflation.",
  },
  {
    k: "cbr",
    label: "Central bank rate",
    unit: "%",
    dp: 2,
    tip: "The main interest rate set by the central bank. Filled in from our country research — blank until a country has been researched.",
  },
  {
    k: "lend",
    label: "Bank lending rate",
    unit: "%",
    dp: 1,
    tip: "Average interest rate banks charge on loans (World Bank).",
  },
  {
    k: "infl",
    label: "Inflation",
    unit: "%",
    dp: 1,
    bad: (v) => v > 10,
    tip: "How fast prices rose over the year.",
  },
  {
    k: "unemp",
    label: "Jobless rate",
    unit: "%",
    dp: 1,
    bad: (v) => v > 10,
    tip: "Share of people who want work but can't find it.",
  },
  {
    k: "budget",
    label: "Gov. budget",
    unit: "% of GDP",
    dp: 1,
    sign: true,
    tip: "Government surplus (+) or deficit (−) as a share of the economy.",
  },
  {
    k: "debt",
    label: "Gov. debt",
    unit: "% of GDP",
    dp: 0,
    bad: (v) => v > 100,
    tip: "Central government debt as a share of the economy.",
  },
  {
    k: "ca",
    label: "Current account",
    unit: "% of GDP",
    dp: 1,
    sign: true,
    tip: "Whether the country earns more from the world than it pays out (+) or the reverse (−).",
  },
  {
    k: "pop",
    label: "Population",
    unit: "millions",
    dp: 1,
    tip: "Number of people, in millions.",
  },
];

export const BIZ_CHIPS = [
  "Which company type suits me?",
  "Do I need a local partner or director?",
  "How do I get a visa to run it?",
  "What taxes will the company pay?",
];

export const ASK_CHIPS = [
  "What's the cheapest way to send the money?",
  "How much tax would I pay?",
  "What could go wrong?",
  "What documents do I need?",
];

export const OK_RANGE = { rate: [-5, 60], ret: [-60, 80] };

export const PROFILE_DEFAULTS = {
  citizenship: "",
  citizenship2: "",
  origin: "",
  originStatus: "",
  originRes: "resident",
  prCountries: [],
  diasporaCountries: [],
  visa: {},
  recent: [],
  dest: "",
  destRes: "none",
  diaspora: "no",
  asset: "property",
  propCategory: "residential",
  budget: "",
  homeCur: "AUTO",
  risk: "balanced",
};

export const PAIR_ASSETS = ["property", "listed", "deposits", "business", "all"];
export const PAIR_STATUS = {
  Prohibited: "Restricted",
  Restricted: "Restricted",
  "Approval required": "Approval required",
  Conditional: "Conditional",
};
