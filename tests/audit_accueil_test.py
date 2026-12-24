import importlib.util
import json
import pathlib
import subprocess
import unittest

spec = importlib.util.spec_from_file_location(
    'audit_accueil', pathlib.Path(__file__).resolve().parent.parent / 'scripts' / 'audit-accueil.py')
audit_accueil = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit_accueil)


def result(checks=None, code=0, stderr=''):
    report = {'engineVersion': 'x', 'url': audit_accueil.URL, 'checks': checks}
    return subprocess.CompletedProcess([], code, json.dumps(report) if checks else '', stderr)


GOOD = result([{'id': i, 'status': 'ok', 'evidence': ''} for i in audit_accueil.EXPECTED])
REFUSED = result([{'id': 'SEO-ROBOTS', 'status': 'review', 'evidence': 'Réponse HTTP 429'}])
BLOCKED = result([{'id': 'SEO-ROBOTS', 'status': 'action', 'evidence': 'Disallow: /'}])
INCOMPLETE = result([{'id': i, 'status': 'ok', 'evidence': ''} for i in audit_accueil.EXPECTED - {'SEO-TITLE'}])
CRASH = result(code=255, stderr='PHP Fatal error')
PAGE_ERROR = result(code=1, stderr='La page répond avec le code HTTP 503.')


class AuditAccueil(unittest.TestCase):
    def play(self, *results):
        queue, pauses = list(results), []
        def run():
            item = queue.pop(0)
            if isinstance(item, Exception):
                raise item
            return item
        try:
            return audit_accueil.audit(run, pauses.append), pauses, queue
        except (AssertionError, SystemExit) as error:
            return error, pauses, queue

    def test_success_does_not_wait(self):
        outcome, pauses, _ = self.play(GOOD)
        self.assertIn('14 checks', outcome)
        self.assertEqual(pauses, [])

    def test_temporary_refusals_are_retried(self):
        outcome, pauses, _ = self.play(REFUSED, PAGE_ERROR, GOOD)
        self.assertIn('14 checks', outcome)
        self.assertEqual(pauses, [10, 20])
        self.assertIn('14 checks', self.play(subprocess.TimeoutExpired('php', 60), GOOD)[0])

    def test_lasting_refusal_is_left_to_another_machine(self):
        outcome, pauses, _ = self.play(*[REFUSED] * 3)
        self.assertIsInstance(outcome, SystemExit)
        self.assertEqual(outcome.code, 75)
        self.assertEqual(pauses, [10, 20])

    def test_engine_regression_fails_at_once(self):
        for broken in (INCOMPLETE, BLOCKED, CRASH):
            outcome, pauses, left = self.play(broken, GOOD)
            self.assertIsInstance(outcome, AssertionError)
            self.assertEqual((pauses, len(left)), ([], 1))


if __name__ == '__main__':
    unittest.main()
