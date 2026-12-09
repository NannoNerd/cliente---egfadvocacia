"""Regression tests for owner-supplied catalog and original empty-page rules."""
import copy
import json
import pathlib
import runpy
import unittest

PROJECT = pathlib.Path(__file__).resolve().parents[1]
validator = runpy.run_path(str(PROJECT / 'scripts/validate-egf.py'))


class OriginalExportsTest(unittest.TestCase):
    def setUp(self):
        exports = PROJECT / 'db/original-exports'
        self.records = validator['load_csv'](PROJECT / 'db/egf-news.csv')
        self.news = json.loads((exports / 'egf-noticias.json').read_text())
        self.offices = json.loads((exports / 'egf-escritorios.json').read_text())
        self.script = (PROJECT / 'public/script.js').read_text()

    def check(self):
        validator['validate_export'](self.records, self.news, self.offices, self.script)

    def test_original_exports_match(self):
        self.check()

    def test_missing_catalog_record_rejected(self):
        self.news.pop()
        with self.assertRaisesRegex(ValueError, '37 news'):
            self.check()

    def test_fabricated_empty_document_rejected(self):
        empty = next(row for row in self.records if row['path'] == validator['EMPTY_PATH'])
        empty['document_html'] = '<p>Invented content</p>'
        with self.assertRaisesRegex(ValueError, 'zero bytes'):
            self.check()

    def test_missing_office_rejected(self):
        self.offices.pop()
        with self.assertRaisesRegex(ValueError, '24 offices'):
            self.check()

    def test_checksum_detects_changed_content(self):
        changed = copy.deepcopy(self.records)
        changed[0]['content_html'] += '<p>Changed</p>'
        self.assertNotEqual(validator['database_checksum'](self.records),
                            validator['database_checksum'](changed))


if __name__ == '__main__':
    unittest.main()
