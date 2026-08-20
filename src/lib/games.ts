/**
 * Comprehensive Roblox Games Database and Resolution Engine
 * Allows entering:
 * 1. Game Name in Russian / English / Spanish (e.g., "Blox Fruits", "Блокс Фрутс", "DOORS", "Двери", "Adopt Me", "MM2")
 * 2. Roblox Game URL (e.g., https://www.roblox.com/games/2753915549/Blox-Fruits)
 * 3. Numeric Place ID (e.g., 2753915549)
 * 4. Any custom game title / text
 */

export interface RobloxGameInfo {
  gameId: string;
  title: string;
  category: string;
  aliases: string[];
  icon?: string;
}

export const ROBLOX_GAMES: RobloxGameInfo[] = [
  {
    gameId: '2753915549',
    title: 'Blox Fruits',
    category: 'Action / RPG',
    aliases: ['blox fruits', 'bloxfruits', 'блокс фрутс', 'блоксфрутс', 'фрукты', 'бф', 'bf'],
  },
  {
    gameId: '4924922222',
    title: 'Brookhaven RP',
    category: 'Roleplay',
    aliases: ['brookhaven', 'brookhaven rp', 'брукхейвен', 'брукхевен', 'брук', 'город'],
  },
  {
    gameId: '6516141723',
    title: 'DOORS',
    category: 'Horror',
    aliases: ['doors', 'doors floor 2', 'двери', 'дорс', 'дверь'],
  },
  {
    gameId: '142823291',
    title: 'Murder Mystery 2 (MM2)',
    category: 'Mystery / Survival',
    aliases: ['murder mystery 2', 'mm2', 'мм2', 'мардер мистери', 'мардер', 'убийца'],
  },
  {
    gameId: '920587237',
    title: 'Adopt Me!',
    category: 'Simulation / Pets',
    aliases: ['adopt me', 'adoptme', 'адопт ми', 'адоптми', 'питомцы', 'адопт'],
  },
  {
    gameId: '17625359962',
    title: 'RIVALS (FPS)',
    category: 'Shooter',
    aliases: ['rivals', 'rivals fps', 'ривалс', 'шутер', 'райвалс'],
  },
  {
    gameId: '6872265039',
    title: 'BedWars',
    category: 'PVP / Strategy',
    aliases: ['bedwars', 'bed wars', 'бедварс', 'бед варс', 'кровати'],
  },
  {
    gameId: '3260590327',
    title: 'Tower Defense Simulator',
    category: 'Strategy / Tower Defense',
    aliases: ['tower defense simulator', 'tds', 'тдс', 'тауэр дефенс', 'башни'],
  },
  {
    gameId: '286090068',
    title: 'Arsenal',
    category: 'Shooter',
    aliases: ['arsenal', 'арсенал', 'шутер арсенал'],
  },
  {
    gameId: '13772394625',
    title: 'Blade Ball',
    category: 'PVP / Minigame',
    aliases: ['blade ball', 'bladeball', 'блейд бол', 'блейдбол', 'мяч'],
  },
  {
    gameId: '8737899170',
    title: 'Pet Simulator 99',
    category: 'Simulation',
    aliases: ['pet simulator 99', 'ps99', 'пс99', 'пет симулятор', 'пет сим', 'pet sim'],
  },
  {
    gameId: '15101393044',
    title: 'Dress To Impress (DTI)',
    category: 'Fashion',
    aliases: ['dress to impress', 'dti', 'дти', 'дресс ту импресс', 'мода', 'одежда'],
  },
  {
    gameId: '16732694052',
    title: 'Fisch',
    category: 'Fishing / Adventure',
    aliases: ['fisch', 'fish', 'фиш', 'рыбалка', 'фишинг'],
  },
  {
    gameId: '10449761463',
    title: 'The Strongest Battlegrounds',
    category: 'Anime / Fighting',
    aliases: ['the strongest battlegrounds', 'tsb', 'тсб', 'сильнейшие битвы', 'баттлграундс'],
  },
  {
    gameId: '606849621',
    title: 'Jailbreak',
    category: 'Action / Heist',
    aliases: ['jailbreak', 'jail break', 'джейлбрейк', 'джейл', 'тюрьма', 'побег'],
  },
  {
    gameId: '2788229376',
    title: 'Da Hood',
    category: 'Crime / Roleplay',
    aliases: ['da hood', 'dahood', 'да худ', 'дахуд', 'район'],
  },
  {
    gameId: '6403373529',
    title: 'Slap Battles',
    category: 'Fighting / Fun',
    aliases: ['slap battles', 'слап батлс', 'слэп батлс', 'пощечины', 'ладошки'],
  },
  {
    gameId: '4623386862',
    title: 'Piggy',
    category: 'Survival / Horror',
    aliases: ['piggy', 'пигги', 'свинка'],
  },
  {
    gameId: '4111023553',
    title: 'Deepwoken',
    category: 'Hardcore RPG',
    aliases: ['deepwoken', 'дипвокен', 'дип'],
  },
  {
    gameId: '15552355208',
    title: "Sol's RNG",
    category: 'Luck / Simulation',
    aliases: ["sol's rng", 'sols rng', 'солс рнг', 'рнг', 'rng'],
  },
  {
    gameId: '9872472334',
    title: 'Evade',
    category: 'Survival / Running',
    aliases: ['evade', 'эвейд', 'убегай', 'побег от некстботов', 'nextbot'],
  },
  {
    gameId: '189707',
    title: 'Natural Disaster Survival',
    category: 'Classic Survival',
    aliases: ['natural disaster survival', 'nds', 'катастрофы', 'стихийные бедствия', 'выживание'],
  },
];

/**
 * Normalizes input string (removes excess punctuation, lowercases)
 */
function cleanQuery(query: string): string {
  return query
    .toLowerCase()
    .trim()
    .replace(/[!?,._\-\/\\#@$%^&*()+=\[\]{}|:;<>~`'"]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Resolves any user input into a recognized game or consistent game ID / title
 */
export function resolveGameInput(input: string): {
  gameId: string;
  displayTitle: string;
  isKnown: boolean;
  category?: string;
} {
  const raw = input.trim();
  if (!raw) {
    return { gameId: '', displayTitle: '', isKnown: false };
  }

  // 1. Check for full Roblox URL: e.g. https://www.roblox.com/games/2753915549/Blox-Fruits
  const urlMatch = raw.match(/games\/(\d+)(?:\/([a-zA-Z0-9_\-]+))?/i);
  if (urlMatch && urlMatch[1]) {
    const extractedId = urlMatch[1];
    const known = ROBLOX_GAMES.find((g) => g.gameId === extractedId);
    if (known) {
      return { gameId: known.gameId, displayTitle: known.title, isKnown: true, category: known.category };
    }
    const urlTitle = urlMatch[2] ? urlMatch[2].replace(/[-_]/g, ' ') : `Roblox #${extractedId}`;
    return { gameId: extractedId, displayTitle: urlTitle, isKnown: false };
  }

  // 2. Check if input is purely a numeric Place ID
  if (/^\d{5,15}$/.test(raw)) {
    const known = ROBLOX_GAMES.find((g) => g.gameId === raw);
    if (known) {
      return { gameId: known.gameId, displayTitle: known.title, isKnown: true, category: known.category };
    }
    return { gameId: raw, displayTitle: `Roblox #${raw}`, isKnown: false };
  }

  // 3. Search known games by exact or fuzzy alias match
  const q = cleanQuery(raw);
  for (const game of ROBLOX_GAMES) {
    const titleClean = cleanQuery(game.title);
    if (titleClean === q || game.aliases.some((a) => cleanQuery(a) === q)) {
      return { gameId: game.gameId, displayTitle: game.title, isKnown: true, category: game.category };
    }
  }

  // Partial / Substring alias match
  for (const game of ROBLOX_GAMES) {
    const titleClean = cleanQuery(game.title);
    if (
      titleClean.includes(q) ||
      q.includes(titleClean) ||
      game.aliases.some((a) => cleanQuery(a).includes(q) || q.includes(cleanQuery(a)))
    ) {
      return { gameId: game.gameId, displayTitle: game.title, isKnown: true, category: game.category };
    }
  }

  // 4. Custom Game Name entered by user (e.g. "My Obby", "Паркур")
  // Generate a clean, unified ID slug so all users typing the same custom name join the same room
  const normalizedSlug = raw
    .toLowerCase()
    .trim()
    .replace(/[\s\/\\]+/g, '_')
    .replace(/[^\p{L}\p{N}_\-\.]/gu, '');

  const customId = normalizedSlug.length > 0 ? normalizedSlug : `custom_${Math.abs(hashString(raw))}`;

  return {
    gameId: customId,
    displayTitle: raw,
    isKnown: false,
  };
}

/**
 * Autocomplete suggestions for user input
 */
export function getGameSuggestions(query: string, limit = 6): RobloxGameInfo[] {
  const q = cleanQuery(query);
  if (!q) {
    return ROBLOX_GAMES.slice(0, limit);
  }

  // Exact starts-with or alias starts-with
  const prioritized: RobloxGameInfo[] = [];
  const secondary: RobloxGameInfo[] = [];

  for (const game of ROBLOX_GAMES) {
    const titleClean = cleanQuery(game.title);
    const matchesId = game.gameId.startsWith(query.trim());
    const matchesAliasDirect = game.aliases.some((a) => cleanQuery(a).startsWith(q));

    if (titleClean.startsWith(q) || matchesAliasDirect || matchesId) {
      prioritized.push(game);
    } else if (titleClean.includes(q) || game.aliases.some((a) => cleanQuery(a).includes(q))) {
      secondary.push(game);
    }
  }

  return [...prioritized, ...secondary].slice(0, limit);
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
