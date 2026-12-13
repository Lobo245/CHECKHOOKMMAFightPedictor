import { DivisionRankStatus, WeightClass } from '../types/mma';
import { normalizeFighterNameKey } from './fullUfcRoster';

export interface UfcOfficialRankingEntry {
  name: string;
  weightClass: WeightClass;
  divisionStatus: DivisionRankStatus;
  belt: boolean;
  rankOrder: number; // 0 = Champion (C), 1..15 = #1..#15
  p4pRank?: string;
  p4pRankNum?: number; // 1..15 if ranked in P4P, undefined if unranked
  secondaryMetaRanking?: {
    weightClass: WeightClass;
    divisionStatus: DivisionRankStatus;
  };
}

/**
 * Last Published Traditional UFC Pound-for-Pound Top 15 Rankings (Men's & Women's)
 * Note: The Meta ranking system applies only to individual weight divisions and has no official Meta P4P list.
 * Sourced from: https://www.ufc.com/rankings
 */
export const UFC_MENS_P4P_RANKINGS: { rank: number; name: string }[] = [
  { rank: 1, name: 'Islam Makhachev' },
  { rank: 2, name: 'Alexander Volkanovski' },
  { rank: 3, name: 'Petr Yan' },
  { rank: 4, name: 'Justin Gaethje' },
  { rank: 5, name: 'Ilia Topuria' },
  { rank: 6, name: 'Joshua Van' },
  { rank: 7, name: 'Sean Strickland' },
  { rank: 8, name: 'Ciryl Gane' },
  { rank: 9, name: 'Tom Aspinall' },
  { rank: 10, name: 'Merab Dvalishvili' },
  { rank: 11, name: 'Alex Pereira' },
  { rank: 12, name: 'Khamzat Chimaev' },
  { rank: 13, name: 'Arman Tsarukyan' },
  { rank: 14, name: 'Alexandre Pantoja' },
  { rank: 15, name: 'Carlos Ulberg' },
];

export const UFC_WOMENS_P4P_RANKINGS: { rank: number; name: string }[] = [
  { rank: 1, name: 'Valentina Shevchenko' },
  { rank: 2, name: 'Kayla Harrison' },
  { rank: 3, name: 'Zhang Weili' },
  { rank: 4, name: 'Natalia Silva' },
  { rank: 5, name: 'Mackenzie Dern' },
  { rank: 6, name: 'Alexa Grasso' },
  { rank: 7, name: 'Manon Fiorot' },
  { rank: 8, name: 'Tatiana Suarez' },
  { rank: 9, name: 'Jasmine Jasudavicius' },
  { rank: 10, name: 'Erin Blanchfield' },
  { rank: 11, name: 'Julianna Peña' },
  { rank: 12, name: 'Virna Jandiroba' },
  { rank: 13, name: 'Rose Namajunas' },
  { rank: 14, name: 'Raquel Pennington' },
  { rank: 15, name: 'Denise Gomes' },
];

/**
 * Current UFC Meta Division Rankings (Champion + #1 through #15)
 * Includes all 8 Men's Meta Divisions and 3 Women's Meta Divisions.
 */
export const UFC_DIVISION_RANKINGS: Record<
  WeightClass,
  { champion?: string; ranked: { rank: number; name: string }[] }
> = {
  'Flyweight (125 lbs)': {
    champion: 'Joshua Van',
    ranked: [
      { rank: 1, name: 'Manel Kape' },
      { rank: 2, name: 'Alexandre Pantoja' },
      { rank: 3, name: 'Brandon Royval' },
      { rank: 4, name: 'Tatsuro Taira' },
      { rank: 5, name: "Lone'er Kavanagh" },
      { rank: 6, name: 'Kyoji Horiguchi' },
      { rank: 7, name: 'Amir Albazi' },
      { rank: 8, name: 'Asu Almabayev' },
      { rank: 9, name: 'Brandon Moreno' },
      { rank: 10, name: 'Ramazan Temirov' },
      { rank: 11, name: 'Sumudaerji' },
      { rank: 12, name: 'Mitch Raposo' },
      { rank: 13, name: 'Imanol Rodriguez' },
      { rank: 14, name: 'Jafel Filho' },
      { rank: 15, name: 'Rei Tsuruya' },
    ],
  },
  'Bantamweight (135 lbs)': {
    champion: 'Petr Yan',
    ranked: [
      { rank: 1, name: 'Merab Dvalishvili' },
      { rank: 2, name: 'Song Yadong' },
      { rank: 3, name: "Sean O'Malley" },
      { rank: 4, name: 'Mario Bautista' },
      { rank: 5, name: 'Umar Nurmagomedov' },
      { rank: 6, name: 'Cory Sandhagen' },
      { rank: 7, name: 'David Martinez' },
      { rank: 8, name: 'Raul Rosas Jr.' },
      { rank: 9, name: 'Marcus McGhee' },
      { rank: 10, name: 'Payton Talbott' },
      { rank: 11, name: 'Montel Jackson' },
      { rank: 12, name: 'Aiemann Zahabi' },
      { rank: 13, name: 'Bryce Mitchell' },
      { rank: 14, name: 'Marlon Vera' },
      { rank: 15, name: 'Pavel Andrusca' },
    ],
  },
  'Featherweight (145 lbs)': {
    champion: 'Alexander Volkanovski',
    ranked: [
      { rank: 1, name: 'Movsar Evloev' },
      { rank: 2, name: 'Diego Lopes' },
      { rank: 3, name: 'Kevin Vallejos' },
      { rank: 4, name: 'Lerone Murphy' },
      { rank: 5, name: 'Jean Silva' },
      { rank: 6, name: 'Aljamain Sterling' },
      { rank: 7, name: 'Arnold Allen' },
      { rank: 8, name: 'Pat Sabatini' },
      { rank: 9, name: 'Youssef Zalal' },
      { rank: 10, name: 'Aaron Pico' },
      { rank: 11, name: 'Joanderson Brito' },
      { rank: 12, name: 'Steve Garcia' },
      { rank: 13, name: 'Jamall Emmers' },
      { rank: 14, name: 'Patrício Pitbull' },
      { rank: 15, name: 'Nathaniel Wood' },
    ],
  },
  'Lightweight (155 lbs)': {
    champion: 'Justin Gaethje',
    ranked: [
      { rank: 1, name: 'Ilia Topuria' },
      { rank: 2, name: 'Arman Tsarukyan' },
      { rank: 3, name: 'Charles Oliveira' },
      { rank: 4, name: 'Max Holloway' },
      { rank: 5, name: 'Paddy Pimblett' },
      { rank: 6, name: 'Quillan Salkilld' },
      { rank: 7, name: 'Tom Nolan' },
      { rank: 8, name: 'Benoît Saint Denis' },
      { rank: 9, name: 'Mateusz Gamrot' },
      { rank: 10, name: 'Maurício Ruffy' },
      { rank: 11, name: 'Grant Dawson' },
      { rank: 12, name: 'Tofiq Musayev' },
      { rank: 13, name: 'Rafael Fiziev' },
      { rank: 14, name: 'Renato Moicano' },
      { rank: 15, name: 'Esteban Ribovics' },
    ],
  },
  'Welterweight (170 lbs)': {
    champion: 'Islam Makhachev',
    ranked: [
      { rank: 1, name: 'Carlos Prates' },
      { rank: 2, name: 'Ian Machado Garry' },
      { rank: 3, name: 'Michael Morales' },
      { rank: 4, name: 'Jack Della Maddalena' },
      { rank: 5, name: 'Sean Brady' },
      { rank: 6, name: 'Gabriel Bonfim' },
      { rank: 7, name: 'Belal Muhammad' },
      { rank: 8, name: 'Mike Malott' },
      { rank: 9, name: 'Kevin Holland' },
      { rank: 10, name: 'Uroš Medić' },
      { rank: 11, name: 'Leon Edwards' },
      { rank: 12, name: 'Kamaru Usman' },
      { rank: 13, name: 'Joaquin Buckley' },
      { rank: 14, name: 'Jacobe Smith' },
      { rank: 15, name: 'Yaroslav Amosov' },
    ],
  },
  'Middleweight (185 lbs)': {
    champion: 'Sean Strickland',
    ranked: [
      { rank: 1, name: 'Khamzat Chimaev' },
      { rank: 2, name: 'Dricus du Plessis' },
      { rank: 3, name: 'Nassourdine Imavov' },
      { rank: 4, name: 'Brendan Allen' },
      { rank: 5, name: 'Caio Borralho' },
      { rank: 6, name: 'Joe Pyfer' },
      { rank: 7, name: 'Gregory Rodrigues' },
      { rank: 8, name: 'Anthony Hernandez' },
      { rank: 9, name: 'Ikram Aliskerov' },
      { rank: 10, name: 'Roman Kopylov' },
      { rank: 11, name: 'Abus Magomedov' },
      { rank: 12, name: 'Christian Leroy Duncan' },
      { rank: 13, name: 'Bo Nickal' },
      { rank: 14, name: 'Israel Adesanya' },
      { rank: 15, name: 'Sharabutdin Magomedov' },
    ],
  },
  'Light Heavyweight (205 lbs)': {
    champion: 'Carlos Ulberg',
    ranked: [
      { rank: 1, name: 'Alex Pereira' },
      { rank: 2, name: 'Magomed Ankalaev' },
      { rank: 3, name: 'Navajo Stirling' },
      { rank: 4, name: 'Jiří Procházka' },
      { rank: 5, name: 'Paulo Costa' },
      { rank: 6, name: 'Dominick Reyes' },
      { rank: 7, name: 'Khalil Rountree Jr.' },
      { rank: 8, name: 'Reinier de Ridder' },
      { rank: 9, name: 'Alonzo Menifield' },
      { rank: 10, name: 'Bogdan Guskov' },
      { rank: 11, name: 'Robert Whittaker' },
      { rank: 12, name: 'Muhammad Saidov' },
      { rank: 13, name: 'Abdul-Rakhman Yakhyaev' },
      { rank: 14, name: 'Azamat Murzakanov' },
      { rank: 15, name: 'Modestas Bukauskas' },
    ],
  },
  'Heavyweight (265 lbs)': {
    champion: 'Ciryl Gane',
    ranked: [
      { rank: 1, name: 'Tom Aspinall' },
      { rank: 2, name: 'Alexander Volkov' },
      { rank: 3, name: 'Alex Pereira' },
      { rank: 4, name: 'Sergei Pavlovich' },
      { rank: 5, name: 'Josh Hokit' },
      { rank: 6, name: 'Rizvan Kuniev' },
      { rank: 7, name: 'Curtis Blaydes' },
      { rank: 8, name: 'Johnny Walker' },
      { rank: 9, name: 'Vitor Petrino' },
      { rank: 10, name: 'Mario Pinto' },
      { rank: 11, name: 'Valter Walker' },
      { rank: 12, name: 'Waldo Cortes-Acosta' },
      { rank: 13, name: 'Brando Pericic' },
      { rank: 14, name: 'Serghei Spivac' },
      { rank: 15, name: 'Tallison Teixeira' },
    ],
  },
  "Women's Strawweight (115 lbs)": {
    champion: 'Mackenzie Dern',
    ranked: [
      { rank: 1, name: 'Tatiana Suarez' },
      { rank: 2, name: 'Zhang Weili' },
      { rank: 3, name: 'Virna Jandiroba' },
      { rank: 4, name: 'Denise Gomes' },
      { rank: 5, name: 'Gillian Robertson' },
      { rank: 6, name: 'Fatima Klein' },
      { rank: 7, name: 'Piera Rodriguez' },
      { rank: 8, name: 'Iasmin Lucindo' },
      { rank: 9, name: 'Alexia Thainara' },
      { rank: 10, name: 'Loopy Godinez' },
      { rank: 11, name: 'Mizuki Inoue' },
      { rank: 12, name: 'Yan Xiaonan' },
      { rank: 13, name: 'Tabatha Ricci' },
      { rank: 14, name: 'Amanda Lemos' },
      { rank: 15, name: 'Sam Hughes' },
    ],
  },
  "Women's Flyweight (125 lbs)": {
    champion: 'Natália Silva',
    ranked: [
      { rank: 1, name: 'Valentina Shevchenko' },
      { rank: 2, name: 'Alexa Grasso' },
      { rank: 3, name: 'Jasmine Jasudavicius' },
      { rank: 4, name: 'Manon Fiorot' },
      { rank: 5, name: 'Erin Blanchfield' },
      { rank: 6, name: 'Zhang Weili' },
      { rank: 7, name: 'Rose Namajunas' },
      { rank: 8, name: 'Wang Cong' },
      { rank: 9, name: 'Maycee Barber' },
      { rank: 10, name: 'Tracy Cortez' },
      { rank: 11, name: "Casey O'Neill" },
      { rank: 12, name: 'Karine Silva' },
      { rank: 13, name: 'Miranda Maverick' },
      { rank: 14, name: 'Regina Tarín' },
      { rank: 15, name: 'Carli Judice' },
    ],
  },
  "Women's Bantamweight (135 lbs)": {
    champion: 'Kayla Harrison',
    ranked: [
      { rank: 1, name: 'Joselyne Edwards' },
      { rank: 2, name: 'Ailín Pérez' },
      { rank: 3, name: 'Luana Santos' },
      { rank: 4, name: 'Julianna Peña' },
      { rank: 5, name: 'Bia Mesquita' },
      { rank: 6, name: 'Jacqueline Cavalcanti' },
      { rank: 7, name: 'Michelle Montague' },
      { rank: 8, name: 'Yana Santos' },
      { rank: 9, name: 'Chelsea Chandler' },
      { rank: 10, name: 'Karol Rosa' },
      { rank: 11, name: 'Alice Pereira' },
      { rank: 12, name: 'Nora Cornolle' },
      { rank: 13, name: 'Melissa Croden' },
      { rank: 14, name: 'Nina Milosevic' },
      { rank: 15, name: 'Macy Chiasson' },
    ],
  },
  "Women's Featherweight (145 lbs)": {
    ranked: [],
  },
};

const NAME_SYNONYMS: Record<string, string[]> = {
  'patricio pitbull': ['patricio freire'],
  'loopy godinez': ['lupita godinez'],
  'mizuki': ['mizuki inoue'],
  'mizuki inoue': ['mizuki'],
  'fatima klein': ['fatima kline'],
  'fatima kline': ['fatima klein'],
  'waldo cortes acosta': ['waldo cortes-acosta', 'waldo cortesacosta'],
  'waldo cortesacosta': ['waldo cortes acosta', 'waldo cortes-acosta'],
  "lone'er kavanagh": ['loneer kavanagh'],
  'abus magomedov': ['abusupiyan magomedov'],
  'abusupiyan magomedov': ['abus magomedov'],
  'abdulrakhman yakhyaev': ['abdul rakhman yakhyaev'],
  'abdul rakhman yakhyaev': ['abdulrakhman yakhyaev'],
  'su mudaerji': ['sumudaerji'],
  'sumudaerji': ['su mudaerji'],
  'jiri prochazka': ['jiří procházka'],
  'jan blachowicz': ['jan błachowicz'],
  'benoit saint denis': ['benoît saint denis', 'benoit saint-denis'],
  'julianna pena': ['julianna peña'],
  'brando pericic': ['brando peričić'],
  'shavkat rakhmonov': ['shavkat rakhmanov'],
  'ailin perez': ['ailín pérez'],
  'aleksandar rakic': ['aleksandar rakić'],
  'joel alvarez': ['joel álvarez'],
  'dricus du plessis': ['dricus duplessis'],
  'shara magomedov': ['sharabutdin magomedov'],
  'sharabutdin magomedov': ['shara magomedov'],
  'jessica andrade': ['jéssica andrade'],
};

export const UFC_P4P_RANK_MAP = new Map<string, string>();
export const UFC_P4P_RANK_NUM_MAP = new Map<string, number>();

for (const item of UFC_MENS_P4P_RANKINGS) {
  const key = normalizeFighterNameKey(item.name);
  UFC_P4P_RANK_MAP.set(key, `#${item.rank} P4P`);
  UFC_P4P_RANK_NUM_MAP.set(key, item.rank);
  for (const syn of NAME_SYNONYMS[key] || []) {
    const synKey = normalizeFighterNameKey(syn);
    UFC_P4P_RANK_MAP.set(synKey, `#${item.rank} P4P`);
    UFC_P4P_RANK_NUM_MAP.set(synKey, item.rank);
  }
}
for (const item of UFC_WOMENS_P4P_RANKINGS) {
  const key = normalizeFighterNameKey(item.name);
  UFC_P4P_RANK_MAP.set(key, `#${item.rank} W-P4P`);
  UFC_P4P_RANK_NUM_MAP.set(key, item.rank);
  for (const syn of NAME_SYNONYMS[key] || []) {
    const synKey = normalizeFighterNameKey(syn);
    UFC_P4P_RANK_MAP.set(synKey, `#${item.rank} W-P4P`);
    UFC_P4P_RANK_NUM_MAP.set(synKey, item.rank);
  }
}

export const UFC_OFFICIAL_RANKINGS_MAP = new Map<string, UfcOfficialRankingEntry>();

for (const [wcStr, divData] of Object.entries(UFC_DIVISION_RANKINGS)) {
  const wc = wcStr as WeightClass;
  if (divData.champion) {
    const key = normalizeFighterNameKey(divData.champion);
    const entry: UfcOfficialRankingEntry = {
      name: divData.champion,
      weightClass: wc,
      divisionStatus: 'C',
      belt: true,
      rankOrder: 0,
      p4pRank: UFC_P4P_RANK_MAP.get(key),
      p4pRankNum: UFC_P4P_RANK_NUM_MAP.get(key),
    };
    UFC_OFFICIAL_RANKINGS_MAP.set(key, entry);
    for (const syn of NAME_SYNONYMS[key] || []) {
      UFC_OFFICIAL_RANKINGS_MAP.set(normalizeFighterNameKey(syn), entry);
    }
  }
  for (const r of divData.ranked) {
    const key = normalizeFighterNameKey(r.name);
    const status = `#${r.rank}` as DivisionRankStatus;
    const existing = UFC_OFFICIAL_RANKINGS_MAP.get(key);
    if (existing && existing.weightClass !== wc) {
      // Preserve higher primary Meta rank and attach secondary division Meta rank (e.g. Alex Pereira #1 LHW & #3 HW; Zhang Weili #2 WSW & #6 WFLW)
      if (r.rank < existing.rankOrder) {
        const updated: UfcOfficialRankingEntry = {
          name: r.name,
          weightClass: wc,
          divisionStatus: status,
          belt: false,
          rankOrder: r.rank,
          p4pRank: UFC_P4P_RANK_MAP.get(key),
          p4pRankNum: UFC_P4P_RANK_NUM_MAP.get(key),
          secondaryMetaRanking: {
            weightClass: existing.weightClass,
            divisionStatus: existing.divisionStatus,
          },
        };
        UFC_OFFICIAL_RANKINGS_MAP.set(key, updated);
        for (const syn of NAME_SYNONYMS[key] || []) {
          UFC_OFFICIAL_RANKINGS_MAP.set(normalizeFighterNameKey(syn), updated);
        }
      } else {
        existing.secondaryMetaRanking = {
          weightClass: wc,
          divisionStatus: status,
        };
      }
      continue;
    }
    const entry: UfcOfficialRankingEntry = {
      name: r.name,
      weightClass: wc,
      divisionStatus: status,
      belt: false,
      rankOrder: r.rank,
      p4pRank: UFC_P4P_RANK_MAP.get(key),
      p4pRankNum: UFC_P4P_RANK_NUM_MAP.get(key),
    };
    UFC_OFFICIAL_RANKINGS_MAP.set(key, entry);
    for (const syn of NAME_SYNONYMS[key] || []) {
      UFC_OFFICIAL_RANKINGS_MAP.set(normalizeFighterNameKey(syn), entry);
    }
  }
}

/**
 * Converts a Pound-for-Pound rank (1..15, where 1 is #1 P4P) into a 0..100 significance score.
 * The higher the P4P rank (closer to #1), the greater the significance the fighter has.
 * Returns 0 if the fighter is unranked in P4P (> 15 or <= 0).
 */
export function getP4pSignificanceScore(p4pRankNum?: number): number {
  if (!p4pRankNum || p4pRankNum < 1 || p4pRankNum > 15) return 0;
  const r = Math.round(p4pRankNum);
  const significanceTable: Record<number, number> = {
    1: 100,
    2: 93,
    3: 86,
    4: 79,
    5: 73,
    6: 67,
    7: 61,
    8: 55,
    9: 49,
    10: 43,
    11: 37,
    12: 31,
    13: 25,
    14: 19,
    15: 13,
  };
  return significanceTable[r] ?? 0;
}

export function getDivisionRankSortOrder(status?: DivisionRankStatus, belt?: boolean): number {
  if (belt || status === 'C') return 0;
  if (status && status.startsWith('#')) {
    const n = parseInt(status.slice(1), 10);
    if (!isNaN(n)) return n;
  }
  return 999;
}
