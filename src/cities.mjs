// Cities with a page. name|region|lat|lon[|tz]. Positions to 0.1 degree (the relay rounds to that anyway).
// US region = state code; elsewhere region = country. tz falls back to the state/country default below.
const RAW = `
Albuquerque|NM|35.1|-106.7
Anchorage|AK|61.2|-149.9
Atlanta|GA|33.7|-84.4
Austin|TX|30.3|-97.7
Baltimore|MD|39.3|-76.6
Baton Rouge|LA|30.5|-91.2
Billings|MT|45.8|-108.5
Birmingham|AL|33.5|-86.8
Boise|ID|43.6|-116.2
Boston|MA|42.4|-71.1
Buffalo|NY|42.9|-78.9
Burlington|VT|44.5|-73.2
Charleston|SC|32.8|-79.9
Charleston|WV|38.3|-81.6
Charlotte|NC|35.2|-80.8
Cheyenne|WY|41.1|-104.8
Chicago|IL|41.9|-87.6
Cincinnati|OH|39.1|-84.5
Cleveland|OH|41.5|-81.7
Colorado Springs|CO|38.8|-104.8
Columbus|OH|40.0|-83.0
Dallas|TX|32.8|-96.8
Denver|CO|39.7|-105.0
Des Moines|IA|41.6|-93.6
Detroit|MI|42.3|-83.0
El Paso|TX|31.8|-106.5|America/Denver
Fargo|ND|46.9|-96.8
Fort Worth|TX|32.8|-97.3
Fresno|CA|36.7|-119.8
Grand Rapids|MI|43.0|-85.7
Hartford|CT|41.8|-72.7
Honolulu|HI|21.3|-157.9
Houston|TX|29.8|-95.4
Indianapolis|IN|39.8|-86.2
Jackson|MS|32.3|-90.2
Jacksonville|FL|30.3|-81.7
Kansas City|MO|39.1|-94.6
Knoxville|TN|36.0|-83.9|America/New_York
Las Vegas|NV|36.2|-115.1
Little Rock|AR|34.7|-92.3
Los Angeles|CA|34.1|-118.2
Louisville|KY|38.3|-85.8
Madison|WI|43.1|-89.4
Memphis|TN|35.1|-90.0
Miami|FL|25.8|-80.2
Milwaukee|WI|43.0|-87.9
Minneapolis|MN|45.0|-93.3
Nashville|TN|36.2|-86.8
New Orleans|LA|30.0|-90.1
New York|NY|40.7|-74.0
Norfolk|VA|36.9|-76.3
Oklahoma City|OK|35.5|-97.5
Omaha|NE|41.3|-95.9
Orlando|FL|28.5|-81.4
Philadelphia|PA|40.0|-75.2
Phoenix|AZ|33.4|-112.1
Pittsburgh|PA|40.4|-80.0
Portland|ME|43.7|-70.3
Portland|OR|45.5|-122.7
Providence|RI|41.8|-71.4
Raleigh|NC|35.8|-78.6
Reno|NV|39.5|-119.8
Richmond|VA|37.5|-77.4
Rochester|NY|43.2|-77.6
Sacramento|CA|38.6|-121.5
Salt Lake City|UT|40.8|-111.9
San Antonio|TX|29.4|-98.5
San Diego|CA|32.7|-117.2
San Francisco|CA|37.8|-122.4
San Jose|CA|37.3|-121.9
Savannah|GA|32.1|-81.1
Seattle|WA|47.6|-122.3
Sioux Falls|SD|43.5|-96.7
Spokane|WA|47.7|-117.4
St. Louis|MO|38.6|-90.2
Syracuse|NY|43.0|-76.1
Tampa|FL|28.0|-82.5
Tucson|AZ|32.2|-110.9
Tulsa|OK|36.2|-96.0
Washington|DC|38.9|-77.0
Wichita|KS|37.7|-97.3
Arlington|TX|32.7|-97.1
Aurora|CO|39.7|-104.8
Bakersfield|CA|35.4|-119.0
Long Beach|CA|33.8|-118.2
Oakland|CA|37.8|-122.3
Anaheim|CA|33.8|-117.9
Riverside|CA|34.0|-117.4
Stockton|CA|38.0|-121.3
Irvine|CA|33.7|-117.8
Modesto|CA|37.6|-121.0
Santa Barbara|CA|34.4|-119.7
Palm Springs|CA|33.8|-116.5
Redding|CA|40.6|-122.4
Mesa|AZ|33.4|-111.8
Scottsdale|AZ|33.5|-111.9
Flagstaff|AZ|35.2|-111.7
Yuma|AZ|32.7|-114.6
Henderson|NV|36.0|-115.0
Lincoln|NE|40.8|-96.7
St. Paul|MN|44.9|-93.1
Duluth|MN|46.8|-92.1
Rochester|MN|44.0|-92.5
Toledo|OH|41.7|-83.6
Akron|OH|41.1|-81.5
Dayton|OH|39.8|-84.2
Fort Wayne|IN|41.1|-85.1
South Bend|IN|41.7|-86.3
Evansville|IN|38.0|-87.6|America/Chicago
Lexington|KY|38.0|-84.5
Greensboro|NC|36.1|-79.8
Durham|NC|36.0|-78.9
Winston-Salem|NC|36.1|-80.2
Asheville|NC|35.6|-82.6
Wilmington|NC|34.2|-77.9
Virginia Beach|VA|36.9|-76.0
Roanoke|VA|37.3|-79.9
Newark|NJ|40.7|-74.2
Atlantic City|NJ|39.4|-74.4
Corpus Christi|TX|27.8|-97.4
Plano|TX|33.0|-96.7
Laredo|TX|27.5|-99.5
Lubbock|TX|33.6|-101.9
Amarillo|TX|35.2|-101.8
Midland|TX|32.0|-102.1
Waco|TX|31.5|-97.1
Brownsville|TX|25.9|-97.5
McAllen|TX|26.2|-98.2
Galveston|TX|29.3|-94.8
St. Petersburg|FL|27.8|-82.6
Tallahassee|FL|30.4|-84.3
Fort Lauderdale|FL|26.1|-80.1
Pensacola|FL|30.4|-87.2|America/Chicago
Gainesville|FL|29.7|-82.3
Fort Myers|FL|26.6|-81.9
Sarasota|FL|27.3|-82.5
West Palm Beach|FL|26.7|-80.1
Daytona Beach|FL|29.2|-81.0
Key West|FL|24.6|-81.8
Augusta|GA|33.5|-82.0
Columbia|SC|34.0|-81.0
Greenville|SC|34.9|-82.4
Myrtle Beach|SC|33.7|-78.9
Chattanooga|TN|35.0|-85.3|America/New_York
Huntsville|AL|34.7|-86.6
Mobile|AL|30.7|-88.0
Montgomery|AL|32.4|-86.3
Shreveport|LA|32.5|-93.8
Lafayette|LA|30.2|-92.0
Biloxi|MS|30.4|-88.9
Springfield|MO|37.2|-93.3
Columbia|MO|38.9|-92.3
Topeka|KS|39.0|-95.7
Cedar Rapids|IA|42.0|-91.7
Davenport|IA|41.5|-90.6
Sioux City|IA|42.5|-96.4
Green Bay|WI|44.5|-88.0
Lansing|MI|42.7|-84.6
Ann Arbor|MI|42.3|-83.7
Kalamazoo|MI|42.3|-85.6
Traverse City|MI|44.8|-85.6
Rapid City|SD|44.1|-103.2|America/Denver
Bismarck|ND|46.8|-100.8
Missoula|MT|46.9|-114.0
Bozeman|MT|45.7|-111.0
Fort Collins|CO|40.6|-105.1
Boulder|CO|40.0|-105.3
Grand Junction|CO|39.1|-108.6
Pueblo|CO|38.3|-104.6
Santa Fe|NM|35.7|-105.9
Las Cruces|NM|32.3|-106.8
Provo|UT|40.2|-111.7
Ogden|UT|41.2|-112.0
St. George|UT|37.1|-113.6
Idaho Falls|ID|43.5|-112.0
Coeur d'Alene|ID|47.7|-116.8|America/Los_Angeles
Casper|WY|42.9|-106.3
Eugene|OR|44.1|-123.1
Salem|OR|44.9|-123.0
Bend|OR|44.1|-121.3
Tacoma|WA|47.3|-122.4
Fairbanks|AK|64.8|-147.7
Juneau|AK|58.3|-134.4
Manchester|NH|43.0|-71.5
Worcester|MA|42.3|-71.8
Springfield|MA|42.1|-72.6
New Haven|CT|41.3|-72.9
Albany|NY|42.7|-73.8
Allentown|PA|40.6|-75.5
Harrisburg|PA|40.3|-76.9
Erie|PA|42.1|-80.1
Scranton|PA|41.4|-75.7
Wilmington|DE|39.7|-75.5
Morgantown|WV|39.6|-80.0
Peoria|IL|40.7|-89.6
Rockford|IL|42.3|-89.1
Springfield|IL|39.8|-89.6
Fayetteville|AR|36.1|-94.2
Hilo|HI|19.7|-155.1
Bangor|ME|44.8|-68.8
Jacksonville|NC|34.8|-77.4
Johnson City|TN|36.3|-82.4|America/New_York
Kingsport|TN|36.5|-82.6|America/New_York
Joplin|MO|37.1|-94.5
Kenosha|WI|42.6|-87.8
Lancaster|PA|40.0|-76.3
Hempstead (Long Island)|NY|40.7|-73.6
Ocala|FL|29.2|-82.1
Quincy|IL|39.9|-91.4
Utica|NY|43.1|-75.2
Vancouver|WA|45.6|-122.7
Venice|FL|27.1|-82.4
Williamsburg|VA|37.3|-76.7
Xenia|OH|39.7|-83.9
Youngstown|OH|41.1|-80.6
York|PA|40.0|-76.7
Yakima|WA|46.6|-120.5
Butler|PA|40.9|-79.9
Zanesville|OH|39.9|-82.0
Zephyrhills|FL|28.2|-82.2
Clarksville|TN|36.5|-87.4
Murfreesboro|TN|35.8|-86.4
Fayetteville|NC|35.1|-78.9
Charlottesville|VA|38.0|-78.5
Lynchburg|VA|37.4|-79.1
Canton|OH|40.8|-81.4
Flint|MI|43.0|-83.7
Saginaw|MI|43.4|-83.9
Appleton|WI|44.3|-88.4
Eau Claire|WI|44.8|-91.5
La Crosse|WI|43.8|-91.2
St. Cloud|MN|45.6|-94.2
Bloomington|IN|39.2|-86.5
Champaign|IL|40.1|-88.2
Naperville|IL|41.8|-88.1
Lawrence|KS|39.0|-95.2
Norman|OK|35.2|-97.4
Fort Smith|AR|35.4|-94.4
Tyler|TX|32.4|-95.3
Beaumont|TX|30.1|-94.1
Abilene|TX|32.4|-99.7
San Angelo|TX|31.5|-100.4
College Station|TX|30.6|-96.3
Killeen|TX|31.1|-97.7
Tuscaloosa|AL|33.2|-87.6
Dothan|AL|31.2|-85.4
Macon|GA|32.8|-83.6
Athens|GA|34.0|-83.4
Columbus|GA|32.5|-84.9
Hilton Head|SC|32.2|-80.8
Naples|FL|26.1|-81.8
Port St. Lucie|FL|27.3|-80.4
Melbourne|FL|28.1|-80.6
Panama City|FL|30.2|-85.7|America/Chicago
Destin|FL|30.4|-86.5|America/Chicago
Lakeland|FL|28.0|-81.9
Santa Rosa|CA|38.4|-122.7
Monterey|CA|36.6|-121.9
San Luis Obispo|CA|35.3|-120.7
Lake Tahoe|CA|38.9|-120.0
Medford|OR|42.3|-122.9
Bellingham|WA|48.8|-122.5
Everett|WA|48.0|-122.2
Kennewick|WA|46.2|-119.1
Great Falls|MT|47.5|-111.3
Helena|MT|46.6|-112.0
Laramie|WY|41.3|-105.6
Durango|CO|37.3|-107.9
Aspen|CO|39.2|-106.8
Prescott|AZ|34.5|-112.5
Sedona|AZ|34.9|-111.8
Carson City|NV|39.2|-119.8
Logan|UT|41.7|-111.8
Twin Falls|ID|42.6|-114.5
Kailua-Kona|HI|19.6|-156.0
Calgary|Canada|51.0|-114.1|America/Edmonton
Edmonton|Canada|53.5|-113.5|America/Edmonton
Halifax|Canada|44.6|-63.6|America/Halifax
Montreal|Canada|45.5|-73.6|America/Toronto
Ottawa|Canada|45.4|-75.7|America/Toronto
Toronto|Canada|43.7|-79.4|America/Toronto
Vancouver|Canada|49.3|-123.1|America/Vancouver
Victoria|Canada|48.4|-123.4|America/Vancouver
Winnipeg|Canada|49.9|-97.1|America/Winnipeg
Quebec City|Canada|46.8|-71.2|America/Toronto
Saskatoon|Canada|52.1|-106.7|America/Regina
Regina|Canada|50.4|-104.6|America/Regina
Hamilton|Canada|43.3|-79.9|America/Toronto
St. John's|Canada|47.6|-52.7|America/St_Johns
Belfast|UK|54.6|-5.9
Birmingham|UK|52.5|-1.9
Bristol|UK|51.5|-2.6
Cardiff|UK|51.5|-3.2
Edinburgh|UK|55.9|-3.2
Glasgow|UK|55.9|-4.3
Leeds|UK|53.8|-1.5
Liverpool|UK|53.4|-3.0
London|UK|51.5|-0.1
Manchester|UK|53.5|-2.2
Newcastle|UK|55.0|-1.6
Sheffield|UK|53.4|-1.5
Nottingham|UK|53.0|-1.2
Leicester|UK|52.6|-1.1
Southampton|UK|50.9|-1.4
Brighton|UK|50.8|-0.1
Plymouth|UK|50.4|-4.1
Aberdeen|UK|57.1|-2.1
Norwich|UK|52.6|1.3
Oxford|UK|51.8|-1.3
Cambridge|UK|52.2|0.1
York|UK|54.0|-1.1
Dublin|Ireland|53.3|-6.3
Cork|Ireland|51.9|-8.5
Adelaide|Australia|-34.9|138.6|Australia/Adelaide
Brisbane|Australia|-27.5|153.0|Australia/Brisbane
Hobart|Australia|-42.9|147.3|Australia/Hobart
Melbourne|Australia|-37.8|145.0|Australia/Melbourne
Perth|Australia|-32.0|115.9|Australia/Perth
Sydney|Australia|-33.9|151.2|Australia/Sydney
Canberra|Australia|-35.3|149.1|Australia/Sydney
Gold Coast|Australia|-28.0|153.4|Australia/Brisbane
Darwin|Australia|-12.5|130.8|Australia/Darwin
Auckland|New Zealand|-36.8|174.8
Wellington|New Zealand|-41.3|174.8
Christchurch|New Zealand|-43.5|172.6
Amsterdam|Netherlands|52.4|4.9
Berlin|Germany|52.5|13.4
Copenhagen|Denmark|55.7|12.6
Madrid|Spain|40.4|-3.7
Oslo|Norway|59.9|10.8
Paris|France|48.9|2.4
Rome|Italy|41.9|12.5
Stockholm|Sweden|59.3|18.1
Vienna|Austria|48.2|16.4
Zurich|Switzerland|47.4|8.5
Dubai|UAE|25.2|55.3
Muscat|Oman|23.6|58.4
Delhi|India|28.6|77.2
Mumbai|India|19.1|72.9
Manila|Philippines|14.6|121.0
Singapore|Singapore|1.3|103.8
Tokyo|Japan|35.7|139.7
Cape Town|South Africa|-33.9|18.4
Johannesburg|South Africa|-26.2|28.0
Kitchener|Canada|43.5|-80.5|America/Toronto
Kelowna|Canada|49.9|-119.5|America/Vancouver
Nanaimo|Canada|49.2|-123.9|America/Vancouver
London|Canada|43.0|-81.2|America/Toronto
Newcastle|Australia|-32.9|151.8|Australia/Sydney
Galway|Ireland|53.3|-9.1
Queenstown|New Zealand|-45.0|168.7
Durban|South Africa|-29.9|31.0
Port Elizabeth|South Africa|-34.0|25.6
Pune|India|18.5|73.9
Zagreb|Croatia|45.8|16.0|Europe/Zagreb
Quito|Ecuador|-0.2|-78.5|America/Guayaquil
`;

export const STATES = {
  AL: ['Alabama', 'America/Chicago'], AK: ['Alaska', 'America/Anchorage'], AZ: ['Arizona', 'America/Phoenix'],
  AR: ['Arkansas', 'America/Chicago'], CA: ['California', 'America/Los_Angeles'], CO: ['Colorado', 'America/Denver'],
  CT: ['Connecticut', 'America/New_York'], DC: ['District of Columbia', 'America/New_York'], DE: ['Delaware', 'America/New_York'],
  FL: ['Florida', 'America/New_York'], GA: ['Georgia', 'America/New_York'], HI: ['Hawaii', 'Pacific/Honolulu'],
  ID: ['Idaho', 'America/Boise'], IL: ['Illinois', 'America/Chicago'], IN: ['Indiana', 'America/Indiana/Indianapolis'],
  IA: ['Iowa', 'America/Chicago'], KS: ['Kansas', 'America/Chicago'], KY: ['Kentucky', 'America/Kentucky/Louisville'],
  LA: ['Louisiana', 'America/Chicago'], ME: ['Maine', 'America/New_York'], MD: ['Maryland', 'America/New_York'],
  MA: ['Massachusetts', 'America/New_York'], MI: ['Michigan', 'America/Detroit'], MN: ['Minnesota', 'America/Chicago'],
  MS: ['Mississippi', 'America/Chicago'], MO: ['Missouri', 'America/Chicago'], MT: ['Montana', 'America/Denver'],
  NE: ['Nebraska', 'America/Chicago'], NV: ['Nevada', 'America/Los_Angeles'], NH: ['New Hampshire', 'America/New_York'],
  NJ: ['New Jersey', 'America/New_York'], NM: ['New Mexico', 'America/Denver'], NY: ['New York', 'America/New_York'],
  NC: ['North Carolina', 'America/New_York'], ND: ['North Dakota', 'America/Chicago'], OH: ['Ohio', 'America/New_York'],
  OK: ['Oklahoma', 'America/Chicago'], OR: ['Oregon', 'America/Los_Angeles'], PA: ['Pennsylvania', 'America/New_York'],
  RI: ['Rhode Island', 'America/New_York'], SC: ['South Carolina', 'America/New_York'], SD: ['South Dakota', 'America/Chicago'],
  TN: ['Tennessee', 'America/Chicago'], TX: ['Texas', 'America/Chicago'], UT: ['Utah', 'America/Denver'],
  VT: ['Vermont', 'America/New_York'], VA: ['Virginia', 'America/New_York'], WA: ['Washington', 'America/Los_Angeles'],
  WV: ['West Virginia', 'America/New_York'], WI: ['Wisconsin', 'America/Chicago'], WY: ['Wyoming', 'America/Denver'],
};

const COUNTRY_TZ = {
  UK: 'Europe/London', Ireland: 'Europe/Dublin', 'New Zealand': 'Pacific/Auckland', Netherlands: 'Europe/Amsterdam',
  Germany: 'Europe/Berlin', Denmark: 'Europe/Copenhagen', Spain: 'Europe/Madrid', Norway: 'Europe/Oslo',
  France: 'Europe/Paris', Italy: 'Europe/Rome', Sweden: 'Europe/Stockholm', Austria: 'Europe/Vienna',
  Switzerland: 'Europe/Zurich', UAE: 'Asia/Dubai', Oman: 'Asia/Muscat', India: 'Asia/Kolkata',
  Philippines: 'Asia/Manila', Singapore: 'Asia/Singapore', Japan: 'Asia/Tokyo', 'South Africa': 'Africa/Johannesburg',
};

// Height above sea level in metres, for places where a home barometer reads far below the forecast.
const ELEVATION_M = {
  'denver-co': 1609, 'aurora-co': 1650, 'boulder-co': 1655, 'colorado-springs-co': 1839, 'fort-collins-co': 1525,
  'pueblo-co': 1430, 'grand-junction-co': 1397, 'durango-co': 1988, 'aspen-co': 2405, 'salt-lake-city-ut': 1288,
  'provo-ut': 1387, 'ogden-ut': 1310, 'logan-ut': 1382, 'st-george-ut': 860, 'albuquerque-nm': 1619, 'santa-fe-nm': 2194,
  'las-cruces-nm': 1191, 'el-paso-tx': 1140, 'cheyenne-wy': 1848, 'casper-wy': 1560, 'laramie-wy': 2184,
  'billings-mt': 950, 'bozeman-mt': 1461, 'missoula-mt': 978, 'helena-mt': 1238, 'great-falls-mt': 1015,
  'boise-id': 824, 'idaho-falls-id': 1435, 'twin-falls-id': 1135, 'coeur-dalene-id': 664, 'reno-nv': 1373,
  'carson-city-nv': 1463, 'las-vegas-nv': 610, 'henderson-nv': 570, 'flagstaff-az': 2106, 'prescott-az': 1637,
  'sedona-az': 1326, 'tucson-az': 728, 'lake-tahoe-ca': 1900, 'rapid-city-sd': 976, 'bend-or': 1104,
  'spokane-wa': 562, 'lubbock-tx': 992, 'amarillo-tx': 1099, 'midland-tx': 870, 'calgary-canada': 1045,
  'edmonton-canada': 668, 'johannesburg-south-africa': 1753, 'quito-ecuador': 2850, 'queenstown-new-zealand': 330,
};

// Countries whose people read pressure in inHg first; everyone else gets hPa (mb) first.
const INHG_FIRST = new Set(['US']);

export const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseCities(raw = RAW) {
  const out = [];
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    const [name, region, lat, lon, tz] = line.split('|').map((s) => s.trim());
    const us = region.length === 2 && STATES[region];
    const country = us ? 'US' : region;
    const zone = tz || (us ? STATES[region][1] : COUNTRY_TZ[region]);
    if (!zone) throw new Error(`no time zone for ${line}`);
    const label = us ? `${name}, ${region}` : name === region ? name : `${name}, ${region}`;
    const regionName = us ? STATES[region][0] : region;
    const slug = slugify(us ? `${name} ${region}` : name === region ? name : `${name} ${region}`);
    out.push({
      name, region, regionName, country, label, slug, tz: zone,
      lat: Number(lat), lon: Number(lon),
      unit: INHG_FIRST.has(country) ? 'inHg' : country === 'Canada' ? 'kPa' : country === 'UK' || country === 'Ireland' ? 'mb' : 'hPa',
      air: country === 'UK' || country === 'Ireland', // people there search "air pressure"
      elevation: ELEVATION_M[slug] ?? null,
    });
  }
  const seen = new Set();
  for (const c of out) {
    if (seen.has(c.slug)) throw new Error(`duplicate slug ${c.slug}`);
    seen.add(c.slug);
  }
  return out;
}

export const CITIES = parseCities();

export function distanceKm(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function nearby(city, n = 6, list = CITIES) {
  return list
    .filter((c) => c !== city)
    .map((c) => [distanceKm(city, c), c])
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map((x) => x[1]);
}
