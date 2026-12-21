"""Portable XLSX fixtures for the developer importer; no spreadsheet application/library required."""
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from xml.sax.saxutils import escape
import zipfile

spec = importlib.util.spec_from_file_location('lyric_import', Path(__file__).with_name('import-lyrics.py'))
tool = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tool)
HEADERS = ['Lyric ID', 'Pack ID', 'Type', 'Lyric text', 'Style', 'Theme', 'Mood', 'Year from', 'Year to', 'Rhyme', 'Difficulty', 'Skill', 'Min rating', 'Career trigger', 'Explicit', 'Status', 'Notes']


def row(identifier='TEST-001', status='Draft', **changes):
    data = dict(zip(HEADERS, [identifier, 'test-pack', 'Couplet', 'One original line in the light\nAnother original line tonight', 'Boom bap', 'Ambition', 'Focused', '1990', '', 'AA', '2', 'Lyricism', '20', 'None', 'No', status, '']))
    data.update(changes)
    return data


def workbook(path, records):
    # Minimal standards-based test fixture matching the supplied title/header/sparse-column layout.
    sheet = ['<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="2"><c r="B2" t="inlineStr"><is><t>Fixture title</t></is></c></row>']
    for number, values in [(7, HEADERS), *[(i + 8, [record.get(h, '') for h in HEADERS]) for i, record in enumerate(records)]]:
        sheet.append(f'<row r="{number}">')
        for column, text in enumerate(values, start=1):
            address = f'{chr(65 + column)}{number}'
            sheet.append(f'<c r="{address}" t="inlineStr"><is><t xml:space="preserve">{escape(str(text))}</t></is></c>')
        sheet.append('</row>')
    sheet.append('</sheetData></worksheet>')
    with zipfile.ZipFile(path, 'w') as archive:
        archive.writestr('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Lyric Library" sheetId="1" r:id="rId1"/></sheets></workbook>')
        archive.writestr('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
        archive.writestr('xl/worksheets/sheet1.xml', ''.join(sheet))


class ImportTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp(prefix='raplab-lyric-import-')).resolve()
        self.book, self.output = self.root / 'source.xlsx', self.root / 'content'

    def tearDown(self):
        if self.root.parent == Path(tempfile.gettempdir()).resolve() and self.root.name.startswith('raplab-lyric-import-'):
            shutil.rmtree(self.root)

    def test_preserves_ids_multiline_and_status_separation(self):
        workbook(self.book, [row('A', 'Approved'), row('D', 'Draft', **{'Lyric text': 'Different original verse\nA second line to rehearse'}), row('R', 'Retired', **{'Lyric text': 'Retired line one\nRetired line two'})])
        report, writes = tool.prepare_import(self.book, self.output, development=True)
        self.assertFalse(report['errors'])
        self.assertEqual(report['counts'], {'approved': 1, 'draft': 1, 'retired': 1})
        self.assertEqual(writes[self.output / 'packs/test-pack.json']['entries'][0]['id'], 'A')
        self.assertEqual(writes[self.output / 'review/test-pack.draft.json']['entries'][0]['status'], 'draft')
        self.assertEqual(len(writes[self.output / 'packs/test-pack.json']['entries'][0]['lines']), 2)

    def test_dry_run_changes_no_source_or_output_file(self):
        workbook(self.book, [row()]); before = hashlib.sha256(self.book.read_bytes()).hexdigest()
        self.assertEqual(tool.main([str(self.book), '--output', str(self.output), '--development', '--dry-run', '--report', str(self.root / 'report.md')]), 0)
        self.assertFalse(self.output.exists()); self.assertFalse((self.root / 'report.md').exists())
        self.assertEqual(hashlib.sha256(self.book.read_bytes()).hexdigest(), before)

    def test_duplicate_ids_and_normalized_text_are_rejected(self):
        for records in [[row(), row()], [row(), row('OTHER', **{'Lyric text': 'ONE original LINE in the light!!!\nAnother original line tonight.'})]]:
            workbook(self.book, records); report, _ = tool.prepare_import(self.book, self.output)
            self.assertTrue(report['errors']); self.assertIn('Duplicate', report['errors'][0])

    def test_bad_categories_ranges_ratings_and_lengths_are_rejected(self):
        for change in [{'Type': 'Unknown'}, {'Style': 'Unknown'}, {'Year from': '2030', 'Year to': '1990'}, {'Min rating': '101'}, {'Skill': 'new invented skill'}, {'Type': 'Four bars'}, {'Explicit': 'maybe'}, {'Difficulty': '6'}]:
            workbook(self.book, [row(**change)]); report, _ = tool.prepare_import(self.book, self.output)
            self.assertTrue(report['errors'], change)

    def test_append_is_explicit_and_existing_content_is_never_overwritten(self):
        workbook(self.book, [row('FIRST', 'Approved')]); self.assertEqual(tool.main([str(self.book), '--output', str(self.output)]), 0)
        target = self.output / 'packs/test-pack.json'; before = target.read_bytes()
        workbook(self.book, [row('FIRST', 'Approved', **{'Lyric text': 'Changed line\nChanged again'})]); report, _ = tool.prepare_import(self.book, self.output, append=True)
        self.assertIn('refusing overwrite', report['errors'][0]); self.assertEqual(target.read_bytes(), before)
        workbook(self.book, [row('SECOND', 'Approved', **{'Lyric text': 'New words in a new book\nA whole new second look'})]); report, _ = tool.prepare_import(self.book, self.output)
        self.assertIn('--append', report['errors'][0]); self.assertEqual(tool.main([str(self.book), '--output', str(self.output), '--append']), 0)
        self.assertEqual([e['id'] for e in json.loads(target.read_text())['entries']], ['FIRST', 'SECOND'])

    def test_a_production_import_exports_no_draft_or_retired_content(self):
        workbook(self.book, [row()]); report, writes = tool.prepare_import(self.book, self.output)
        self.assertFalse(report['errors']); self.assertEqual(writes, {})

    def test_approval_transition_requires_explicit_flag_and_preserves_the_old_draft(self):
        workbook(self.book, [row()]); self.assertEqual(tool.main([str(self.book), '--output', str(self.output), '--development']), 0)
        workbook(self.book, [row(status='Approved')]); report, _ = tool.prepare_import(self.book, self.output)
        self.assertIn('refusing overwrite', report['errors'][0])
        self.assertEqual(tool.main([str(self.book), '--output', str(self.output), '--promote-approved', '--append']), 0)
        self.assertEqual(json.loads((self.output / 'packs/test-pack.json').read_text())['entries'][0]['id'], 'TEST-001')
        self.assertEqual(json.loads((self.output / 'review/test-pack.draft.json').read_text())['entries'], [])
        self.assertEqual(len(list((self.output / 'review/history').glob('*.json'))), 1)
        self.assertIn('packs/test-pack.json', json.loads((self.output / 'manifest.json').read_text())['approvedPacks'])


if __name__ == '__main__':
    unittest.main()
