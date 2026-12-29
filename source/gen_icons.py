from PIL import Image

src = Image.open('src/photos/logo.jpg').convert('RGB')
corner = src.getpixel((4, 4))
print('corner colour', corner)

def square(size):
    return src.resize((size, size), Image.LANCZOS)

square(192).save('static/icon-192.png')
square(512).save('static/icon-512.png')
square(180).save('static/apple-touch-icon.png')

mask = Image.new('RGB', (512, 512), corner)
inner = src.resize((int(512 * 0.76), int(512 * 0.76)), Image.LANCZOS)
off = (512 - inner.width) // 2
mask.paste(inner, (off, off))
mask.save('static/icon-maskable-512.png')

src.resize((64, 64), Image.LANCZOS).save('static/favicon.ico', sizes=[(64, 64), (32, 32), (16, 16)])
print('icons done')
