/**
 * Génère la correspondance pays → continent pour les deux applications.
 *
 * Source : GeoNames `countryInfo.txt` (licence CC BY 4.0), le même référentiel
 * que celui utilisé par ROR pour localiser les établissements. Cela garantit une
 * seule définition des continents (AF, AN, AS, EU, NA, OC, SA).
 *
 * Usage : node scripts/gen-continents.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = '.dev/geo/countryInfo.txt';

const NAMES = {
  AF: 'Afrique',
  AN: 'Antarctique',
  AS: 'Asie',
  EU: 'Europe',
  NA: 'Amérique du Nord',
  OC: 'Océanie',
  SA: 'Amérique du Sud',
};

const ORDER = ['AF', 'NA', 'SA', 'AS', 'EU', 'OC', 'AN'];

const raw = await readFile(SOURCE, 'utf8');

const map = {};

for (const line of raw.split('\n')) {
  if (!line || line.startsWith('#')) continue;

  const columns = line.split('\t');
  const iso = (columns[0] ?? '').trim().toUpperCase();
  const continent = (columns[8] ?? '').trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(iso) || !NAMES[continent]) continue;

  map[iso] = continent;
}

const codes = Object.keys(map).sort();

console.log(`${codes.length} pays/territoires cartographiés`);

// ── PHP ──────────────────────────────────────────────────────────────────────
const phpEntries = codes.map((code) => `        '${code}' => '${map[code]}',`).join('\n');
const phpNames = ORDER.map((code) => `        '${code}' => '${NAMES[code]}',`).join('\n');

const php = `<?php

declare(strict_types=1);

namespace App\\Support;

/**
 * Correspondance pays → continent.
 *
 * Fichier **généré** par scripts/gen-continents.mjs à partir de GeoNames
 * \`countryInfo.txt\` (CC BY 4.0), la source utilisée par ROR pour localiser les
 * établissements. Ne pas éditer à la main.
 *
 * Codes : AF, AN, AS, EU, NA, OC, SA.
 */
final class Continents
{
    /** Libellé français de chaque continent. */
    public const NAMES = [
${phpNames}
    ];

    /** Ordre d'affichage dans l'interface. */
    public const ORDER = ['AF', 'NA', 'SA', 'AS', 'EU', 'OC', 'AN'];

    /** @var array<string, string> */
    private const BY_COUNTRY = [
${phpEntries}
    ];

    /** Continent d'un code pays ISO, ou null s'il est inconnu. */
    public static function forCountry(?string $code): ?string
    {
        if ($code === null || $code === '') {
            return null;
        }

        return self::BY_COUNTRY[mb_strtoupper($code)] ?? null;
    }

    public static function code(string $continent): ?string
    {
        $continent = mb_strtoupper($continent);

        return in_array($continent, self::ORDER, true) ? $continent : null;
    }

    public static function name(string $continent): ?string
    {
        return self::NAMES[mb_strtoupper($continent)] ?? null;
    }

    /** @return list<string> */
    public static function countriesIn(string $continent): array
    {
        $continent = mb_strtoupper($continent);
        $countries = [];

        foreach (self::BY_COUNTRY as $country => $value) {
            if ($value === $continent) {
                $countries[] = $country;
            }
        }

        return $countries;
    }
}
`;

// ── TypeScript ───────────────────────────────────────────────────────────────
const tsEntries = codes.map((code) => `  ${code}: "${map[code]}",`).join('\n');

const ts = `/**
 * Continents et correspondance pays → continent.
 *
 * Fichier **généré** par scripts/gen-continents.mjs à partir de GeoNames
 * \`countryInfo.txt\` (CC BY 4.0). Ne pas éditer à la main : il doit rester
 * identique au fichier PHP \`app/Support/Continents.php\`.
 */

export type ContinentCode = "AF" | "AN" | "AS" | "EU" | "NA" | "OC" | "SA";

export interface Continent {
  code: ContinentCode;
  name: string;
}

export const CONTINENTS: Continent[] = [
${ORDER.map((code) => `  { code: "${code}", name: "${NAMES[code]}" },`).join('\n')}
];

export const COUNTRY_CONTINENT: Record<string, ContinentCode> = {
${tsEntries}
};

export function continentOf(code?: string | null): ContinentCode | null {
  if (!code) return null;

  return COUNTRY_CONTINENT[code.trim().toUpperCase()] ?? null;
}

/**
 * Nom du continent **d'un pays**.
 *
 * Attention : ne pas l'appeler avec un code de continent — « AF » est aussi le
 * code de l'Afghanistan. Pour un code de continent, chercher dans CONTINENTS.
 */
export function continentNameOfCountry(code?: string | null): string | null {
  const continent = continentOf(code);

  return continent ? CONTINENTS.find((c) => c.code === continent)?.name ?? null : null;
}

export function isKnownContinent(value?: string | null): value is ContinentCode {
  return Boolean(value) && CONTINENTS.some((c) => c.code === value);
}
`;

await writeFile('backend/app/Support/Continents.php', php, 'utf8');
await writeFile('src/lib/continents.ts', ts, 'utf8');

console.log('écrit backend/app/Support/Continents.php et src/lib/continents.ts');
