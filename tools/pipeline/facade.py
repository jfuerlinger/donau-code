"""Generate an original repeating window texture."""
import subprocess,sys,platform
from PIL import Image,ImageDraw
img=Image.new("RGB",(256,256),"#fff0dd")
d=ImageDraw.Draw(img)
d.rectangle((0,234,255,255),fill="#d1c5bf")
d.rectangle((41,44,213,196),fill="#aa9894")
for i in range(140):
    d.line((48,52+i,206,52+i),fill=(43+i//2,52+i//2,79+i//2))
d.polygon([(49,184),(130,52),(158,52),(78,184)],fill="#758396")
d.rectangle((124,52,130,191),fill="#e1dfd5")
d.rectangle((48,93,206,98),fill="#e1dfd5")
d.rectangle((34,189,220,198),fill="#fffaf0")
img.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save('raw/window.png')
subprocess.run(['node','-e',"""const f=require('@gpu-tex-enc/basis').generate('raw/window.png','ETC1S',true,['-mipmap','-q','190']);require('node:fs').copyFileSync(f,'public/window.ktx2')"""],check=True)
