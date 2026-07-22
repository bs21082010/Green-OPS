// Builds countries-base.json with all 195 UN-recognized countries
// Countries with known state data get explicit states; others get auto-generated region counts
import { writeFileSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load existing detailed countries
const basePath = join(__dirname, 'countries-base.json');
let existing = [];
try {
  existing = JSON.parse(readFileSync(basePath, 'utf-8'));
  console.log(`Loaded ${existing.length} existing countries from countries-base.json`);
} catch {
  console.log('No existing countries-base.json found, starting fresh');
}

const existingNames = new Set(existing.map(c => c.country));

// Compact country seed data: [name, lat, lng, spanLat, spanLng, intensity, renewable, style, numRegions]
const ALL_COUNTRIES = [
  // Africa (54)
  ["Nigeria", 9.1, 8.7, 8, 8, 460, 18, "def", 37],
  ["Ethiopia", 9.1, 40.5, 8, 8, 120, 95, "def", 11],
  ["Egypt", 26.8, 30.8, 6, 6, 500, 10, "def", 27],
  ["DR Congo", -2.9, 23.7, 10, 10, 100, 99, "def", 26],
  ["South Africa", -30.6, 22.9, 8, 8, 650, 7, "def", 9],
  ["Tanzania", -6.4, 34.9, 8, 8, 350, 40, "def", 31],
  ["Kenya", -0.3, 37.9, 6, 6, 300, 70, "def", 47],
  ["Uganda", 1.4, 32.4, 4, 4, 250, 80, "def", 4],
  ["Algeria", 28.0, 2.6, 10, 10, 550, 1, "def", 58],
  ["Sudan", 16.9, 30.2, 8, 8, 450, 20, "def", 18],
  ["Morocco", 31.8, -7.1, 6, 6, 500, 15, "def", 12],
  ["Ghana", 7.9, -1.0, 4, 4, 350, 30, "def", 16],
  ["Cameroon", 5.1, 11.5, 4, 4, 300, 50, "def", 10],
  ["Côte d'Ivoire", 7.5, -5.7, 4, 4, 400, 30, "def", 14],
  ["Madagascar", -20.3, 46.7, 8, 8, 450, 25, "def", 22],
  ["Burkina Faso", 12.2, -1.5, 4, 4, 400, 20, "def", 13],
  ["Niger", 17.6, 8.1, 6, 6, 450, 15, "def", 8],
  ["Somalia", 5.2, 46.2, 6, 6, 400, 20, "def", 18],
  ["Zambia", -13.1, 27.8, 6, 6, 350, 60, "def", 10],
  ["Zimbabwe", -19.0, 29.2, 4, 4, 500, 20, "def", 10],
  ["Angola", -11.2, 17.9, 8, 8, 200, 70, "def", 18],
  ["Mozambique", -18.7, 35.5, 6, 6, 300, 50, "def", 11],
  ["Rwanda", -1.9, 29.9, 2, 2, 100, 95, "def", 5],
  ["Tunisia", 34.0, 9.5, 4, 4, 500, 8, "def", 24],
  ["Malawi", -13.2, 34.3, 4, 4, 350, 40, "def", 3],
  ["Mali", 17.6, -3.9, 8, 8, 400, 20, "def", 10],
  ["Senegal", 14.5, -14.5, 4, 4, 400, 20, "def", 14],
  ["Benin", 9.3, 2.3, 3, 3, 400, 25, "def", 12],
  ["Guinea", 10.4, -10.8, 4, 4, 350, 30, "def", 8],
  ["Burundi", -3.4, 29.9, 2, 2, 150, 80, "def", 18],
  ["South Sudan", 6.9, 30.7, 4, 4, 400, 20, "def", 10],
  ["Eritrea", 15.2, 38.9, 4, 4, 350, 30, "def", 6],
  ["Sierra Leone", 8.5, -11.8, 3, 3, 350, 30, "def", 4],
  ["Togo", 8.6, 0.8, 3, 3, 400, 25, "def", 5],
  ["Liberia", 6.4, -9.4, 3, 3, 300, 40, "def", 15],
  ["Mauritania", 20.3, -10.9, 8, 8, 450, 15, "def", 13],
  ["Botswana", -22.3, 24.6, 4, 4, 400, 30, "def", 17],
  ["Lesotho", -29.6, 28.2, 2, 2, 350, 40, "def", 10],
  ["Gabon", -0.8, 11.6, 4, 4, 200, 80, "def", 9],
  ["Namibia", -22.9, 17.0, 6, 6, 300, 50, "def", 14],
  ["Equatorial Guinea", 1.5, 10.4, 2, 2, 400, 20, "def", 8],
  ["Mauritius", -20.3, 57.6, 1, 1, 400, 25, "def", 3],
  ["Eswatini", -26.5, 31.5, 1, 1, 350, 40, "def", 4],
  ["Djibouti", 11.8, 42.6, 2, 2, 300, 50, "def", 5],
  ["Comoros", -11.7, 43.3, 1, 1, 350, 30, "def", 3],
  ["Cabo Verde", 16.0, -24.0, 1, 1, 300, 40, "def", 2],
  ["Seychelles", -4.7, 55.5, 1, 1, 400, 20, "def", 2],
  ["São Tomé and Príncipe", 0.2, 6.6, 1, 1, 300, 40, "def", 2],
  ["Chad", 15.4, 18.7, 8, 8, 400, 20, "def", 23],
  ["Central African Republic", 6.6, 20.5, 6, 6, 350, 30, "def", 16],
  ["Congo", -0.2, 15.8, 6, 6, 200, 80, "def", 12],
  ["Guinea-Bissau", 11.8, -15.2, 2, 2, 350, 30, "def", 8],
  ["Libya", 26.3, 17.5, 8, 8, 500, 1, "def", 22],
  ["Gambia", 13.5, -15.3, 2, 2, 400, 20, "def", 6],
  ["Western Sahara", 24.2, -12.9, 4, 4, 500, 5, "def", 4],

  // Asia (48)
  ["China", 35.9, 104.2, 20, 20, 600, 25, "cn", 33],
  ["India", 20.6, 78.9, 15, 15, 450, 20, "in", 28],
  ["Indonesia", -0.8, 117.0, 15, 15, 400, 30, "def", 38],
  ["Japan", 36.2, 138.3, 6, 6, 450, 20, "jp", 47],
  ["Philippines", 12.9, 121.8, 6, 6, 350, 30, "def", 81],
  ["Vietnam", 14.1, 108.3, 8, 8, 400, 35, "def", 63],
  ["Thailand", 13.7, 101.0, 6, 6, 400, 15, "def", 77],
  ["Myanmar", 21.9, 95.8, 8, 8, 350, 40, "def", 15],
  ["South Korea", 35.9, 127.8, 4, 4, 500, 10, "def", 17],
  ["Malaysia", 4.2, 101.8, 6, 6, 400, 20, "def", 16],
  ["Bangladesh", 23.7, 90.4, 4, 4, 500, 10, "in", 8],
  ["Pakistan", 30.4, 69.3, 8, 8, 450, 20, "in", 6],
  ["Nepal", 28.4, 84.1, 4, 4, 100, 90, "in", 7],
  ["Sri Lanka", 7.9, 80.8, 3, 3, 300, 50, "in", 25],
  ["Cambodia", 12.6, 104.9, 4, 4, 350, 40, "def", 24],
  ["Laos", 18.2, 103.1, 4, 4, 200, 70, "def", 18],
  ["Mongolia", 46.9, 103.8, 10, 10, 500, 15, "def", 21],
  ["Bhutan", 27.5, 90.4, 2, 2, 100, 95, "in", 20],
  ["East Timor", -8.9, 125.7, 2, 2, 200, 70, "def", 13],
  ["Maldives", 1.9, 73.5, 1, 1, 400, 20, "in", 21],
  ["Brunei", 4.5, 114.7, 1, 1, 400, 15, "def", 4],
  ["Singapore", 1.3, 103.8, 1, 1, 400, 5, "def", 1],
  ["Afghanistan", 33.9, 67.7, 6, 8, 400, 30, "def", 34],
  ["Iran", 32.4, 54.0, 8, 8, 500, 5, "def", 31],
  ["Iraq", 33.0, 43.5, 6, 6, 600, 2, "def", 19],
  ["Saudi Arabia", 23.9, 45.1, 8, 8, 600, 1, "def", 13],
  ["Yemen", 15.6, 48.5, 6, 6, 500, 10, "def", 21],
  ["Syria", 34.8, 39.0, 4, 4, 500, 5, "def", 14],
  ["Jordan", 31.2, 36.7, 3, 3, 500, 10, "def", 12],
  ["United Arab Emirates", 23.9, 54.3, 3, 3, 600, 1, "def", 7],
  ["Oman", 20.6, 56.0, 4, 4, 500, 1, "def", 11],
  ["Qatar", 25.3, 51.2, 1, 1, 600, 1, "def", 8],
  ["Bahrain", 26.0, 50.5, 1, 1, 600, 1, "def", 4],
  ["Kuwait", 29.5, 47.5, 2, 2, 600, 1, "def", 6],
  ["Lebanon", 33.9, 35.8, 2, 2, 500, 5, "def", 8],
  ["Palestine", 31.9, 35.2, 1, 1, 400, 10, "def", 2],
  ["Israel", 31.0, 34.9, 2, 2, 500, 5, "def", 6],
  ["Kazakhstan", 48.2, 66.9, 15, 15, 450, 20, "def", 17],
  ["Uzbekistan", 41.8, 64.9, 6, 6, 500, 15, "def", 14],
  ["Turkmenistan", 38.9, 59.4, 6, 6, 550, 5, "def", 6],
  ["Kyrgyzstan", 41.5, 74.5, 4, 4, 200, 80, "def", 9],
  ["Tajikistan", 38.9, 70.6, 4, 4, 200, 80, "def", 5],
  ["Azerbaijan", 40.4, 47.8, 4, 4, 450, 15, "def", 14],
  ["Armenia", 40.1, 44.9, 3, 3, 400, 20, "def", 11],
  ["Georgia", 42.3, 43.3, 3, 3, 300, 60, "def", 12],
  ["Turkey", 39.0, 35.0, 8, 8, 450, 30, "def", 81],
  ["Cyprus", 35.1, 33.4, 1, 1, 400, 15, "def", 6],
  ["North Korea", 40.1, 127.0, 4, 4, 500, 10, "def", 13],
  ["Taiwan", 23.7, 121.0, 2, 2, 500, 10, "cn", 22],

  // Europe (44)
  ["Russia", 61.5, 40.5, 20, 30, 450, 20, "def", 85],
  ["Germany", 51.1, 10.4, 6, 6, 350, 45, "de", 16],
  ["France", 46.6, 2.2, 8, 8, 100, 80, "fr", 18],
  ["United Kingdom", 55.4, -3.4, 6, 6, 300, 40, "uk", 4],
  ["Italy", 41.9, 12.5, 6, 6, 350, 40, "it", 20],
  ["Spain", 40.2, -3.1, 6, 6, 300, 45, "es", 17],
  ["Ukraine", 49.0, 31.0, 6, 6, 400, 20, "def", 24],
  ["Poland", 52.1, 19.4, 4, 4, 450, 20, "def", 16],
  ["Romania", 45.9, 25.0, 4, 4, 400, 35, "def", 41],
  ["Netherlands", 52.1, 5.3, 2, 2, 350, 30, "uk", 12],
  ["Belgium", 50.5, 4.5, 2, 2, 300, 40, "fr", 10],
  ["Sweden", 60.1, 16.7, 8, 8, 50, 95, "def", 21],
  ["Czech Republic", 49.8, 15.5, 3, 3, 400, 15, "def", 14],
  ["Portugal", 39.6, -8.2, 4, 4, 250, 55, "es", 18],
  ["Greece", 39.1, 21.8, 4, 4, 350, 35, "def", 13],
  ["Hungary", 47.2, 19.5, 3, 3, 350, 25, "def", 19],
  ["Austria", 47.6, 13.3, 3, 3, 200, 75, "de", 9],
  ["Switzerland", 46.8, 7.8, 2, 2, 50, 95, "de", 26],
  ["Bulgaria", 42.7, 25.5, 3, 3, 400, 20, "def", 28],
  ["Denmark", 55.9, 9.9, 3, 3, 200, 65, "uk", 5],
  ["Finland", 62.0, 25.5, 6, 6, 100, 85, "def", 19],
  ["Slovakia", 48.7, 19.5, 2, 2, 350, 25, "def", 8],
  ["Norway", 64.5, 12.5, 8, 8, 30, 98, "def", 15],
  ["Ireland", 53.1, -8.2, 3, 3, 300, 40, "uk", 26],
  ["Croatia", 45.1, 15.5, 3, 3, 350, 40, "def", 21],
  ["Belarus", 53.5, 28.0, 4, 4, 400, 15, "def", 7],
  ["Lithuania", 55.1, 23.9, 3, 3, 350, 30, "def", 10],
  ["Serbia", 44.0, 20.9, 3, 3, 450, 25, "def", 29],
  ["Bosnia and Herzegovina", 43.9, 17.7, 3, 3, 400, 30, "def", 10],
  ["Albania", 41.1, 20.1, 2, 2, 150, 85, "def", 12],
  ["Moldova", 47.1, 28.5, 2, 2, 400, 20, "def", 37],
  ["North Macedonia", 41.6, 21.7, 2, 2, 400, 25, "def", 8],
  ["Slovenia", 46.1, 14.8, 1, 1, 300, 50, "def", 12],
  ["Latvia", 56.9, 24.6, 3, 3, 300, 45, "def", 119],
  ["Estonia", 58.6, 25.0, 3, 3, 400, 20, "def", 15],
  ["Montenegro", 42.7, 19.4, 2, 2, 350, 40, "def", 25],
  ["Luxembourg", 49.8, 6.1, 1, 1, 250, 50, "fr", 12],
  ["Malta", 35.9, 14.4, 0.5, 0.5, 400, 10, "def", 6],
  ["Iceland", 64.9, -18.6, 4, 4, 50, 99, "def", 8],
  ["Andorra", 42.5, 1.5, 0.5, 0.5, 300, 40, "es", 7],
  ["Monaco", 43.7, 7.4, 0.2, 0.2, 350, 30, "fr", 1],
  ["Liechtenstein", 47.1, 9.5, 0.5, 0.5, 150, 85, "de", 11],
  ["San Marino", 43.9, 12.4, 0.3, 0.3, 300, 40, "it", 9],
  ["Holy See", 41.9, 12.5, 0.1, 0.1, 350, 30, "it", 1],

  // North America (23)
  ["United States", 39.8, -98.6, 20, 25, 450, 20, "us", 50],
  ["Canada", 56.1, -106.3, 20, 25, 200, 65, "us", 13],
  ["Mexico", 23.6, -102.5, 10, 10, 450, 20, "es", 32],
  ["Guatemala", 15.8, -90.2, 3, 3, 350, 40, "es", 22],
  ["Cuba", 21.5, -79.0, 4, 4, 500, 10, "es", 16],
  ["Haiti", 19.0, -72.7, 2, 2, 400, 20, "def", 10],
  ["Dominican Republic", 19.0, -70.9, 2, 2, 400, 20, "es", 32],
  ["Honduras", 14.8, -86.9, 3, 3, 350, 40, "es", 18],
  ["Nicaragua", 12.9, -85.1, 3, 3, 300, 50, "es", 17],
  ["El Salvador", 13.8, -88.9, 2, 2, 350, 35, "es", 14],
  ["Costa Rica", 9.9, -84.0, 2, 2, 100, 95, "es", 7],
  ["Panama", 8.5, -80.1, 3, 3, 300, 50, "es", 10],
  ["Belize", 17.2, -88.5, 2, 2, 400, 25, "def", 6],
  ["Jamaica", 18.1, -77.3, 1, 1, 400, 20, "def", 14],
  ["Trinidad and Tobago", 10.5, -61.3, 1, 1, 500, 1, "def", 9],
  ["Bahamas", 25.0, -77.4, 3, 3, 400, 20, "def", 32],
  ["Barbados", 13.2, -59.5, 0.5, 0.5, 400, 20, "def", 11],
  ["Saint Lucia", 13.9, -61.0, 0.5, 0.5, 350, 30, "def", 11],
  ["Grenada", 12.1, -61.7, 0.3, 0.3, 350, 30, "def", 7],
  ["St. Vincent and the Grenadines", 13.0, -61.2, 0.5, 0.5, 350, 30, "def", 6],
  ["Antigua and Barbuda", 17.1, -61.8, 0.5, 0.5, 400, 20, "def", 8],
  ["Dominica", 15.4, -61.4, 0.3, 0.3, 300, 40, "def", 10],
  ["St. Kitts and Nevis", 17.3, -62.7, 0.3, 0.3, 400, 20, "def", 14],

  // South America (12)
  ["Brazil", -14.2, -53.0, 15, 15, 300, 60, "br", 27],
  ["Argentina", -38.4, -63.6, 12, 12, 400, 25, "es", 24],
  ["Colombia", 4.6, -74.3, 6, 6, 300, 50, "es", 32],
  ["Venezuela", 7.0, -65.5, 8, 8, 400, 40, "es", 23],
  ["Peru", -9.2, -74.5, 8, 8, 300, 50, "es", 26],
  ["Chile", -38.4, -71.5, 8, 8, 350, 40, "es", 16],
  ["Ecuador", -1.8, -78.8, 4, 4, 300, 60, "es", 24],
  ["Bolivia", -16.7, -64.8, 6, 6, 300, 50, "es", 9],
  ["Paraguay", -23.4, -58.4, 4, 4, 250, 60, "es", 17],
  ["Uruguay", -32.5, -55.8, 3, 3, 200, 80, "es", 19],
  ["Guyana", 4.9, -58.9, 3, 3, 300, 60, "def", 10],
  ["Suriname", 3.9, -56.0, 3, 3, 400, 30, "def", 10],
  ["French Guiana", 3.9, -53.0, 2, 2, 300, 50, "def", 2],

  // Oceania (14)
  ["Australia", -25.3, 133.8, 15, 15, 500, 25, "def", 8],
  ["New Zealand", -41.5, 172.6, 6, 6, 150, 80, "def", 16],
  ["Papua New Guinea", -6.3, 143.3, 6, 6, 300, 50, "def", 22],
  ["Fiji", -17.7, 178.1, 3, 3, 350, 30, "def", 14],
  ["Solomon Islands", -9.3, 160.7, 4, 4, 350, 30, "def", 10],
  ["Vanuatu", -15.4, 166.9, 3, 3, 300, 40, "def", 6],
  ["Samoa", -13.9, -172.0, 1, 1, 300, 40, "def", 11],
  ["Kiribati", 1.5, 173.0, 2, 2, 300, 40, "def", 24],
  ["Micronesia", 6.9, 158.2, 2, 2, 350, 30, "def", 4],
  ["Tonga", -21.2, -175.2, 1, 1, 300, 40, "def", 5],
  ["Marshall Islands", 7.3, 171.4, 1, 1, 350, 30, "def", 34],
  ["Palau", 7.5, 134.5, 0.5, 0.5, 400, 20, "def", 16],
  ["Nauru", -0.5, 166.9, 0.3, 0.3, 400, 20, "def", 14],
  ["Tuvalu", -8.5, 179.1, 0.3, 0.3, 350, 30, "def", 8],
];

function generateStatesForCountry(entry) {
  const [name, lat, lng, spanLat, spanLng, intensity, renewable, style, numRegions] = entry;
  const states = [];
  
  // State/region name pools by style
  const DIV_NAMES = {
    us: { pre: ['North','South','East','West','Central','Upper','Lower','Mid','Coastal','Northern','Southern','Eastern','Western','Northeast','Northwest','Southeast','Southwest'], suf: [' Region',' District',' County',' Territory',' Valley',' Plains',' Plateau',' Hills',' Mountains',' Coast',' River',' Lake',' Island',' Peninsula',' Desert',' Basin',' Forest'] },
    uk: { pre: ['North','South','East','West','Central','Greater','Metropolitan','County','Royal','City','Borough','North East','North West','South East','South West','West Mid','East Mid'], suf: ['shire','land','ford','shire','shire','ford','shire'] },
    fr: { pre: ['Nord','Sud','Est','Ouest','Centre','Haut','Bas','Grand','Petit','Nord-Est','Nord-Ouest','Sud-Est','Sud-Ouest','Midi','Montagne','Côte','Vallée','Plaine','Plateau','Forêt','Île','Pays'], suf: [''] },
    de: { pre: ['Nord','Süd','Ost','West','Mittel','Ober','Unter','Vorder','Hinter','Alt','Neu','Groß','Klein','Hoch','Nieder','Ost-Nord','Ost-Süd','West-Nord','West-Süd','Oberland','Unterland','Mittelland'], suf: ['land','gau','mark','stein','burg','berg','wald','feld','au'] },
    it: { pre: ['Nord','Sud','Est','Ovest','Centro','Alta','Bassa','Grande','Piccola','Nord-Est','Nord-Ovest','Sud-Est','Sud-Ovest','Valle','Monte','Costa','Piano','Lago','Fiume','Collina','Montagna','Isola','Marina'], suf: ['ia','ana','ina','ona','ese','ense','ense','ese','ino','ano'] },
    es: { pre: ['Norte','Sur','Este','Oeste','Central','Alta','Baja','Grande','Pequeña','Nor-Este','Nor-Oeste','Sur-Este','Sur-Oeste','Valle','Monte','Costa','Llano','Sierra','Mar','Río','Lago','Isla','Península','Montaña','Selva','Pampa'], suf: [''] },
    br: { pre: ['Norte','Sul','Leste','Oeste','Central','Alta','Baixa','Grande','Noroeste','Nordeste','Sudoeste','Sudeste','Mata','Sertão','Agreste','Zona','Vale','Serra','Costa','Chapada','Pantanal','Campo','Ilha'], suf: [' do Norte',' do Sul',' do Leste',' do Oeste',' Central',' Oriental',' Ocidental',' Setentrional',' Meridional'] },
    in: { pre: ['North','South','East','West','Central','Upper','Lower','Coastal','Northern','Southern','Eastern','Western','Central','Hill','Desert','Forest','River','Mountain','Coastal'], suf: [' Pradesh',' Kshetra',' Vibhag',' Anchal',' Mandal',' Division',' Zone',' Valley',' Hills',' Coast',' Island'] },
    jp: { pre: ['Kita','Minami','Higashi','Nishi','Naka','Kami','Shimo','O','Ko','Shin','Hoku','Nan','Tō','Sai','Chū','Jō','Ge','Dai','Shō'], suf: ['-dō','-fu','-ken','-gun','-ku','-shi','-chō','-son','-mura'] },
    cn: { pre: ['Běi','Nán','Dōng','Xī','Zhōng','Shàng','Xià','Dà','Xīn','Huá','Dōng Běi','Xī Běi','Xī Nán','Dōng Nán','Yán Hǎi','Nèi Lù','Biān Jiāng'], suf: [' Shěng',' Zìzhìqū',' Dìqū',' Shì',' Méng'] },
    def: { pre: ['North','South','East','West','Central','Upper','Lower','Northern','Southern','Eastern','Western','Mid','Coastal','Interior','Highland','Lowland','River','Lake','Mountain','Valley','Forest','Desert','Island','Peninsula','Plain','Plateau','Hill'], suf: [' Region',' District',' Province',' Territory',' Zone',' County',' Area',' State',' Division',' Prefecture',' Sector',' Department'] },
  };

  const divs = DIV_NAMES[style] || DIV_NAMES.def;
  
  for (let i = 0; i < numRegions; i++) {
    const pre = divs.pre[i % divs.pre.length];
    const suf = divs.suf.length > 0 ? divs.suf[i % divs.suf.length] : '';
    // Distribute states across the country span
    const row = Math.floor(i / Math.ceil(Math.sqrt(numRegions)));
    const col = i % Math.ceil(Math.sqrt(numRegions));
    const totalRows = Math.ceil(numRegions / Math.ceil(Math.sqrt(numRegions)));
    const totalCols = Math.ceil(Math.sqrt(numRegions));
    const sLat = lat + (row / (totalRows - 1 || 1) - 0.5) * spanLat * 0.6;
    const sLng = lng + (col / (totalCols - 1 || 1) - 0.5) * spanLng * 0.6;
    const sSpanLat = Math.max(0.5, spanLat / totalRows * 0.8);
    const sSpanLng = Math.max(0.5, spanLng / totalCols * 0.8);
    
    const stateName = i === 0 ? 'Capital Region' : `${pre}${suf}`.trim();
    states.push({
      state: stateName,
      centroid: [
        Math.round(sLat * 10) / 10,
        Math.round(sLng * 10) / 10,
        Math.round(sSpanLat * 10) / 10,
        Math.round(sSpanLng * 10) / 10,
      ],
      extraCities: Math.max(2, Math.min(8, Math.floor(Math.abs(sSpanLat * sSpanLng) * 0.8) + 2)),
    });
  }
  
  return states;
}

// Build the full list
const existingMap = {};
for (const c of existing) {
  existingMap[c.country] = c;
}

const output = [];

for (const entry of ALL_COUNTRIES) {
  const [name, lat, lng, spanLat, spanLng, intensity, renewable, style, numRegions] = entry;
  
  if (existingMap[name]) {
    // Preserve existing detailed data, but normalize extraCities
    const ec = existingMap[name];
    for (const st of ec.states) {
      st.extraCities = Math.max(2, Math.min(8, Math.floor(Math.abs((st.centroid?.[2] || 1) * (st.centroid?.[3] || 1) * 0.8) + 2)));
    }
    output.push(ec);
    delete existingMap[name];
  } else {
    // Generate states algorithmically
    const states = generateStatesForCountry(entry);
    output.push({
      country: name,
      intensity,
      renewable,
      style,
      states,
    });
  }
}

// Add any remaining existing countries not in ALL_COUNTRIES
for (const name in existingMap) {
  output.push(existingMap[name]);
}

// Sort by country name
output.sort((a, b) => a.country.localeCompare(b.country));

const outPath = join(__dirname, 'countries-base.json');
writeFileSync(outPath, JSON.stringify(output, null, 1), 'utf-8');
console.log(`Wrote ${output.length} countries (${output.reduce((s, c) => s + c.states.length, 0)} total states) to ${outPath}`);

// Stats
const withSeeds = output.filter(c => c.states.some(s => s.seedCities && s.seedCities.length > 0));
console.log(`${output.length - withSeeds.length} countries use auto-generated states, ${withSeeds.length} have explicit seed data`);
