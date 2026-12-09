export interface CurrencySpec {
  code: string;
  name: string;
  symbol: string;
  rateFromUsd: number;
  countryHint: string;
}

export const WORLD_CURRENCIES: CurrencySpec[] = [
  { code: "USD", name: "US Dollar", symbol: "$", rateFromUsd: 1, countryHint: "United States / Global" },
  { code: "EUR", name: "Euro", symbol: "€", rateFromUsd: 0.92, countryHint: "Eurozone (20 Countries)" },
  { code: "GBP", name: "British Pound", symbol: "£", rateFromUsd: 0.79, countryHint: "United Kingdom" },
  { code: "PKR", name: "Pakistani Rupee", symbol: "Rs", rateFromUsd: 278.5, countryHint: "Pakistan" },
  { code: "IQD", name: "Iraqi Dinar", symbol: "IQD", rateFromUsd: 1310, countryHint: "Iraq" },
  { code: "INR", name: "Indian Rupee", symbol: "₹", rateFromUsd: 84.4, countryHint: "India" },
  { code: "SAR", name: "Saudi Riyal", symbol: "SAR", rateFromUsd: 3.75, countryHint: "Saudi Arabia" },
  { code: "AED", name: "UAE Dirham", symbol: "AED", rateFromUsd: 3.67, countryHint: "United Arab Emirates" },
  { code: "OMR", name: "Omani Rial", symbol: "OMR", rateFromUsd: 0.385, countryHint: "Oman" },
  { code: "QAR", name: "Qatari Riyal", symbol: "QAR", rateFromUsd: 3.64, countryHint: "Qatar" },
  { code: "KWD", name: "Kuwaiti Dinar", symbol: "KWD", rateFromUsd: 0.307, countryHint: "Kuwait" },
  { code: "BHD", name: "Bahraini Dinar", symbol: "BHD", rateFromUsd: 0.377, countryHint: "Bahrain" },
  { code: "YER", name: "Yemeni Rial", symbol: "YER", rateFromUsd: 250.3, countryHint: "Yemen" },
  { code: "JOD", name: "Jordanian Dinar", symbol: "JOD", rateFromUsd: 0.709, countryHint: "Jordan" },
  { code: "EGP", name: "Egyptian Pound", symbol: "E£", rateFromUsd: 49.5, countryHint: "Egypt" },
  { code: "TRY", name: "Turkish Lira", symbol: "₺", rateFromUsd: 34.6, countryHint: "Turkey" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", rateFromUsd: 7.24, countryHint: "China" },
  { code: "RUB", name: "Russian Ruble", symbol: "₽", rateFromUsd: 98.5, countryHint: "Russia" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", rateFromUsd: 153.2, countryHint: "Japan" },
  { code: "KRW", name: "South Korean Won", symbol: "₩", rateFromUsd: 1395, countryHint: "South Korea" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", rateFromUsd: 1.54, countryHint: "Australia" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", rateFromUsd: 1.69, countryHint: "New Zealand" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", rateFromUsd: 1.4, countryHint: "Canada" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF", rateFromUsd: 0.88, countryHint: "Switzerland" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", rateFromUsd: 5.8, countryHint: "Brazil" },
  { code: "MXN", name: "Mexican Peso", symbol: "MX$", rateFromUsd: 20.3, countryHint: "Mexico" },
  { code: "ARS", name: "Argentine Peso", symbol: "AR$", rateFromUsd: 1005, countryHint: "Argentina" },
  { code: "CLP", name: "Chilean Peso", symbol: "CLP", rateFromUsd: 975, countryHint: "Chile" },
  { code: "COP", name: "Colombian Peso", symbol: "COP", rateFromUsd: 4380, countryHint: "Colombia" },
  { code: "PEN", name: "Peruvian Sol", symbol: "S/", rateFromUsd: 3.77, countryHint: "Peru" },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦", rateFromUsd: 1650, countryHint: "Nigeria" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh", rateFromUsd: 129, countryHint: "Kenya" },
  { code: "ZAR", name: "South African Rand", symbol: "R", rateFromUsd: 18.1, countryHint: "South Africa" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "GH₵", rateFromUsd: 15.8, countryHint: "Ghana" },
  { code: "ETB", name: "Ethiopian Birr", symbol: "Br", rateFromUsd: 124, countryHint: "Ethiopia" },
  { code: "TZS", name: "Tanzanian Shilling", symbol: "TSh", rateFromUsd: 2680, countryHint: "Tanzania" },
  { code: "UGX", name: "Ugandan Shilling", symbol: "USh", rateFromUsd: 3680, countryHint: "Uganda" },
  { code: "MAD", name: "Moroccan Dirham", symbol: "MAD", rateFromUsd: 9.95, countryHint: "Morocco" },
  { code: "DZD", name: "Algerian Dinar", symbol: "DZD", rateFromUsd: 133.6, countryHint: "Algeria" },
  { code: "TND", name: "Tunisian Dinar", symbol: "TND", rateFromUsd: 3.14, countryHint: "Tunisia" },
  { code: "XOF", name: "West African CFA Franc", symbol: "CFA", rateFromUsd: 604, countryHint: "8 West African Nations" },
  { code: "XAF", name: "Central African CFA Franc", symbol: "FCFA", rateFromUsd: 604, countryHint: "6 Central African Nations" },
  { code: "BDT", name: "Bangladeshi Taka", symbol: "৳", rateFromUsd: 119.5, countryHint: "Bangladesh" },
  { code: "LKR", name: "Sri Lankan Rupee", symbol: "LKR", rateFromUsd: 292, countryHint: "Sri Lanka" },
  { code: "NPR", name: "Nepalese Rupee", symbol: "NPR", rateFromUsd: 135, countryHint: "Nepal" },
  { code: "AFN", name: "Afghan Afghani", symbol: "AFN", rateFromUsd: 68.5, countryHint: "Afghanistan" },
  { code: "IRR", name: "Iranian Rial", symbol: "IRR", rateFromUsd: 42100, countryHint: "Iran" },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp", rateFromUsd: 15850, countryHint: "Indonesia" },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", rateFromUsd: 4.46, countryHint: "Malaysia" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", rateFromUsd: 1.34, countryHint: "Singapore" },
  { code: "THB", name: "Thai Baht", symbol: "฿", rateFromUsd: 34.5, countryHint: "Thailand" },
  { code: "VND", name: "Vietnamese Dong", symbol: "₫", rateFromUsd: 25350, countryHint: "Vietnam" },
  { code: "PHP", name: "Philippine Peso", symbol: "₱", rateFromUsd: 58.6, countryHint: "Philippines" },
  { code: "TWD", name: "New Taiwan Dollar", symbol: "NT$", rateFromUsd: 32.5, countryHint: "Taiwan" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", rateFromUsd: 7.78, countryHint: "Hong Kong" },
  { code: "KZT", name: "Kazakhstani Tenge", symbol: "₸", rateFromUsd: 495, countryHint: "Kazakhstan" },
  { code: "UZS", name: "Uzbekistani Som", symbol: "UZS", rateFromUsd: 12850, countryHint: "Uzbekistan" },
  { code: "AZN", name: "Azerbaijani Manat", symbol: "₼", rateFromUsd: 1.7, countryHint: "Azerbaijan" },
  { code: "GEL", name: "Georgian Lari", symbol: "₾", rateFromUsd: 2.73, countryHint: "Georgia" },
  { code: "PLN", name: "Polish Zloty", symbol: "zł", rateFromUsd: 4.08, countryHint: "Poland" },
  { code: "SEK", name: "Swedish Krona", symbol: "kr", rateFromUsd: 10.9, countryHint: "Sweden" },
  { code: "NOK", name: "Norwegian Krone", symbol: "kr", rateFromUsd: 11.0, countryHint: "Norway" },
  { code: "DKK", name: "Danish Krone", symbol: "kr", rateFromUsd: 6.89, countryHint: "Denmark" },
  { code: "CZK", name: "Czech Koruna", symbol: "Kč", rateFromUsd: 23.8, countryHint: "Czechia" },
  { code: "HUF", name: "Hungarian Forint", symbol: "Ft", rateFromUsd: 386, countryHint: "Hungary" },
  { code: "RON", name: "Romanian Leu", symbol: "lei", rateFromUsd: 4.6, countryHint: "Romania" },
  { code: "UAH", name: "Ukrainian Hryvnia", symbol: "₴", rateFromUsd: 41.4, countryHint: "Ukraine" },
  { code: "ILS", name: "Israeli Shekel", symbol: "₪", rateFromUsd: 3.74, countryHint: "Israel" },
  { code: "LBP", name: "Lebanese Pound", symbol: "LBP", rateFromUsd: 89500, countryHint: "Lebanon" },
  { code: "SYP", name: "Syrian Pound", symbol: "SYP", rateFromUsd: 13000, countryHint: "Syria" },
  { code: "LYD", name: "Libyan Dinar", symbol: "LYD", rateFromUsd: 4.86, countryHint: "Libya" },
  { code: "SDG", name: "Sudanese Pound", symbol: "SDG", rateFromUsd: 601, countryHint: "Sudan" },
  { code: "SOS", name: "Somali Shilling", symbol: "SOS", rateFromUsd: 571, countryHint: "Somalia" },
  { code: "RWF", name: "Rwandan Franc", symbol: "RWF", rateFromUsd: 1365, countryHint: "Rwanda" },
  { code: "ZMW", name: "Zambian Kwacha", symbol: "ZMW", rateFromUsd: 27.1, countryHint: "Zambia" },
  { code: "AOA", name: "Angolan Kwanza", symbol: "Kz", rateFromUsd: 912, countryHint: "Angola" },
  { code: "MZN", name: "Mozambican Metical", symbol: "MT", rateFromUsd: 63.9, countryHint: "Mozambique" },
  { code: "BWP", name: "Botswana Pula", symbol: "P", rateFromUsd: 13.6, countryHint: "Botswana" },
  { code: "MUR", name: "Mauritian Rupee", symbol: "MUR", rateFromUsd: 46.7, countryHint: "Mauritius" },
  { code: "NAD", name: "Namibian Dollar", symbol: "N$", rateFromUsd: 18.1, countryHint: "Namibia" },
  { code: "SZL", name: "Swazi Lilangeni", symbol: "E", rateFromUsd: 18.1, countryHint: "Eswatini" },
  { code: "LSL", name: "Lesotho Loti", symbol: "L", rateFromUsd: 18.1, countryHint: "Lesotho" },
  { code: "MWK", name: "Malawian Kwacha", symbol: "MK", rateFromUsd: 1734, countryHint: "Malawi" },
  { code: "MGA", name: "Malagasy Ariary", symbol: "Ar", rateFromUsd: 4650, countryHint: "Madagascar" },
  { code: "SCR", name: "Seychellois Rupee", symbol: "SCR", rateFromUsd: 14.3, countryHint: "Seychelles" },
  { code: "GMD", name: "Gambian Dalasi", symbol: "D", rateFromUsd: 70.5, countryHint: "Gambia" },
  { code: "GNF", name: "Guinean Franc", symbol: "GNF", rateFromUsd: 8620, countryHint: "Guinea" },
  { code: "SLL", name: "Sierra Leonean Leone", symbol: "SLE", rateFromUsd: 22.6, countryHint: "Sierra Leone" },
  { code: "LRD", name: "Liberian Dollar", symbol: "LRD", rateFromUsd: 192, countryHint: "Liberia" },
  { code: "CVE", name: "Cape Verdean Escudo", symbol: "CVE", rateFromUsd: 102, countryHint: "Cabo Verde" },
  { code: "STN", name: "Sao Tome Dobra", symbol: "Db", rateFromUsd: 22.7, countryHint: "Sao Tome" },
  { code: "KMF", name: "Comorian Franc", symbol: "KMF", rateFromUsd: 454, countryHint: "Comoros" },
  { code: "DJF", name: "Djiboutian Franc", symbol: "DJF", rateFromUsd: 177.7, countryHint: "Djibouti" },
  { code: "ERN", name: "Eritrean Nakfa", symbol: "ERN", rateFromUsd: 15, countryHint: "Eritrea" },
  { code: "SSP", name: "South Sudanese Pound", symbol: "SSP", rateFromUsd: 3250, countryHint: "South Sudan" },
  { code: "BIF", name: "Burundian Franc", symbol: "BIF", rateFromUsd: 2890, countryHint: "Burundi" },
  { code: "CDF", name: "Congolese Franc", symbol: "CDF", rateFromUsd: 2845, countryHint: "DR Congo" },
  { code: "MRU", name: "Mauritanian Ouguiya", symbol: "MRU", rateFromUsd: 39.8, countryHint: "Mauritania" },
  { code: "ZWL", name: "Zimbabwe Gold", symbol: "ZiG", rateFromUsd: 25.4, countryHint: "Zimbabwe" },
  { code: "ISK", name: "Icelandic Krona", symbol: "kr", rateFromUsd: 138, countryHint: "Iceland" },
  { code: "RSD", name: "Serbian Dinar", symbol: "RSD", rateFromUsd: 108, countryHint: "Serbia" },
  { code: "BAM", name: "Bosnia Convertible Mark", symbol: "KM", rateFromUsd: 1.8, countryHint: "Bosnia & Herzegovina" },
  { code: "MKD", name: "Macedonian Denar", symbol: "MKD", rateFromUsd: 56.8, countryHint: "North Macedonia" },
  { code: "ALL", name: "Albanian Lek", symbol: "ALL", rateFromUsd: 92.3, countryHint: "Albania" },
  { code: "MDL", name: "Moldovan Leu", symbol: "MDL", rateFromUsd: 18.1, countryHint: "Moldova" },
  { code: "BGN", name: "Bulgarian Lev", symbol: "лв", rateFromUsd: 1.8, countryHint: "Bulgaria" },
  { code: "BYN", name: "Belarusian Ruble", symbol: "Br", rateFromUsd: 3.27, countryHint: "Belarus" },
  { code: "AMD", name: "Armenian Dram", symbol: "֏", rateFromUsd: 388, countryHint: "Armenia" },
  { code: "KGS", name: "Kyrgyzstani Som", symbol: "KGS", rateFromUsd: 86.2, countryHint: "Kyrgyzstan" },
  { code: "TJS", name: "Tajikistani Somoni", symbol: "TJS", rateFromUsd: 10.7, countryHint: "Tajikistan" },
  { code: "TMT", name: "Turkmenistani Manat", symbol: "TMT", rateFromUsd: 3.5, countryHint: "Turkmenistan" },
  { code: "MNT", name: "Mongolian Tugrik", symbol: "₮", rateFromUsd: 3410, countryHint: "Mongolia" },
  { code: "MMK", name: "Myanmar Kyat", symbol: "MMK", rateFromUsd: 2100, countryHint: "Myanmar" },
  { code: "KHR", name: "Cambodian Riel", symbol: "KHR", rateFromUsd: 4065, countryHint: "Cambodia" },
  { code: "LAK", name: "Lao Kip", symbol: "₭", rateFromUsd: 21900, countryHint: "Laos" },
  { code: "BND", name: "Brunei Dollar", symbol: "B$", rateFromUsd: 1.34, countryHint: "Brunei" },
  { code: "MOP", name: "Macanese Pataca", symbol: "MOP$", rateFromUsd: 8.01, countryHint: "Macao" },
  { code: "MVR", name: "Maldivian Rufiyaa", symbol: "MVR", rateFromUsd: 15.4, countryHint: "Maldives" },
  { code: "BTN", name: "Bhutanese Ngultrum", symbol: "BTN", rateFromUsd: 84.4, countryHint: "Bhutan" },
  { code: "FJD", name: "Fijian Dollar", symbol: "FJ$", rateFromUsd: 2.27, countryHint: "Fiji" },
  { code: "PGK", name: "Papua New Guinean Kina", symbol: "PGK", rateFromUsd: 3.98, countryHint: "Papua New Guinea" },
  { code: "SBD", name: "Solomon Islands Dollar", symbol: "SBD", rateFromUsd: 8.45, countryHint: "Solomon Islands" },
  { code: "VUV", name: "Vanuatu Vatu", symbol: "VT", rateFromUsd: 119, countryHint: "Vanuatu" },
  { code: "WST", name: "Samoan Tala", symbol: "WS$", rateFromUsd: 2.75, countryHint: "Samoa" },
  { code: "TOP", name: "Tongan Pa'anga", symbol: "T$", rateFromUsd: 2.36, countryHint: "Tonga" },
  { code: "XPF", name: "CFP Franc", symbol: "CFPF", rateFromUsd: 110, countryHint: "Pacific Territories" },
  { code: "GTQ", name: "Guatemalan Quetzal", symbol: "Q", rateFromUsd: 7.72, countryHint: "Guatemala" },
  { code: "HNL", name: "Honduran Lempira", symbol: "L", rateFromUsd: 25.1, countryHint: "Honduras" },
  { code: "NIO", name: "Nicaraguan Cordoba", symbol: "C$", rateFromUsd: 36.8, countryHint: "Nicaragua" },
  { code: "CRC", name: "Costa Rican Colon", symbol: "₡", rateFromUsd: 511, countryHint: "Costa Rica" },
  { code: "PAB", name: "Panamanian Balboa", symbol: "B/.", rateFromUsd: 1, countryHint: "Panama" },
  { code: "DOP", name: "Dominican Peso", symbol: "RD$", rateFromUsd: 60.2, countryHint: "Dominican Republic" },
  { code: "CUP", name: "Cuban Peso", symbol: "CUP", rateFromUsd: 24, countryHint: "Cuba" },
  { code: "HTG", name: "Haitian Gourde", symbol: "HTG", rateFromUsd: 131, countryHint: "Haiti" },
  { code: "JMD", name: "Jamaican Dollar", symbol: "J$", rateFromUsd: 158, countryHint: "Jamaica" },
  { code: "TTD", name: "Trinidad & Tobago Dollar", symbol: "TT$", rateFromUsd: 6.78, countryHint: "Trinidad & Tobago" },
  { code: "BBD", name: "Barbadian Dollar", symbol: "Bds$", rateFromUsd: 2, countryHint: "Barbados" },
  { code: "BSD", name: "Bahamian Dollar", symbol: "B$", rateFromUsd: 1, countryHint: "Bahamas" },
  { code: "BZD", name: "Belize Dollar", symbol: "BZ$", rateFromUsd: 2, countryHint: "Belize" },
  { code: "XCD", name: "East Caribbean Dollar", symbol: "EC$", rateFromUsd: 2.7, countryHint: "8 Caribbean Nations" },
  { code: "GYD", name: "Guyanese Dollar", symbol: "GY$", rateFromUsd: 209, countryHint: "Guyana" },
  { code: "SRD", name: "Surinamese Dollar", symbol: "SRD", rateFromUsd: 35.4, countryHint: "Suriname" },
  { code: "BOB", name: "Bolivian Boliviano", symbol: "Bs", rateFromUsd: 6.91, countryHint: "Bolivia" },
  { code: "PYG", name: "Paraguayan Guarani", symbol: "₲", rateFromUsd: 7810, countryHint: "Paraguay" },
  { code: "UYU", name: "Uruguayan Peso", symbol: "$U", rateFromUsd: 42.1, countryHint: "Uruguay" },
  { code: "VES", name: "Venezuelan Bolivar", symbol: "Bs.S", rateFromUsd: 45.2, countryHint: "Venezuela" },
  { code: "ANG", name: "Netherlands Antillean Guilder", symbol: "ANG", rateFromUsd: 1.79, countryHint: "Curacao & Sint Maarten" },
  { code: "AWG", name: "Aruban Florin", symbol: "Afl", rateFromUsd: 1.79, countryHint: "Aruba" },
  { code: "BMD", name: "Bermudian Dollar", symbol: "BD$", rateFromUsd: 1, countryHint: "Bermuda" },
  { code: "KYD", name: "Cayman Islands Dollar", symbol: "CI$", rateFromUsd: 0.83, countryHint: "Cayman Islands" },
  { code: "FKP", name: "Falkland Islands Pound", symbol: "FK£", rateFromUsd: 0.79, countryHint: "Falkland Islands" },
  { code: "GIP", name: "Gibraltar Pound", symbol: "£", rateFromUsd: 0.79, countryHint: "Gibraltar" },
  { code: "SHP", name: "Saint Helena Pound", symbol: "£", rateFromUsd: 0.79, countryHint: "Saint Helena" },
  { code: "KPW", name: "North Korean Won", symbol: "₩", rateFromUsd: 900, countryHint: "Regional Reference" },
  { code: "TVD", name: "Tuvaluan Dollar", symbol: "TV$", rateFromUsd: 1.54, countryHint: "Tuvalu" },
  { code: "KID", name: "Kiribati Dollar", symbol: "$", rateFromUsd: 1.54, countryHint: "Kiribati" },
  { code: "CKD", name: "Cook Islands Dollar", symbol: "$", rateFromUsd: 1.69, countryHint: "Cook Islands" },
  { code: "CUC", name: "Cuban Convertible Unit", symbol: "CUC", rateFromUsd: 1, countryHint: "Regional Reference" },
  { code: "MRU_GOLD", name: "TAVIS Sovereign Unit", symbol: "TSU", rateFromUsd: 1, countryHint: "Cross-Continent Trade" }
];

const CURRENCY_MAP = new Map(WORLD_CURRENCIES.map((c) => [c.code, c]));

export function getCurrencySpec(code: string): CurrencySpec {
  return CURRENCY_MAP.get(code) ?? WORLD_CURRENCIES[0];
}

export function formatMoney(
  amountUsd: number,
  currencyCode: string,
  compact = false
): string {
  const spec = getCurrencySpec(currencyCode);
  const converted = (Number.isFinite(amountUsd) ? amountUsd : 0) * spec.rateFromUsd;

  if (compact && Math.abs(converted) >= 1_000_000) {
    return `${spec.symbol} ${(converted / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(converted) >= 10_000) {
    return `${spec.symbol} ${(converted / 1_000).toFixed(1)}K`;
  }

  const decimals = spec.rateFromUsd >= 50 ? 0 : 2;
  const formatted = converted.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${spec.symbol}${spec.symbol.length > 1 ? " " : ""}${formatted}`;
}

export function detectDefaultCurrency(): string {
  if (typeof navigator === "undefined") return "USD";
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  if (tz.includes("Karachi")) return "PKR";
  if (tz.includes("Baghdad")) return "IQD";
  if (tz.includes("Riyadh")) return "SAR";
  if (tz.includes("Dubai")) return "AED";
  if (tz.includes("Kolkata") || tz.includes("Calcutta")) return "INR";
  if (tz.includes("Istanbul")) return "TRY";
  if (tz.includes("London")) return "GBP";
  if (tz.includes("Shanghai") || tz.includes("Beijing")) return "CNY";
  if (tz.includes("Moscow")) return "RUB";
  if (tz.includes("Berlin") || tz.includes("Paris") || tz.includes("Rome")) return "EUR";
  if (tz.includes("Tokyo")) return "JPY";
  if (tz.includes("Cairo")) return "EGP";
  if (tz.includes("Lagos")) return "NGN";
  if (tz.includes("Nairobi")) return "KES";
  if (tz.includes("Johannesburg")) return "ZAR";
  if (tz.includes("Sydney")) return "AUD";
  if (tz.includes("Sao_Paulo")) return "BRL";
  return "USD";
}
