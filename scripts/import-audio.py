"""Import the supplied productions without modifying the user's originals.
Timing and game-balance values are provisional, editable in the JSON manifest.
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path('C:/Users/Xavier/Downloads')
# filename, folder, title, producer (fictional in-game seller), genre, year, BPM, mood
TRACKS = [
 ('80s_1.mp3','old-school','Block Party','tez','old-school',1984,100,'upbeat'),
 ('80s_2.mp3','old-school','Electric Avenue','tez','electro',1984,112,'energetic'),
 ('80s.mp3','old-school','Tape Deck','otis','funk',1984,104,'warm'),
 ('90s_1.mp3','boom-bap','Concrete Dreams','tez','boom-bap',1990,92,'gritty'),
 ('90s_2.mp3','boom-bap','Midnight Cypher','otis','west-coast',1990,94,'laid-back'),
 ('90s_3.mp3','boom-bap','Jazz on the Corner','otis','jazz-rap',1990,88,'reflective'),
 ('2000_chilll.mp3','southern','Southern Breeze','tez','southern',2000,90,'laid-back'),
 ('cash_money.mp3','southern','Cash Money','metro','crunk',2000,96,'energetic'),
 ('rab_beat.mp3','commercial','Radio Days','metro','commercial',2000,102,'upbeat'),
 ('2010_chill.mp3','melodic','After Hours','tez','melodic',2010,128,'reflective'),
 ('2020s.mp3','trap','New Decade','metro','trap',2020,140,'energetic'),
 ('2026_2.mp3','trap','Future District','metro','modern-trap',2026,144,'dark'),
 ('modern_chill.mp3','melodic','Quiet City','tez','melodic',2021,130,'laid-back'),
 ('modern_3.mp3','trap','Cross Traffic','metro','experimental',2021,142,'energetic'),
 ('rap_synth.mp3','old-school','Neon Circuit','tez','electro',1984,110,'dark'),
 ('drillin_1.mp3','drill','Cold Pavement','otis','drill',2016,142,'gritty'),
 ('drilling.mp3','drill','Night Shift','metro','drill',2016,140,'dark'),
 ('chill_beats (1).mp3','melodic','Window Seat','tez','melodic',2010,124,'reflective'),
 ('chill_beats.mp3','boom-bap','Slow Sunday','otis','jazz-rap',1990,86,'warm'),
 ('underground_beat.mp3','boom-bap','Below Street Level','otis','boom-bap',1990,92,'gritty'),
 ('Untitled_Dec_19_2026_2256.mp3','trap','Late Session','metro','early-trap',2003,136,'dark'),
 ('Freestyle.mp3','old-school','Open Floor','tez','breakbeats',1984,98,'energetic'),
 ('radio_free_style.mp3','commercial','On Air','metro','commercial',2000,100,'upbeat'),
 ('Freestyle_beat.mp3','boom-bap','No Written Bars','tez','boom-bap',1990,90,'gritty'),
 ('Untitled.mp3','southern','Unmarked Tape','tez','southern',1990,92,'warm'),
 ('revenge_of_syth.mp3','old-school','Revenge of Synth','otis','electro',1984,108,'dark'),
 ('synthwave_1.mp3','old-school','Night Drive','otis','electro',1984,112,'reflective'),
 ('sadd_beat.mp3','melodic','Rain on Glass','tez','melodic',2010,120,'reflective'),
]

def main():
    audio = ROOT / 'assets/audio'
    for folder in ['old-school','boom-bap','southern','commercial','trap','melodic','drill']:
        (audio/'instrumentals'/folder).mkdir(parents=True, exist_ok=True)
    for folder in ['soundtrack','ambient','sfx','metadata']:
        (audio/folder).mkdir(parents=True, exist_ok=True)
    rows = []
    for i, (filename,folder,title,producer,genre,year,bpm,mood) in enumerate(TRACKS):
        slug = title.lower().replace(' ', '-')
        target = audio/'instrumentals'/folder/(slug+'.mp3')
        shutil.copy2(SOURCE/filename,target)
        rows.append(dict(id=f'beat_{slug.replace("-", "_")}', title=title,
            file=target.relative_to(ROOT/'assets').as_posix(), sourceFilename=filename,
            producerId=producer, genre=genre, bpm=bpm, key=None, mood=[mood],
            energy=45+(i%5)*10, productionQuality=65+(i%6)*4, rhythmicComplexity=30+(i%5)*10,
            eraFrom=year, eraTo=None, price={'tez':150,'otis':450,'metro':2500}[producer]+(i%4)*50,
            previewStartSeconds=0, previewDurationSeconds=20, beatOffsetSeconds=0,
            loopStartSeconds=0, loopEndSeconds=None, timingStatus='estimated-needs-review',
            license={'source':'user-supplied','status':'pending-review'}))
    (audio/'metadata/instrumentals.json').write_text(json.dumps(rows, indent=2)+'\n',encoding='utf-8')
    shutil.copy2(SOURCE/'menu_music_2.mp3',audio/'soundtrack/menu-music.mp3')
    print(f'Imported {len(rows)} instrumentals and 1 menu track.')

if __name__ == '__main__':
    main()
