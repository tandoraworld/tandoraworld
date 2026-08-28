param(
  [Parameter(Mandatory = $true)]
  [string]$InputPath,

  [Parameter(Mandatory = $true)]
  [string]$OutputPath
)

$ErrorActionPreference = 'Stop'

function Get-NodeText {
  param($Node, [string]$XPath)
  $match = $Node.SelectSingleNode($XPath)
  if ($null -eq $match) { return '' }
  return ([string]$match.InnerText).Trim()
}

function Convert-Size {
  param([string]$Value)
  $sizes = @{ T = 'Tiny'; S = 'Small'; M = 'Medium'; L = 'Large'; H = 'Huge'; G = 'Gargantuan' }
  if ($sizes.ContainsKey($Value)) { return $sizes[$Value] }
  return $Value
}

function Get-ProficiencyBonus {
  param([string]$ChallengeRating)
  $numeric = 0.0
  if ($ChallengeRating -match '^(\d+)\/(\d+)$') {
    $numeric = [double]$Matches[1] / [double]$Matches[2]
  } elseif ($ChallengeRating -match '^\d+$') {
    $numeric = [double]$ChallengeRating
  }
  if ($numeric -ge 29) { return 9 }
  if ($numeric -ge 25) { return 8 }
  if ($numeric -ge 21) { return 7 }
  if ($numeric -ge 17) { return 6 }
  if ($numeric -ge 13) { return 5 }
  if ($numeric -ge 9) { return 4 }
  if ($numeric -ge 5) { return 3 }
  return 2
}

function Convert-FeatureNode {
  param($Node)
  $name = Get-NodeText $Node './name'
  $texts = @($Node.SelectNodes('./text') | ForEach-Object { ([string]$_.InnerText).Trim() } | Where-Object { $_ })
  $attackText = Get-NodeText $Node './attack'
  $attackBonus = $null
  $damage = ''
  if ($attackText) {
    $parts = @($attackText -split '\|', -1)
    if ($parts.Count -gt 1 -and $parts[1] -match '^-?\d+$') { $attackBonus = [int]$parts[1] }
    if ($parts.Count -gt 2) { $damage = $parts[2].Trim() }
    if (-not $name -and $parts.Count -gt 0) { $name = $parts[0].Trim() }
  }
  return [ordered]@{
    id = [guid]::NewGuid().ToString()
    name = $name
    description = ($texts -join "`n`n")
    attackBonus = $attackBonus
    damage = $damage
  }
}

function Quote-Sql {
  param([AllowEmptyString()][string]$Value)
  return "'" + ($Value -replace "'", "''") + "'"
}

if (-not (Test-Path -LiteralPath $InputPath)) {
  throw "XML file not found: $InputPath"
}

[xml]$document = Get-Content -LiteralPath $InputPath -Raw
$monsters = @($document.SelectNodes('/compendium/monster'))
if (-not $monsters.Count) { throw 'No <monster> records were found in the XML file.' }

$source = 'Monster Manual XML - 2015 errata'
$lines = [System.Collections.Generic.List[string]]::new()
$lines.Add('-- Generated from the user-supplied Monster Manual Bestiary.xml.')
$lines.Add('-- Run AFTER supabase/dm-bestiary.sql. Safe to run again.')
$lines.Add('-- The imported catalog remains DM-only through Row Level Security.')
$lines.Add('')
$lines.Add('begin;')
$lines.Add('')

foreach ($monster in $monsters) {
  $name = Get-NodeText $monster './name'
  if (-not $name) { continue }
  $sourceKey = 'monster-manual:' + (($name.ToLowerInvariant() -replace '[^a-z0-9]+', '-') -replace '(^-|-$)', '')
  $rawType = Get-NodeText $monster './type'
  $creatureType = ($rawType -replace ',\s*monster manual\s*$', '').Trim()
  $rawAc = Get-NodeText $monster './ac'
  $armorClass = 10
  $armorDetail = ''
  if ($rawAc -match '^\s*(\d+)\s*(?:\((.+)\))?') {
    $armorClass = [int]$Matches[1]
    if ($Matches.Count -gt 2) { $armorDetail = [string]$Matches[2] }
  }
  $rawHp = Get-NodeText $monster './hp'
  $maximumHp = 1
  $hitDice = ''
  if ($rawHp -match '^\s*(\d+)\s*(?:\((.+)\))?') {
    $maximumHp = [int]$Matches[1]
    if ($Matches.Count -gt 2) { $hitDice = ([string]$Matches[2]) -replace '\s+', ' ' }
  }
  $spellSlots = @()
  $slotText = Get-NodeText $monster './slots'
  if ($slotText) {
    $spellSlots = @($slotText -split ',' | ForEach-Object { [Math]::Max(0, [int]($_.Trim())) })
  }
  $challengeRating = Get-NodeText $monster './cr'
  $dexterity = [int](Get-NodeText $monster './dex')
  $data = [ordered]@{
    name = $name
    kind = 'monster'
    mode = 'full'
    source = $source
    size = Convert-Size (Get-NodeText $monster './size')
    type = $creatureType
    alignment = Get-NodeText $monster './alignment'
    challengeRating = $challengeRating
    proficiencyBonus = Get-ProficiencyBonus $challengeRating
    armorClass = $armorClass
    armorDetail = $armorDetail
    maximumHp = $maximumHp
    currentHp = $maximumHp
    temporaryHp = 0
    hitDice = $hitDice
    speed = Get-NodeText $monster './speed'
    initiative = [Math]::Floor(($dexterity - 10) / 2)
    passivePerception = [int](Get-NodeText $monster './passive')
    abilities = [ordered]@{
      strength = [int](Get-NodeText $monster './str')
      dexterity = $dexterity
      constitution = [int](Get-NodeText $monster './con')
      intelligence = [int](Get-NodeText $monster './int')
      wisdom = [int](Get-NodeText $monster './wis')
      charisma = [int](Get-NodeText $monster './cha')
    }
    saves = Get-NodeText $monster './save'
    skills = Get-NodeText $monster './skill'
    vulnerabilities = Get-NodeText $monster './vulnerable'
    resistances = Get-NodeText $monster './resist'
    immunities = Get-NodeText $monster './immune'
    conditionImmunities = Get-NodeText $monster './conditionImmune'
    senses = Get-NodeText $monster './senses'
    languages = Get-NodeText $monster './languages'
    conditions = @()
    traits = @($monster.SelectNodes('./trait') | ForEach-Object { Convert-FeatureNode $_ })
    actions = @($monster.SelectNodes('./action') | ForEach-Object { Convert-FeatureNode $_ })
    bonusActions = @()
    reactions = @($monster.SelectNodes('./reaction') | ForEach-Object { Convert-FeatureNode $_ })
    legendaryActions = @($monster.SelectNodes('./legendary') | ForEach-Object { Convert-FeatureNode $_ })
    lairActions = @()
    spells = Get-NodeText $monster './spells'
    spellSlots = $spellSlots
    description = Get-NodeText $monster './description'
    notes = ''
    shareRolls = $false
  }
  $json = $data | ConvertTo-Json -Depth 12 -Compress
  $lines.Add('insert into public.bestiary_templates (source_key, name, source, creature_type, challenge_rating, data)')
  $lines.Add("values ($(Quote-Sql $sourceKey), $(Quote-Sql $name), $(Quote-Sql $source), $(Quote-Sql $creatureType), $(Quote-Sql $data.challengeRating), $(Quote-Sql $json)::jsonb)")
  $lines.Add('on conflict (source_key) do update set')
  $lines.Add('  name = excluded.name, source = excluded.source, creature_type = excluded.creature_type,')
  $lines.Add('  challenge_rating = excluded.challenge_rating, data = excluded.data, updated_at = now();')
  $lines.Add('')
}

$lines.Add('commit;')
$lines.Add('')
$lines.Add("select count(*) as imported_monster_manual_entries from public.bestiary_templates where source = $(Quote-Sql $source);")

$outputDirectory = Split-Path -Parent $OutputPath
if ($outputDirectory) { [System.IO.Directory]::CreateDirectory($outputDirectory) | Out-Null }
$utf8 = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllLines($OutputPath, $lines, $utf8)
Write-Output "Generated $OutputPath with $($monsters.Count) bestiary entries."
