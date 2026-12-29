from functools import lru_cache
from math import degrees, radians
from cmath import phase, rect
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter


HERE = Path(__file__).resolve().parent
DESIGN = HERE / 'design'
KIT = Image.open(DESIGN / 'parts.png').convert('RGBA')
KIT.putalpha(KIT.getchannel('A').point(lambda v: max(0, min(255, (v-14)*1.12))))
LAYOUT = {'upper': (240, 176, 130), 'lower': (240, 192, 44), 'weapon': (352, 248, 148)}


@lru_cache(maxsize=1)
def matte():
    rgb = np.array(Image.open(DESIGN / 'views.png').convert('RGB'), dtype=float)
    minimum = Image.fromarray(rgb.min(axis=2).astype('uint8'))
    inner = np.array(minimum.filter(ImageFilter.MinFilter(5)), dtype=float)
    alpha = np.clip((242-rgb.min(axis=2))/np.maximum(48, 236-inner), 0, 1)
    paper = (rgb.min(axis=2) > 217) & (np.ptp(rgb,axis=2) < 11)
    edge = Image.fromarray(paper.astype('uint8')).filter(ImageFilter.MaxFilter(5))
    alpha[np.asarray(edge) == 0] = 1
    alpha[rgb.min(axis=2) < 60] = 1
    rgb = 250 + (rgb-250) / np.maximum(alpha[:, :, None], .01)
    edge_hair = (np.asarray(edge) > 0) & (inner < 65) & (np.ptp(rgb,axis=2) < 35)
    rgb[edge_hair] = np.minimum(rgb[edge_hair], 68)
    cut = Image.fromarray(np.clip(np.dstack((rgb, alpha*255)), 0, 255).astype('uint8'))
    out = Image.new('RGBA', (4*256, 2*512))
    for i in range(8):
        x, y = i%4*384, i//4*512
        view = cut.crop((x, y, x+384, y+512))
        bounds = view.getchannel('A').point(lambda v: 255 if v > 75 else 0).getbbox()
        view = view.crop(bounds)
        out.alpha_composite(view, (i%4*256+(256-view.width)//2, y+492-view.height))
    out.save(DESIGN / 'turnaround.png')
    return cut


class Piece:
    def __init__(self, box, path=None, image=KIT):
        x, y, _, _ = box
        self.offset = complex(x, y)
        self.image = image.crop(box)
        if path:
            mask = Image.new('L', self.image.size)
            ImageDraw.Draw(mask).polygon([(u-x, v-y) for u, v in path], 255)
            self.image.putalpha(ImageChops.multiply(mask, self.image.getchannel('A')))

    def clean_hair(self):
        pixels = np.array(self.image)
        alpha = pixels[:,:,3].astype(float)
        edge = alpha < 240
        pixels[edge,:3] = np.minimum(pixels[edge,:3], (60,47,40))
        pixels[:,:,3] = np.clip((alpha-55)*1.34, 0, 255)
        self.image = Image.fromarray(pixels)
        return self


def turn(angle):
    return rect(1, radians(angle))


def point(p):
    return dict(x=round(p.real), y=round(p.imag))


@lru_cache(maxsize=64)
def shade(piece, value, mirror):
    im = piece.image
    if mirror:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return ImageEnhance.Brightness(im).enhance(value) if value != 1 else im


class Layer:
    def __init__(self, name):
        w, h, y = LAYOUT[name]
        self.hip = w//2 + y*1j
        self.canvas = Image.new('RGBA', (2*w, 2*h))
        self.data = {'hip': point(self.hip)}

    def paste(self, piece, pivot, target, rotation=0, scale=1, width=1, light=1, mirror=False):
        im = shade(piece, light, mirror)
        src = pivot-piece.offset
        if mirror:
            src = im.width-src.real+src.imag*1j
        p = self.hip*2 + target/2
        z = turn(rotation)*scale/2
        corners = [p + z*((x-src.real)*width + (y-src.imag)*1j)
                   for x in (0, im.width) for y in (0, im.height)]
        left = int(min(c.real for c in corners))-2
        top = int(min(c.imag for c in corners))-2
        size = (int(max(c.real for c in corners))-left+3,
                int(max(c.imag for c in corners))-top+3)
        origin = (complex(left, top)-p)/z
        a = 1/z
        matrix = (a.real/width, -a.imag/width, origin.real/width+src.real,
                  a.imag, a.real, origin.imag+src.imag)
        floating = im.transform(size, Image.Transform.AFFINE, matrix, Image.Resampling.BICUBIC)
        self.canvas.alpha_composite(floating, (left, top))

    def bone(self, piece, a, b, start, stop, thickness, light=1, mirror=False):
        axis = b-a
        if mirror:
            axis = -axis.conjugate()
        z = (stop-start)/axis
        self.paste(piece, a, start, degrees(phase(z)), abs(z), thickness/abs(z), light, mirror)

    def finish(self):
        image = self.canvas.resize(tuple(d//2 for d in self.canvas.size), Image.Resampling.LANCZOS)
        alpha = image.getchannel('A').point(lambda v: 0 if v < 6 else v)
        original = image.convert('RGB')
        sharpen = original.filter(ImageFilter.UnsharpMask(1.1, 65, 5))
        rgb = Image.composite(sharpen, original, alpha.filter(ImageFilter.MinFilter(3)))
        rgb.putalpha(alpha)
        return rgb, self.data


head = Piece((137, 104, 253, 245),
             [(160,111),(247,110),(247,240),(198,242),(154,224),(144,181),(147,148)])
hair = Piece((45, 104, 172, 400),
             [(167,115),(158,137),(148,155),(132,224),(106,303),(112,396),(46,392),(46,104)]).clean_hair()
torso = Piece((1295, 342, 1495, 720),
              [(1296,346),(1494,346),(1493,717),(1464,717),(1448,589),(1440,719),
               (1365,660),(1380,583),(1356,579),(1296,512)])
short_tail = Piece((12, 402, 191, 670),
                   [(158,406),(179,406),(131,503),(71,592),(18,663),(14,590)])
long_tail = Piece((12, 402, 191, 744),
                  [(168,406),(190,407),(169,464),(150,485),(106,642),(52,737),(23,734),
                   (70,592),(129,502)])
pelvis = Piece((1077, 431, 1187, 538),
               [(1083,449),(1108,433),(1161,433),(1182,459),(1178,510),
                (1142,533),(1098,523),(1082,498)])
hem = Piece((1296, 568, 1384, 722),
            [(1358,571),(1383,577),(1359,670),(1301,714),(1303,626)])
trousers = Piece((1033, 399, 1201, 689),
                  [(1035,571),(1094,430),(1142,415),(1176,441),(1196,602),(1187,635),
                   (1164,656),(1136,670),(1103,667),(1079,653),(1056,626)])
shin = Piece((1033, 548, 1201, 840),
             [(1044,660),(1063,618),(1094,592),(1139,589),(1166,603),(1180,633),(1180,672),
              (1140,720),(1141,824),(1070,835),(1052,681)])
boot = Piece((1061, 770, 1224, 890),
             [(1065,813),(1126,773),(1160,802),(1222,833),(1222,888),(1061,888)])
sleeve = Piece((883, 403, 1008, 587),
               [(899,509),(918,463),(949,439),(989,444),(1000,468),(997,582),(883,580)])
plate = Piece((893, 348, 1024, 471),
              [(894,351),(1023,351),(1023,430),(988,452),(952,443),(925,445),(906,470)])
wrap = Piece((899, 555, 984, 755),
             [(903,575),(922,561),(951,563),(969,580),(981,751),(901,751)])
dao = Piece((838, 140, 1520, 283))
