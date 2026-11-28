<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\VerificationStatus;
use App\Support\Ids;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Imports higher-education institutions from the ROR data dump.
 *
 * Source: Research Organization Registry (https://ror.org), data release v2.x,
 * licence CC0. Location data comes from GeoNames (CC BY 4.0).
 *
 * Guarantees:
 *  - idempotent: a registry entry is identified by its ROR id, so re-running
 *    updates nothing that already exists (unless --refresh);
 *  - non-destructive: institutions already curated in the platform keep their
 *    name, description, logo and programmes; they are only *linked* to their
 *    registry entry, matched on any known name variant (multilingual labels,
 *    aliases, acronym);
 *  - resumable: rows are inserted in chunks, and a dry run reports before writing.
 */
class ImportRorInstitutions extends Command
{
    protected $signature = 'goul:import-ror
                            {--file= : Chemin du CSV ROR (sinon .dev/ror/*.csv)}
                            {--country= : Limiter à un ou plusieurs codes ISO2, séparés par des virgules}
                            {--limit= : Nombre maximum d\'établissements retenus}
                            {--refresh : Met à jour les fiches déjà importées}
                            {--dry-run : Simule sans écrire}';

    protected $description = 'Importe les établissements d\'enseignement supérieur mondiaux depuis le référentiel ROR (CC0).';

    private const TYPE = 'ETABLISSEMENT_SUPERIEUR';

    private const SOURCE = 'ROR';

    private const CHUNK = 500;

    /** @var array<string, true> */
    private array $usedSlugs = [];

    /** @var array<string, string> normalized name => institution id (curated rows) */
    private array $curatedByKey = [];

    /** @var array<string, list<array{core: string, id: string}>> country => curated rows */
    private array $curatedByCountry = [];

    /** @var array<string, string> ror id => institution id */
    private array $importedByExternalId = [];

    public function handle(): int
    {
        $path = $this->resolveFile();

        if ($path === null) {
            $this->error('Aucun fichier ROR trouvé. Téléchargez le dump sur https://ror.org puis relancez avec --file=...');

            return self::FAILURE;
        }

        $countries = $this->option('country')
            ? array_map('strtoupper', array_map('trim', explode(',', (string) $this->option('country'))))
            : [];

        $limit = $this->option('limit') ? (int) $this->option('limit') : null;

        $this->info('Source : '.$path);
        if ($countries !== []) {
            $this->line('Pays ciblés : '.implode(', ', $countries));
        }

        $this->loadExisting();

        $handle = fopen($path, 'r');

        if ($handle === false) {
            $this->error('Fichier illisible.');

            return self::FAILURE;
        }

        $header = fgetcsv($handle, 0, ',', '"', '\\');
        $columns = array_flip($header ?? []);

        $required = ['id', 'names.types.ror_display', 'types', 'status', 'locations.geonames_details.country_code'];

        foreach ($required as $column) {
            if (! isset($columns[$column])) {
                fclose($handle);
                $this->error("Colonne manquante dans le CSV : {$column}");

                return self::FAILURE;
            }
        }

        $now = now();
        $buffer = [];
        $stats = ['read' => 0, 'education' => 0, 'inserted' => 0, 'linked' => 0, 'refreshed' => 0, 'skipped' => 0, 'no_country' => 0];
        $perCountry = [];
        $seen = 0;

        while (($row = fgetcsv($handle, 0, ',', '"', '\\')) !== false) {
            $stats['read']++;

            if (! $this->isHigherEducation($row[$columns['types']] ?? '')) {
                continue;
            }

            $stats['education']++;

            $country = strtoupper(trim((string) ($row[$columns['locations.geonames_details.country_code']] ?? '')));

            if (strlen($country) !== 2) {
                $stats['no_country']++;

                continue;
            }

            if ($countries !== [] && ! in_array($country, $countries, true)) {
                continue;
            }

            $rorId = trim((string) ($row[$columns['id']] ?? ''));
            $display = trim((string) ($row[$columns['names.types.ror_display']] ?? ''));

            if ($rorId === '' || $display === '') {
                continue;
            }

            // Already imported: nothing to do unless a refresh was requested.
            if (isset($this->importedByExternalId[$rorId])) {
                if ($this->option('refresh')) {
                    $this->refreshExisting($this->importedByExternalId[$rorId], $row, $columns);
                    $stats['refreshed']++;
                } else {
                    $stats['skipped']++;
                }

                continue;
            }

            $names = $this->collectNames($row, $columns);
            $curatedId = $this->matchCurated($names, $country);

            if ($curatedId !== null) {
                $this->linkCurated($curatedId, $rorId, $row, $columns, $names);
                $stats['linked']++;

                continue;
            }

            $buffer[] = [
                'id' => Ids::make(),
                'name' => mb_substr($display, 0, 200),
                'acronym' => $this->firstAcronym($names),
                'slug' => $this->uniqueSlug($display, $country),
                'externalId' => $rorId,
                'externalSource' => self::SOURCE,
                'description' => null,
                'longDescription' => null,
                'type' => self::TYPE,
                'foundedYear' => $this->intOrNull($row[$columns['established'] ?? -1] ?? null),
                'address' => null,
                'city' => $this->shortText($row[$columns['locations.geonames_details.name'] ?? -1] ?? null, 120),
                'country' => $country,
                'countryName' => $this->shortText($row[$columns['locations.geonames_details.country_name'] ?? -1] ?? null, 120),
                'continent' => \App\Support\Continents::forCountry($country),
                'latitude' => $this->decimalOrNull($row[$columns['locations.geonames_details.lat'] ?? -1] ?? null),
                'longitude' => $this->decimalOrNull($row[$columns['locations.geonames_details.lng'] ?? -1] ?? null),
                'aliases' => $names['aliases'] === [] ? null : json_encode($names['aliases'], JSON_UNESCAPED_UNICODE),
                'searchText' => \App\Support\SearchText::build([
                    $display,
                    $this->firstAcronym($names),
                    $row[$columns['locations.geonames_details.name'] ?? -1] ?? null,
                    $row[$columns['locations.geonames_details.country_name'] ?? -1] ?? null,
                    implode(' ', $names['aliases']),
                ]),
                'phone' => null,
                'email' => null,
                'website' => $this->shortText($row[$columns['links.type.website'] ?? -1] ?? null, 300),
                'socialLinks' => null,
                'programs' => null,
                'domains' => null,
                'verificationStatus' => VerificationStatus::UNVERIFIED->value,
                'isActive' => true,
                'categoryId' => null,
                'subscriberCount' => 0,
                'createdAt' => $now,
                'updatedAt' => $now,
            ];

            $perCountry[$country] = ($perCountry[$country] ?? 0) + 1;
            $seen++;

            if ($seen >= $limit && $limit !== null) {
                break;
            }

            if (count($buffer) >= self::CHUNK) {
                $stats['inserted'] += $this->flush($buffer);
            }
        }

        fclose($handle);

        if ($buffer !== []) {
            $stats['inserted'] += $this->flush($buffer);
        }

        $this->newLine();
        $this->table(['Indicateur', 'Valeur'], [
            ['Lignes lues', number_format($stats['read'], 0, ',', ' ')],
            ['Établissements d\'enseignement supérieur', number_format($stats['education'], 0, ',', ' ')],
            ['Sans pays (ignorés)', number_format($stats['no_country'], 0, ',', ' ')],
            ['Déjà présents (ignorés)', number_format($stats['skipped'], 0, ',', ' ')],
            ['Rattachés à une fiche existante', number_format($stats['linked'], 0, ',', ' ')],
            ['Mis à jour', number_format($stats['refreshed'], 0, ',', ' ')],
            ['Nouveaux établissements', number_format($stats['inserted'], 0, ',', ' ')],
        ]);

        if ($perCountry !== []) {
            arsort($perCountry);
            $this->line('Répartition (pays les plus représentés) : '.collect($perCountry)
                ->take(10)
                ->map(fn ($count, $code) => "{$code} {$count}")
                ->implode(' · '));
        }

        $this->info($this->option('dry-run')
            ? 'Mode --dry-run : aucune écriture effectuée.'
            : 'Import terminé.');

        // Bulk inserts bypass Eloquent events: refresh the cached aggregations.
        \Illuminate\Support\Facades\Cache::forget('institutions:facets');

        return self::SUCCESS;
    }

    // ── Internals ───────────────────────────────────────────────────────────

    private function resolveFile(): ?string
    {
        if ($file = $this->option('file')) {
            return is_file($file) ? $file : null;
        }

        $candidates = glob(base_path('../.dev/ror/*.csv')) ?: [];
        $candidates = array_merge($candidates, glob(base_path('database/legacy/ror*.csv')) ?: []);

        return $candidates[0] ?? null;
    }

    private function loadExisting(): void
    {
        DB::table('institutions')->select('id', 'slug', 'name', 'country', 'externalId')
            ->orderBy('createdAt')
            ->chunk(2000, function ($rows) {
                foreach ($rows as $row) {
                    $this->usedSlugs[$row->slug] = true;

                    if ($row->externalId !== null) {
                        $this->importedByExternalId[$row->externalId] = $row->id;
                    } else {
                        // Curated institution: index every variant we can build.
                        // Names carry decorative suffixes ("Université de Lomé (UL)"),
                        // hence both the full and the "core" form.
                        $full = $this->normalize($row->name);
                        $core = $this->normalizeCore($row->name);

                        $this->curatedByKey[$full.'|'.$row->country] = $row->id;
                        $this->curatedByKey[$full] = $this->curatedByKey[$full] ?? $row->id;

                        $this->curatedByCountry[$row->country][] = ['core' => $core, 'id' => $row->id];
                    }
                }
            });
    }

    private function isHigherEducation(string $types): bool
    {
        // In the CSV dump, multiple types are separated by ";" (JSON uses an
        // array). Accept both separators.
        $values = array_map('trim', preg_split('/[;,]/', mb_strtolower($types)) ?: []);

        return in_array('education', $values, true);
    }

    /**
     * @return array{all: list<string>, aliases: list<string>, acronyms: list<string>}
     */
    private function collectNames(array $row, array $columns): array
    {
        $display = trim((string) ($row[$columns['names.types.ror_display']] ?? ''));

        $labels = $this->parsePairs($row[$columns['names.types.label']] ?? null);
        $aliases = $this->parsePairs($row[$columns['names.types.alias']] ?? null);
        $acronyms = $this->parsePairs($row[$columns['names.types.acronym']] ?? null);

        $all = array_values(array_filter(array_unique(array_merge([$display], $labels, $aliases))));
        $extra = array_values(array_filter(array_unique($aliases)));
        $acronymValues = array_values(array_filter(array_unique($acronyms)));

        return [
            'all' => $all,
            'aliases' => array_values(array_diff(array_unique(array_merge($labels, $extra)), [$display])),
            'acronyms' => $acronymValues,
        ];
    }

    /**
     * Splits "en: Foo; fr: Bar" into ["Foo", "Bar"], tolerating values without
     * a language prefix.
     *
     * @return list<string>
     */
    private function parsePairs(?string $raw): array
    {
        if ($raw === null || trim($raw) === '') {
            return [];
        }

        $parts = preg_split('/;\s*(?=[A-Za-z_]{2,12}:\s)/u', str_replace(["\r\n", "\n"], '; ', $raw)) ?: [];
        $values = [];

        foreach ($parts as $part) {
            $part = trim($part);

            if ($part === '') {
                continue;
            }

            if (preg_match('/^[A-Za-z_]{2,12}:\s*(.+)$/su', $part, $m)) {
                $values[] = trim($m[1]);
            } else {
                $values[] = $part;
            }
        }

        return array_values(array_filter($values, fn ($v) => $v !== ''));
    }

    private function firstAcronym(array $names): ?string
    {
        $acronym = $names['acronyms'][0] ?? null;

        return $acronym !== null ? mb_substr($acronym, 0, 80) : null;
    }

    /**
     * Matches an existing curated institution on any name variant.
     *
     * Exact normalised match first (including all multilingual labels), then a
     * similarity fallback restricted to the same country, because curated names
     * often differ in language ("Université de Kara" vs "University of Kara")
     * or carry decorative suffixes.
     */
    private function matchCurated(array $names, string $country): ?string
    {
        if ($this->curatedByKey === []) {
            return null;
        }

        foreach ($names['all'] as $variant) {
            $withCountry = $this->normalize($variant).'|'.$country;

            if (isset($this->curatedByKey[$withCountry])) {
                return $this->curatedByKey[$withCountry];
            }

            if (isset($this->curatedByKey[$this->normalize($variant)])) {
                return $this->curatedByKey[$this->normalize($variant)];
            }
        }

        $candidates = $this->curatedByCountry[$country] ?? [];

        if ($candidates === []) {
            return null;
        }

        $bestId = null;
        $bestScore = 0.0;

        foreach ($names['all'] as $variant) {
            $core = $this->normalizeCore($variant);

            if (mb_strlen($core) < 8) {
                continue;
            }

            foreach ($candidates as $candidate) {
                similar_text($core, $candidate['core'], $percent);

                if ($percent > $bestScore) {
                    $bestScore = $percent;
                    $bestId = $candidate['id'];
                }
            }
        }

        // 82 % keeps "University of Kara" ↔ "Université de Kara" together while
        // keeping distinct institutions of the same country apart.
        return $bestScore >= 82.0 ? $bestId : null;
    }

    private function linkCurated(string $id, string $rorId, array $row, array $columns, array $names): void
    {
        $this->importedByExternalId[$rorId] = $id;

        if ($this->option('dry-run')) {
            return;
        }

        $existing = DB::table('institutions')->where('id', $id)->first();

        $update = [
            'externalId' => $rorId,
            'externalSource' => self::SOURCE,
            'updatedAt' => now(),
        ];

        // Never overwrite curated content: only fill the gaps.
        if (! $existing->acronym) {
            $update['acronym'] = $this->firstAcronym($names);
        }
        if (! $existing->countryName) {
            $update['countryName'] = $this->shortText($row[$columns['locations.geonames_details.country_name'] ?? -1] ?? null, 120);
        }
        if (! $existing->city) {
            $update['city'] = $this->shortText($row[$columns['locations.geonames_details.name'] ?? -1] ?? null, 120);
        }
        if (! $existing->website) {
            $update['website'] = $this->shortText($row[$columns['links.type.website'] ?? -1] ?? null, 300);
        }
        if (! $existing->foundedYear) {
            $update['foundedYear'] = $this->intOrNull($row[$columns['established'] ?? -1] ?? null);
        }
        if (! $existing->latitude) {
            $update['latitude'] = $this->decimalOrNull($row[$columns['locations.geonames_details.lat'] ?? -1] ?? null);
            $update['longitude'] = $this->decimalOrNull($row[$columns['locations.geonames_details.lng'] ?? -1] ?? null);
        }
        if (! $existing->aliases && $names['aliases'] !== []) {
            $update['aliases'] = json_encode($names['aliases'], JSON_UNESCAPED_UNICODE);
        }

        DB::table('institutions')->where('id', $id)->update($update);
    }

    private function refreshExisting(string $id, array $row, array $columns): void
    {
        if ($this->option('dry-run')) {
            return;
        }

        DB::table('institutions')->where('id', $id)->update([
            'city' => $this->shortText($row[$columns['locations.geonames_details.name'] ?? -1] ?? null, 120),
            'countryName' => $this->shortText($row[$columns['locations.geonames_details.country_name'] ?? -1] ?? null, 120),
            'latitude' => $this->decimalOrNull($row[$columns['locations.geonames_details.lat'] ?? -1] ?? null),
            'longitude' => $this->decimalOrNull($row[$columns['locations.geonames_details.lng'] ?? -1] ?? null),
            'website' => $this->shortText($row[$columns['links.type.website'] ?? -1] ?? null, 300),
            'updatedAt' => now(),
        ]);
    }

    private function flush(array &$buffer): int
    {
        $rows = $buffer;
        $buffer = [];

        if ($rows === []) {
            return 0;
        }

        if ($this->option('dry-run')) {
            return count($rows);
        }

        // insertOrIgnore keeps the command safe if two runs overlap.
        return DB::table('institutions')->insertOrIgnore($rows);
    }

    private function uniqueSlug(string $name, string $country): string
    {
        $base = Str::slug($name);
        $base = $base !== '' ? $base : 'etablissement';
        $base = mb_substr($base, 0, 170).'-'.mb_strtolower($country);
        $slug = $base;
        $suffix = 2;

        while (isset($this->usedSlugs[$slug])) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        $this->usedSlugs[$slug] = true;

        return $slug;
    }

    public function normalize(string $value): string
    {
        $value = mb_strtolower(trim($value));
        $value = Str::ascii($value);
        $value = preg_replace('/[^a-z0-9]+/', ' ', $value) ?? $value;

        return trim($value);
    }

    /**
     * Normalised name without decorative suffixes such as "(UL)" or "(UK)".
     */
    public function normalizeCore(string $value): string
    {
        $value = preg_replace('/\([^)]*\)/u', ' ', $value) ?? $value;
        $value = preg_replace('/\[[^\]]*\]/u', ' ', $value) ?? $value;

        return $this->normalize($value);
    }

    private function shortText(mixed $value, int $max): ?string
    {
        $value = trim((string) ($value ?? ''));

        return $value === '' ? null : mb_substr($value, 0, $max);
    }

    private function intOrNull(mixed $value): ?int
    {
        $value = trim((string) ($value ?? ''));

        return is_numeric($value) ? (int) $value : null;
    }

    private function decimalOrNull(mixed $value): ?string
    {
        $value = trim((string) ($value ?? ''));

        return is_numeric($value) ? (string) round((float) $value, 7) : null;
    }
}
