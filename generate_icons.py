import zlib
import struct
import math
import os

def write_png(width, height, pixels, filename):
    # Signature
    png = bytearray([137, 80, 78, 71, 13, 10, 26, 10])
    
    # IHDR chunk: width, height, bit depth (8), color type (6 = RGBA), compression, filter, interlace
    ihdr_data = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png += struct.pack(">I", 13) + b"IHDR" + ihdr_data + struct.pack(">I", zlib.crc32(b"IHDR" + ihdr_data))
    
    # IDAT chunk
    idat_raw = bytearray()
    for y in range(height):
        idat_raw.append(0) # Filter type 0 (None)
        for x in range(width):
            r, g, b, a = pixels[y * width + x]
            idat_raw.extend([r, g, b, a])
            
    idat_comp = zlib.compress(idat_raw)
    png += struct.pack(">I", len(idat_comp)) + b"IDAT" + idat_comp + struct.pack(">I", zlib.crc32(b"IDAT" + idat_comp))
    
    # IEND chunk
    png += struct.pack(">I", 0) + b"IEND" + struct.pack(">I", zlib.crc32(b"IEND"))
    
    with open(filename, "wb") as f:
        f.write(png)

def generate_icon_pixels(size):
    pixels = []
    center = size / 2.0
    radius = size * 0.4
    
    # Crescent moon cutout offsets
    moon_offset_x = size * 0.12
    moon_offset_y = -size * 0.05
    moon_radius = size * 0.38
    
    for y in range(size):
        for x in range(size):
            dx = x + 0.5 - center
            dy = y + 0.5 - center
            dist = math.sqrt(dx*dx + dy*dy)
            
            if dist <= radius:
                cx = x + 0.5 - (center + moon_offset_x)
                cy = y + 0.5 - (center + moon_offset_y)
                cutout_dist = math.sqrt(cx*cx + cy*cy)
                
                if cutout_dist > moon_radius:
                    # Inside crescent moon
                    # Anti-aliasing for the outer edge
                    edge_dist = radius - dist
                    alpha_outer = min(255, max(0, int(edge_dist * 255.0 * 1.5)))
                    
                    # Anti-aliasing for the inner cutout edge
                    cutout_edge = cutout_dist - moon_radius
                    alpha_inner = min(255, max(0, int(cutout_edge * 255.0 * 1.5)))
                    
                    final_alpha = int((alpha_outer * alpha_inner) / 255.0)
                    
                    # Yellow color with dark blue shadow gradient for nice styling
                    r = 255
                    g = int(200 + 55 * (x / size))
                    b = int(50 + 100 * (y / size))
                    pixels.append((r, g, b, final_alpha))
                else:
                    pixels.append((0, 0, 0, 0))
            else:
                pixels.append((0, 0, 0, 0))
    return pixels

if __name__ == "__main__":
    os.makedirs("icons", exist_ok=True)
    write_png(16, 16, generate_icon_pixels(16), "icons/icon-16.png")
    write_png(48, 48, generate_icon_pixels(48), "icons/icon-48.png")
    write_png(128, 128, generate_icon_pixels(128), "icons/icon-128.png")
    print("Extension icons generated successfully in icons/ directory!")
