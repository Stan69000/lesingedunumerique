#!/usr/bin/env python3
"""Compare les fichiers en ligne à ceux du dernier déploiement réussi.

Lecture seule : ce script n'écrit et n'efface rien sur le serveur.

La référence vient d'un artefact GitHub du déploiement, jamais du serveur : un
intrus qui modifie le site ne peut pas modifier aussi la référence.

Le dépôt est public, donc son journal aussi. Un fichier inattendu y est décrit
sans son nom complet : ce peut être une sauvegarde oubliée, et l'annoncer
reviendrait à en donner l'adresse.
"""
import ftplib
import hashlib
import json
import os
import pathlib
import posixpath
import re
import shutil
import ssl
import subprocess
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from fnmatch import fnmatchcase

ESSAIS = 3
ATTENTE_S = int(os.environ.get("ATTENTE_S", "300"))
TAILLE_MAX = 200 * 1024 * 1024
FICHIERS_MAX = 20000
# Seule, une connexion ne lit qu'un fichier toutes les 1,5 s environ.
CONNEXIONS = 4
REPRISES = 3
PAUSE_S = 10


class Illisible(Exception):
    """Le contrôle n'a pas pu se faire : à distinguer d'une anomalie du site."""


class FTPS(ftplib.FTP_TLS):
    def ntransfercmd(self, cmd, rest=None):
        # ProFTPD exige que la connexion de données reprenne la session TLS de
        # la connexion de commande, ce que ftplib ne fait pas de lui-même.
        conn, taille = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(
                conn, server_hostname=self.host, session=self.sock.session)
        return conn, taille


def openssl(*args, entree=None):
    return subprocess.run(["openssl", *args], input=entree, capture_output=True)


def ouvrir(contexte):
    ftp = FTPS(context=contexte, timeout=60)
    ftp.connect(os.environ["FTP_SERVER"], int(os.environ.get("FTP_PORT") or 21))
    # Le certificat porte le nom du serveur O2Switch, pas celui du site.
    ftp.host = os.environ["FTPS_NOM"]
    ftp.auth()
    return ftp


def intermediaires():
    """Reconstitue la chaîne que le serveur FTP d'O2Switch n'envoie pas.

    Il ne présente que son propre certificat, ce que Linux refuse. Les
    intermédiaires viennent de Let's Encrypt, et rien n'est accepté tant
    qu'openssl ne remonte pas jusqu'à une autorité connue du système.
    """
    sans_controle = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    sans_controle.check_hostname = False
    sans_controle.verify_mode = ssl.CERT_NONE
    # Sert à lire le certificat : aucun identifiant ne passe par cette connexion.
    ftp = ouvrir(sans_controle)
    serveur = ssl.DER_cert_to_PEM_cert(ftp.sock.getpeercert(binary_form=True))
    ftp.close()
    chaine, dernier = [], serveur
    with tempfile.TemporaryDirectory() as d:
        feuille, autres = pathlib.Path(d, "serveur.pem"), pathlib.Path(d, "autres.pem")
        feuille.write_text(serveur)
        for _ in range(3):
            infos = openssl("x509", "-noout", "-text", entree=dernier.encode()).stdout.decode()
            m = re.search(r"CA Issuers - URI:(http://[a-z0-9.-]+\.lencr\.org/[\w./-]*)", infos)
            if not m:
                break
            with urllib.request.urlopen(m[1], timeout=30) as r:
                dernier = ssl.DER_cert_to_PEM_cert(r.read(100_000))
            chaine.append(dernier)
            autres.write_text("".join(chaine))
            if openssl("verify", "-untrusted", str(autres), str(feuille)).returncode == 0:
                return "".join(chaine)
    raise Illisible("certificat du serveur FTP non reconnu")


def connecter():
    contexte = ssl.create_default_context(cafile=os.environ.get("FTPS_CA") or None)
    # La reprise de session de ftplib n'est fiable qu'en TLS 1.2.
    contexte.maximum_version = ssl.TLSVersion.TLSv1_2
    try:
        ftp = ouvrir(contexte)
    except ssl.SSLCertVerificationError as e:
        # 20 et 21 : intermédiaire absent. Tout autre défaut reste un refus.
        if e.verify_code not in (20, 21):
            raise
        contexte.load_verify_locations(cadata=intermediaires())
        ftp = ouvrir(contexte)
    ftp.login(os.environ["FTP_USERNAME"], os.environ["FTP_PASSWORD"])
    ftp.prot_p()
    ftp.cwd(os.environ.get("FTP_DIR") or "/")
    return ftp, ftp.pwd()


def repartir(connexions, action, elements):
    """Applique action(ftp, racine, element) en partageant entre les connexions."""
    elements = list(elements)

    def tenter(i, element):
        for reprise in range(REPRISES + 1):
            try:
                if reprise:
                    time.sleep(PAUSE_S * reprise)
                    connexions[i][0].close()
                    connexions[i] = connecter()
                return action(*connexions[i], element)
            # O2Switch laisse parfois un transfert sans réponse : une coupure
            # isolée ne doit pas déclencher une fausse alerte.
            except (OSError, EOFError, ftplib.error_temp) as e:
                if isinstance(e, ssl.SSLCertVerificationError) or reprise == REPRISES:
                    raise

    def lot(i):
        return [tenter(i, e) for e in elements[i::len(connexions)]]

    with ThreadPoolExecutor(len(connexions)) as groupe:
        return [r for l in groupe.map(lot, range(len(connexions))) for r in l]


def lister(connexions):
    """Renvoie {chemin: type} ; un dossier vide n'est pas une anomalie."""
    def contenu(ftp, racine, dossier):
        return [(posixpath.join(dossier, nom), faits.get("type", "").lower())
                for nom, faits in ftp.mlsd(posixpath.join(racine, dossier), ["type"])
                if nom not in (".", "..")]

    trouves, niveau = {}, [""]
    while niveau:
        suivant = []
        for entrees in repartir(connexions, contenu, niveau):
            for chemin, genre in entrees:
                if genre == "dir":
                    suivant.append(chemin)
                elif genre not in ("cdir", "pdir"):
                    trouves[chemin] = genre
        if len(trouves) + len(suivant) > FICHIERS_MAX:
            raise Illisible(f"plus de {FICHIERS_MAX} fichiers en ligne")
        niveau = suivant
    return trouves


def empreinte_distante(ftp, chemin):
    somme, lus = hashlib.sha256(), 0

    def recevoir(bloc):
        nonlocal lus
        lus += len(bloc)
        if lus > TAILLE_MAX:
            raise Illisible("fichier de plus de 200 Mo")
        somme.update(bloc)

    ftp.retrbinary("RETR " + chemin, recevoir, blocksize=65536)
    return somme.hexdigest()


def lire_reference(dossier):
    """Lit empreintes.txt (format sha256sum), ou calcule depuis une copie du site."""
    dossier = pathlib.Path(dossier)
    liste = dossier / "empreintes.txt"
    attendus = {}
    if liste.is_file():
        for ligne in liste.read_text(encoding="utf-8").splitlines():
            m = re.fullmatch(r"([0-9a-f]{64}) [ *](?:\./)?(.+)", ligne)
            if not m:
                raise Illisible("empreintes.txt illisible")
            attendus[m[2]] = m[1]
    else:
        for f in dossier.rglob("*"):
            relatif = f.relative_to(dossier)
            # Mêmes exclusions que l'envoi FTP : ces fichiers ne partent pas.
            if f.is_file() and not any(
                p.startswith(".git") or p in ("node_modules", ".DS_Store")
                for p in relatif.parts
            ):
                attendus[relatif.as_posix()] = hashlib.sha256(f.read_bytes()).hexdigest()
    # Écrit par l'action FTP pendant l'envoi, son contenu n'engage rien.
    attendus.pop(".ftp-deploy-sync-state.json", None)
    if "index.html" not in attendus:
        raise Illisible("référence vide ou incomplète : pas de index.html")
    return attendus


def comparer(connexions, attendus, autorises):
    en_ligne = lister(connexions)
    manquants = sorted(set(attendus) - set(en_ligne))
    if ".htaccess" in manquants:
        ftp, racine = connexions[0]
        try:
            empreinte_distante(ftp, posixpath.join(racine, ".htaccess"))
        except ftplib.error_perm:
            pass
        else:
            raise Illisible("le serveur ne liste pas les fichiers cachés")
    inattendus = sorted(
        c for c in en_ligne
        if c not in attendus and not any(fnmatchcase(c, m) for m in autorises)
    )

    def differe(ftp, racine, c):
        return c, en_ligne[c] != "file" or empreinte_distante(
            ftp, posixpath.join(racine, c)) != attendus[c]

    lus = repartir(connexions, differe, sorted(set(attendus) & set(en_ligne)))
    return {"modifies": sorted(c for c, ecart in lus if ecart),
            "manquants": manquants, "inattendus": inattendus}


def masquer(chemin, attendus):
    """Décrit un fichier inattendu sans donner son adresse."""
    connus = {""}
    for a in attendus:
        while a:
            a = posixpath.dirname(a)
            connus.add(a)
    parent = posixpath.dirname(chemin)
    dans_inconnu = parent not in connus
    while parent not in connus:
        parent = posixpath.dirname(parent)
    ext = re.sub(r"[^a-z0-9.]", "", posixpath.splitext(chemin)[1].lower())[:8]
    return (f"/{parent} : un fichier {ext or 'sans extension'}"
            + (" dans un sous-dossier inattendu" if dans_inconnu else ""))


# ── GitHub ──────────────────────────────────────────────────────────────────

def gh(*args):
    r = subprocess.run(["gh", *args], capture_output=True, text=True)
    if r.returncode:
        raise Illisible("GitHub : " + r.stderr.strip()[:300])
    return r.stdout


def deploiements():
    depot = os.environ["GITHUB_REPOSITORY"]
    flux = os.environ["DEPLOIEMENT"]
    runs = json.loads(gh(
        "api", f"repos/{depot}/actions/workflows/{flux}/runs?branch=main&per_page=50"
    ))["workflow_runs"]
    # Une PR venue d'un fork peut s'appeler « main » et publier un artefact du
    # même nom : on n'accepte que ce qui a tourné sur le vrai main.
    return [r for r in runs
            if not r["event"].startswith("pull_request")
            and (r.get("head_repository") or {}).get("full_name") == depot]


def etat():
    runs = deploiements()
    actif = any(r["status"] != "completed" for r in runs)
    reussi = next((r["id"] for r in runs if r["conclusion"] == "success"), None)
    return actif, reussi


def controler():
    autorises = json.loads(
        pathlib.Path(os.environ["REGLAGES"]).read_text(encoding="utf-8"))["autorises"]
    for essai in range(ESSAIS):
        if essai:
            time.sleep(ATTENTE_S)
        actif, run = etat()
        if actif:
            print("Déploiement en cours, nouvel essai plus tard.")
            continue
        if run is None:
            raise Illisible("aucun déploiement réussi trouvé")
        dossier = tempfile.mkdtemp()
        try:
            gh("run", "download", str(run), "-R", os.environ["GITHUB_REPOSITORY"],
               "-n", os.environ["ARTEFACT"], "-D", dossier)
            attendus = lire_reference(dossier)
        finally:
            shutil.rmtree(dossier, ignore_errors=True)
        connexions = []
        try:
            for _ in range(CONNEXIONS):
                connexions.append(connecter())
            ecarts = comparer(connexions, attendus, autorises)
        finally:
            for ftp, _ in connexions:
                ftp.close()
        # Un déploiement parti pendant la lecture fausse la comparaison.
        if etat() != (False, run):
            print("Un déploiement a démarré pendant le contrôle, nouvel essai.")
            continue
        return attendus, ecarts
    raise Illisible("déploiement toujours en cours après plusieurs essais")


def rapport(attendus, ecarts):
    lignes = [f"{len(attendus)} fichiers attendus."]
    for cle, titre in (("modifies", "Contenu différent du déploiement"),
                       ("manquants", "Absents du serveur"),
                       ("inattendus", "Présents sans venir du déploiement")):
        liste = ecarts[cle]
        if not liste:
            continue
        lignes += ["", f"{titre} : {len(liste)}"]
        for c in liste[:30]:
            texte = masquer(c, attendus) if cle == "inattendus" else "/" + c
            # Un nom de fichier ne doit pas pouvoir écrire de commande GitHub.
            lignes.append("- " + re.sub(r"[^\w ./:()\-]", "?", texte))
        if len(liste) > 30:
            lignes.append(f"- et {len(liste) - 30} autres")
    if any(ecarts.values()):
        lignes += ["", "Si tu n'es pas à l'origine de ces écarts : regarder le fichier "
                   "dans le cPanel, changer le mot de passe FTP, puis redéployer."]
    else:
        lignes.append("Le site en ligne est identique au dernier déploiement.")
    return "\n".join(lignes)


def main():
    try:
        attendus, ecarts = controler()
    except (Illisible, OSError, EOFError, ftplib.Error) as e:
        # Le texte d'une erreur FTP peut citer un chemin ou un compte.
        detail = str(e) if isinstance(e, Illisible) else type(e).__name__
        print(f"::error::Contrôle impossible : {detail}")
        return 2
    texte = rapport(attendus, ecarts)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(texte + "\n")
    if any(ecarts.values()):
        print("::error::Le site en ligne diffère du dernier déploiement")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
