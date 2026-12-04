"""Turn three captured views into compact palette meshes for the instant film."""
import argparse
from itertools import groupby
import json
from pathlib import Path

from PIL import Image, ImageEnhance


def plate(source,width):
    height=round(width*16/9)
    image=Image.frombytes("RGBA",(width,height),source.read_bytes())
    image=image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert("RGB")
    mid=height//2
    image=image.crop((0,mid-width//2,width,mid+width//2))
    image=ImageEnhance.Contrast(image).enhance(1.11)
    image=ImageEnhance.Brightness(image).enhance(1.17)
    return image.resize((72,72),Image.Resampling.LANCZOS)


def encode(image):
    indexed=image.quantize(colors=28,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    raw=indexed.getpalette()[:28*3]
    palette=[raw[i:i+3] for i in range(0,len(raw),3)]
    width,height=indexed.size
    indexes=indexed.tobytes()
    runs={}
    for y in range(height):
        x=0
        for color,pixels in groupby(indexes[y*width:(y+1)*width]):
            count=sum(1 for _ in pixels)
            runs.setdefault(color,[]).append((y,x,x+count))
            x+=count
    return dict(size=image.size,palette=palette,runs=runs)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory",type=Path)
    cli.add_argument("output",type=Path)
    cli.add_argument("--width",type=int,default=180)
    opts=cli.parse_args()
    plates=[plate(opts.directory/f"plate-{i}.rgba",opts.width) for i in range(3)]
    opts.output.write_text(json.dumps([encode(image) for image in plates],separators=(",",":"))+"\n")
    proof=Image.new("RGB",(432,144))
    for i,image in enumerate(plates):
        proof.paste(image.resize((144,144)),(144*i,0))
    proof.save(opts.directory/"exposure-proof.jpg",quality=92)
