"""Build the portable Webtoon v1 ZIP. Entries are stored in catalog order."""
import json, zipfile, pathlib, zlib
root = pathlib.Path('library')
raw = (root / 'chapters.json').read_bytes()
catalog = json.loads(raw)
pages = [page for chapter in catalog.values() for page in chapter]
manifest = dict(format='webtoon', version=1, title='LevelingOffline',
                chapters=len(catalog), pages=len(pages), size=sum(p['size'] for p in pages))
with zipfile.ZipFile('Leveling.webtoon', 'w', compression=zipfile.ZIP_STORED, allowZip64=False) as z:
    z.writestr('manifest.json', json.dumps(manifest, separators=(',', ':')))
    z.writestr('chapters.json', raw)
    for p in pages:
        file = root / p['path']
        if file.stat().st_size != p['size']:
            raise ValueError(file)
        z.write(file, 'chapters/'+p['path'])
    checks = {e.filename:e.CRC for e in z.infolist()}
pathlib.Path('src/utils/checks.json').write_text(json.dumps(checks,separators=(',',':')))
print(manifest)
