from scholarly import scholarly
import json
from datetime import datetime, timezone
import os
import re
import unicodedata


def normalize_title(value: str) -> str:
    normalized = unicodedata.normalize('NFKD', value).casefold()
    normalized = ''.join(character for character in normalized if not unicodedata.combining(character))
    return re.sub(r'[^a-z0-9]+', '', normalized)


scholar_id = os.environ.get('GOOGLE_SCHOLAR_ID', '').strip()
if not scholar_id:
    raise RuntimeError('GOOGLE_SCHOLAR_ID is required')

author: dict = scholarly.search_author_id(scholar_id)
scholarly.fill(author, sections=['basics', 'indices', 'counts', 'publications'])
author['updated'] = datetime.now(timezone.utc).isoformat()

publications_by_id = {}
publications_by_title = {}
for publication in author.get('publications', []):
    publication_id = publication.get('author_pub_id')
    if publication_id:
        publications_by_id[publication_id] = publication

    title = publication.get('bib', {}).get('title', '').strip()
    normalized_title = normalize_title(title)
    if normalized_title:
        publications_by_title[normalized_title] = {
            'title': title,
            'author_pub_id': publication_id,
            'num_citations': publication.get('num_citations', 0),
        }

author['publications'] = publications_by_id
author['publications_by_title'] = publications_by_title
print(json.dumps(author, indent=2))
os.makedirs('results', exist_ok=True)
with open('results/gs_data.json', 'w', encoding='utf-8') as outfile:
    json.dump(author, outfile, ensure_ascii=False, indent=2)

shieldio_data = {
  "schemaVersion": 1,
  "label": "citations",
  "message": f"{author.get('citedby', 0)}",
}
with open('results/gs_data_shieldsio.json', 'w', encoding='utf-8') as outfile:
    json.dump(shieldio_data, outfile, ensure_ascii=False, indent=2)
