"""Audit our live homepage with the engine, before each deploy.

O2Switch sometimes refuses robots.txt or the page to a runner. The engine then
stops, as it should, and its report holds a single finding. That says nothing
about the engine, so the audit is retried. A page that was read but whose report
lacks checks is a real regression and fails at once.
"""
import json
import pathlib
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://lesingedunumerique.fr/'
EXPECTED = {'SEO-TITLE', 'SEO-DESCRIPTION', 'SEO-NOINDEX', 'SEO-CANONICAL', 'CONTENT-HEADINGS',
            'CONTENT-IMAGES', 'CONTENT-LANG', 'TECH-MOBILE', 'GEO-STRUCTURE', 'GEO-USEFULNESS',
            'GEO-CITATIONS', 'SOCIAL-PREVIEW', 'GEO-AI-CRAWLERS', 'SEO-ROBOTS'}
PAUSES = (15, 30, 60, 90)


class Unreadable(Exception):
    """The site could not be read this time: worth another try."""


def run_engine():
    return subprocess.run(['php', str(ROOT / 'scripts' / 'octet-audit.php'), URL, '--goal=association'],
                          capture_output=True, text=True, timeout=60)


def verify(result):
    # octet-audit.php exits with 1 when the page cannot be audited; anything else is a crash.
    if result.returncode == 1:
        raise Unreadable(result.stderr.strip())
    assert result.returncode == 0, f'Engine crashed with code {result.returncode}: {result.stderr.strip()}'
    report = json.loads(result.stdout)
    checks = report['checks']
    if len(checks) == 1 and checks[0]['id'] == 'SEO-ROBOTS' and checks[0]['status'] == 'review':
        raise Unreadable(checks[0]['evidence'])
    missing = EXPECTED - {check['id'] for check in checks}
    assert not missing, f'Checks missing from the report: {sorted(missing)}'
    assert report['url'].startswith(URL.rstrip('/')), 'Unexpected target'
    assert not report.get('demo'), 'Expected a real report'
    return f"Engine {report['engineVersion']} audited {report['url']}: {len(checks)} checks."


def audit(run=run_engine, sleep=time.sleep):
    for attempt, pause in enumerate((*PAUSES, None), start=1):
        try:
            return verify(run())
        except (Unreadable, subprocess.TimeoutExpired) as error:
            print(f'Attempt {attempt}: homepage not readable. {error}', file=sys.stderr, flush=True)
            if pause is None:
                raise SystemExit(f'::error::Homepage not readable after {attempt} attempts, nothing was deployed. '
                                 'The hosting probably refuses this runner: re-run the failed job.')
            sleep(pause)


if __name__ == '__main__':
    print(audit())
