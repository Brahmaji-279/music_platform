import os
import json
try:
    from mutagen.easyid3 import EasyID3
except ImportError:
    print("Mutagen not installed. Exiting.")
    exit(1)

MUSIC_DIR = '/home/brahmajikavya/Music/Music'
OUTPUT_FILE = '/home/brahmajikavya/Music/Music/music-platform/songs.js'

os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)

songs_data = []

def get_first(tags, key, default="Unknown"):
    if tags is not None and key in tags and tags[key]:
        return tags[key][0].strip()
    return default

for root, _, files in os.walk(MUSIC_DIR):
    if 'music-platform' in root:
        continue
    for filename in files:
        if filename.lower().endswith('.mp3'):
            filepath = os.path.join(root, filename)
            try:
                # Attempt to parse ID3 tags
                try:
                    audio = EasyID3(filepath)
                except Exception:
                    audio = None
                
                title = get_first(audio, 'title', filename)
                artist = get_first(audio, 'artist', 'Unknown Artist')
                album = get_first(audio, 'album', 'Unknown Film')
                genre = get_first(audio, 'genre', 'Unknown Theme')
                
                if title == filename:
                    title = os.path.splitext(title)[0]

                # Some basic cleanup
                if not title.strip() or title.lower() == 'unknown':
                    title = os.path.splitext(filename)[0]
                
                # Convert absolute path to relative for the frontend, or simple file serving
                # Actually, since frontend will be in music-platform, relative path is `../filename`
                rel_path = os.path.relpath(filepath, os.path.dirname(OUTPUT_FILE))

                songs_data.append({
                    "id": len(songs_data) + 1,
                    "title": title,
                    "artist": artist,
                    "film_album": album,
                    "theme_genre": genre,
                    "path": rel_path
                })
            except Exception as e:
                # Extreme fallback
                title = os.path.splitext(filename)[0]
                rel_path = os.path.relpath(filepath, os.path.dirname(OUTPUT_FILE))
                songs_data.append({
                    "id": len(songs_data) + 1,
                    "title": title,
                    "artist": "Unknown Artist",
                    "film_album": "Unknown Film",
                    "theme_genre": "Unknown Theme",
                    "path": rel_path
                })

with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
    f.write("const songsData = ")
    json.dump(songs_data, f, indent=4, ensure_ascii=False)
    f.write(";\n")

print(f"Successfully generated data for {len(songs_data)} songs.")
