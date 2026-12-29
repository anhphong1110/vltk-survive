from PIL import Image, ImageDraw, ImageFont

from paint import DESIGN, HERE, dao
from validate import AIMS, ART, Atlas, verify


MOSS = (70, 75, 60)
PREVIEWS = HERE / 'review'


def compose(atlas, motion, i, step=0, staff=False, armed=True, aim=0, registered=False):
    result = Image.new('RGBA', (368 if registered else 320, 312))
    weapon = 'staff' if staff else 'weapon'
    keys = []
    for part in (['lower','upper',weapon] if armed else ['lower','upper']):
        action = step if part == 'lower' and motion in ('run', 'runCast') else motion
        keys.append(f'{part}/{aim}/{action}/{i}' + ('/0' if part == 'staff' else ''))
    for key in sorted(keys, key=lambda k: atlas.cells[k].get('order',0)):
        x, y = atlas.hip(key)
        center = 184 if registered else {0:132,4:188}.get(aim,160)
        result.alpha_composite(atlas.image(key, step), (center-x, 156-y))
    return result


def animate(sprites, name, rate):
    w, h = 256, 288
    strip = Image.new('RGB', (w*len(sprites), h), MOSS)
    for i, sprite in enumerate(sprites):
        strip.paste(sprite, (i*w+(w-sprite.width)//2, -12), sprite)
    pal = strip.quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    frames = [strip.crop((i*w, 0, (i+1)*w, h)).quantize(palette=pal, dither=Image.Dither.NONE)
              for i in range(len(sprites))]
    times = [10*round(i*100/rate) for i in range(len(sprites)+1)]
    frames[0].save(PREVIEWS / name, save_all=True, append_images=frames[1:],
                   duration=[b-a for a, b in zip(times, times[1:])], loop=0, optimize=False)


def sheet(atlas):
    page = Image.new('RGB', (2112, 1940), MOSS)
    draw = ImageDraw.Draw(page)
    try:
        font = ImageFont.truetype('Arial Bold.ttf', 18)
    except OSError:
        font = ImageFont.load_default(size=18)

    def label(x, y, text):
        draw.text((x,y), text, fill=(231,213,170), font=font)

    label(42, 26, '01   /   TÔ YẾN     +     LIỆT HỎA ĐƯỜNG                              DESIGN   /   0 - 7')
    turn = Image.open(DESIGN / 'turnaround.png')
    for i in range(8):
        x, y = i%4*256, i//4*512
        figure = turn.crop((x,y,x+256,y+512))
        page.paste(figure, (i*256+32, 45), figure)
    label(42, 565, '02   /   RUN   +   14 FPS')
    label(42, 836, '03   /   BACKSTEP')
    label(42, 1116, '04   /   RUN CAST')
    label(42, 1400, '05   /   CAST')
    label(935, 1400, '06   /   DASH')
    label(1360, 1400, '07   /   TRƯƠNG CỔ    +    TÔ YẾN     /     SAME HEIGHT')
    for row, (motion, step) in enumerate([('run', 0), ('run', 4), ('runCast', 0)]):
        sprites = [compose(atlas, motion, i, step) for i in range(8)]
        for i, sprite in enumerate(sprites):
            page.paste(sprite, (i*256+9, 552+row*276), sprite)
    for i in range(4):
        sprite = compose(atlas, 'cast', i) if i < 3 else compose(atlas, 'dash', 0)
        page.paste(sprite, (i*296+10, 1390), sprite)
    label(42, 1665, '08   /   IDLE')
    for i in range(4):
        sprite = compose(atlas, 'idle', i)
        page.paste(sprite, (i*296+10, 1620), sprite)
    for i, character in enumerate([Atlas(ART / 'hero'), atlas]):
        sprite = compose(character, 'idle', 0, staff=i==0)
        body = compose(character, 'idle', 0, armed=False)
        _, top, _, bottom = body.getbbox()
        ratio = 328/(bottom-top)
        cut = sprite.crop(sprite.getbbox())
        cut = cut.resize((round(cut.width*ratio), round(cut.height*ratio)), Image.Resampling.LANCZOS)
        page.paste(cut, (1480+290*i-cut.width//2, 1820-cut.height), cut)
    blade = dao.image.resize((525,110), Image.Resampling.LANCZOS)
    page.paste(blade, (1360,1827), blade)
    page.save(PREVIEWS / 'toyen-pilot.png')


def contact(atlas, aims):
    names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE']
    page = Image.new('RGB', (1360*len(aims), 2760), MOSS)
    draw = ImageDraw.Draw(page)
    try:
        font = ImageFont.truetype('Arial Bold.ttf', 18)
    except OSError:
        font = ImageFont.load_default(size=18)
    for col, aim in enumerate(aims):
        left = col*1360
        for row in range(10):
            y = row*276
            step = (row-1)%8
            text = f'RUN   /   STEP {step}   /   {names[(aim+step)%8]}'
            poses = [('run', i) for i in range(8)]
            if row == 0:
                text = 'IDLE   1-4                         CAST   5-7                         DASH   8'
                poses = [('idle',i) for i in range(4)] + [('cast',i) for i in range(3)] + [('dash',0)]
            if row == 9:
                text = 'RUN CAST   /   STEP 0'
                poses = [('runCast',i) for i in range(8)]
            label = f'AIM {aim}   /   {names[aim]}         {text}'
            draw.line((left+15,y+4,left+1340,y+4), fill=(119,117,85))
            draw.text((left+18,y+13), label, font=font, fill=(243,218,165))
            sprites = [compose(atlas, motion, i, step, aim=aim) for motion, i in poses]
            for i, sprite in enumerate(sprites):
                resized = sprite.resize((224,218), Image.Resampling.LANCZOS)
                page.paste(resized, (left+170*i-27, y+39), resized)
    page.save(PREVIEWS / ('toyen-aims-'+'-'.join(map(str, aims))+'.png'))


def comparison(atlas):
    page = Image.new('RGB', (2576, 1192), MOSS)
    draw = ImageDraw.Draw(page)
    try:
        font = ImageFont.truetype('Arial Bold.ttf', 19)
    except OSError:
        font = ImageFont.load_default(size=19)
    ink = (241,216,166)
    draw.text((22,18), 'TÔ YẾN', font=font, fill=ink)
    for aim, direction in enumerate(('E','SE','S','SW','W','NW','N','NE')):
        x = 302+300*aim
        draw.text((x,28), f'{aim}   /   {direction}', font=font, anchor='mm', fill=ink)
        for row, (action,i) in enumerate((('idle',0),('cast',1),('run',0),('run',4))):
            y = 52+row*284
            if aim == 0:
                draw.line((20,y,page.width-20,y), fill=(119,117,85))
                draw.text((20,y+126), f'{action.upper()}  /  {i}', font=font, fill=ink)
            sprite = compose(atlas,action,i,aim=aim,registered=True)
            page.paste(sprite,(x-184,y-28),sprite)
    page.resize((3864,1788), Image.Resampling.LANCZOS).save(PREVIEWS / 'toyen-all.png')
    turn = [compose(atlas,'idle',i,aim=aim,registered=True) for aim in AIMS for i in range(4)]
    animate(turn,'toyen-turn.gif',10)
    for aim in AIMS:
        poses = [compose(atlas,'run',i,aim=aim,registered=True) for i in range(8)]
        animate(poses,f'toyen-run-{aim}.gif',14)


if __name__ == '__main__':
    PREVIEWS.mkdir(exist_ok=True)
    atlas = verify()
    sheet(atlas)
    contact(atlas, (0,2,6))
    comparison(atlas)
