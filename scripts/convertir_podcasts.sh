#!/bin/bash
# Convertit les .wav du podcast "Le Singe du Numérique" en .mp3 prêts à publier.
# Usage : ./scripts/convertir_podcasts.sh /dossier/des/wav /chemin/jaquette.(png|jpg)
# Prérequis (une seule fois) : brew install ffmpeg
# Les fichiers doivent s'appeler « … - EXX - Titre.wav ». Le MP3 sort sous le
# nom de l'épisode sans numéro (« le-velo-vendu.mp3 ») : sur le site, l'ordre
# d'écoute est libre. Le numéro reste dans le tag « piste ».
set -euo pipefail

DOSSIER="${1:?Indique le dossier contenant les .wav}"
JAQUETTE="${2:?Indique le fichier jaquette}"
SORTIE="$DOSSIER/mp3"
mkdir -p "$SORTIE"

command -v ffmpeg >/dev/null || { echo "ffmpeg manquant : brew install ffmpeg"; exit 1; }

MENTION="Sujet choisi, vérifié et validé par l'association Le Singe du Numérique. Scénario écrit avec l'aide de l'IA. Voix générées par IA. lesingedunumerique.fr"

# Si un E15 monté existe (nom contenant "montage"), on ignore l'E15 d'origine.
HAS_MONTAGE=0
for f in "$DOSSIER"/*E15*montage*.wav; do [ -e "$f" ] && HAS_MONTAGE=1; done

# Pas d'iconv : macOS stocke les accents des noms de fichiers en deux caractères
# (lettre + accent), qu'iconv translittère mal ou refuse.
slug() {  # "Le Vélo Vendu" -> "le-velo-vendu"
  echo "$1" | perl -CS -MUnicode::Normalize -pe '$_ = NFD($_); s/\pM//g' \
    | tr '[:upper:]' '[:lower:]' | sed -E "s/[^a-z0-9]+/-/g; s/^-+|-+$//g"
}

for f in "$DOSSIER"/*.wav; do
  base="$(basename "$f" .wav)"
  case "$base" in
    *E15L*|*Replique*|*Réplique*) echo "Ignoré (pièce de montage) : $base"; continue ;;
  esac
  num="$(echo "$base" | sed -nE 's/.*[ -]E([0-9]{2})[ -].*/\1/p')"
  [ -z "$num" ] && { echo "Ignoré (pas de numéro EXX) : $base"; continue; }
  if [ "$num" = "15" ] && [ "$HAS_MONTAGE" = 1 ] && [[ "$base" != *montage* ]]; then
    echo "Ignoré (E15 d'origine, le montage est utilisé) : $base"; continue
  fi
  titre="$(echo "$base" | sed -E 's/^.*[ -]E[0-9]{2} - //; s/ \(montage\)//')"
  out="$SORTIE/$(slug "$titre").mp3"
  echo "→ $out"
  ffmpeg -v error -y -i "$f" -i "$JAQUETTE" \
    -map 0:a -map 1:v -ac 1 -ar 44100 \
    -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
    -c:a libmp3lame -b:a 128k \
    -c:v mjpeg -filter:v "scale=1400:1400" -disposition:v attached_pic -id3v2_version 3 \
    -metadata:s:v title="Jaquette" -metadata:s:v comment="Cover (front)" \
    -metadata title="$titre" -metadata artist="Le Singe du Numérique" \
    -metadata album="Le Singe du Numérique, le podcast" -metadata track="$((10#$num))" \
    -metadata genre="Podcast" -metadata date="2026" \
    -metadata comment="$MENTION" \
    "$out"
done
echo "Terminé : les MP3 sont dans $SORTIE"
