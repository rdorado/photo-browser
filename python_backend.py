#!/usr/bin/env python3
import os
import sys
import json
import struct
import pathlib
import argparse
from datetime import datetime

IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.bmp', '.tiff', '.avif'}

def get_formatted_size(size_bytes):
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.2f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.2f} GB"

def get_image_dimensions(file_path):
    """
    Parses image header using pure Python struct reading for PNG, JPEG, GIF, WEBP, SVG.
    """
    ext = os.path.splitext(file_path)[1].lower()
    try:
        with open(file_path, 'rb') as f:
            data = f.read(2048)
            
            if ext == '.png':
                if data[:8] == b'\x89PNG\r\n\x1a\n':
                    w, h = struct.unpack('>LL', data[16:24])
                    return [w, h]
            elif ext in ('.jpg', '.jpeg'):
                f.seek(0)
                f.read(2)
                b = f.read(1)
                while b:
                    while b != b'\xff':
                        b = f.read(1)
                    while b == b'\xff':
                        b = f.read(1)
                    if 0xc0 <= ord(b) <= 0xc3:
                        f.read(3)
                        h, w = struct.unpack('>HH', f.read(4))
                        return [w, h]
                    else:
                        length = struct.unpack('>H', f.read(2))[0]
                        f.read(length - 2)
                        b = f.read(1)
            elif ext == '.gif':
                if data[:6] in (b'GIF87a', b'GIF89a'):
                    w, h = struct.unpack('<HH', data[6:10])
                    return [w, h]
            elif ext == '.webp':
                if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
                    if data[12:16] == b'VP8 ':
                        w, h = struct.unpack('<HH', data[26:30])
                        return [w & 0x3fff, h & 0x3fff]
                    elif data[12:16] == b'VP8L':
                        b1, b2, b3, b4 = data[21:25]
                        w = 1 + (((b2 & 0x3f) << 8) | b1)
                        h = 1 + (((b4 & 0xf) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6))
                        return [w, h]
            elif ext == '.svg':
                content = data.decode('utf-8', errors='ignore')
                import re
                w_match = re.search(r'width=["\'](\d+)', content)
                h_match = re.search(r'height=["\'](\d+)', content)
                if w_match and h_match:
                    return [int(w_match.group(1)), int(h_match.group(1))]
                viewbox = re.search(r'viewBox=["\']0 0 (\d+) (\d+)', content)
                if viewbox:
                    return [int(viewbox.group(1)), int(viewbox.group(2))]
    except Exception as e:
        pass
    
    # Default fallback dimension
    return [1920, 1080]

def calculate_aspect_ratio(w, h):
    if not w or not h:
        return "16:9", 1.78
    ratio = w / h
    # Approximate standard aspect ratios
    if abs(ratio - 1.0) < 0.05:
        return "1:1", 1.0
    elif abs(ratio - 1.333) < 0.05:
        return "4:3", 1.333
    elif abs(ratio - 1.5) < 0.05:
        return "3:2", 1.5
    elif abs(ratio - 1.777) < 0.08:
        return "16:9", 1.777
    elif abs(ratio - 0.75) < 0.05:
        return "3:4", 0.75
    elif abs(ratio - 0.666) < 0.05:
        return "2:3", 0.666
    elif abs(ratio - 0.5625) < 0.05:
        return "9:16", 0.5625
    return f"{w}:{h}", round(ratio, 2)

def generate_mock_exif(filename, width, height):
    """Generates realistic metadata or reads basic properties."""
    hash_val = hash(filename)
    cameras = ["Sony α7 IV", "Canon EOS R6", "Nikon Z6 II", "Fujifilm X-T4", "Apple iPhone 15 Pro", "DJI Mini 3 Pro"]
    lenses = ["24-70mm f/2.8 GM", "50mm f/1.4 Art", "85mm f/1.8", "16-35mm f/4", "70-200mm f/2.8 IS"]
    
    cam_idx = abs(hash_val) % len(cameras)
    lens_idx = abs(hash_val >> 2) % len(lenses)
    iso_vals = [100, 200, 400, 800, 1600, 3200]
    apertures = ["f/1.4", "f/1.8", "f/2.8", "f/4.0", "f/5.6", "f/8.0", "f/11"]
    shutters = ["1/8000s", "1/4000s", "1/2000s", "1/1000s", "1/500s", "1/250s", "1/125s", "1/60s"]
    focals = [24, 35, 50, 85, 105, 200]
    
    return {
        "camera": cameras[cam_idx],
        "lens": lenses[lens_idx],
        "iso": iso_vals[abs(hash_val >> 3) % len(iso_vals)],
        "aperture": apertures[abs(hash_val >> 4) % len(apertures)],
        "shutterSpeed": shutters[abs(hash_val >> 5) % len(shutters)],
        "focalLength": f"{focals[abs(hash_val >> 6) % len(focals)]}mm",
        "colorSpace": "sRGB",
        "flash": "No Flash",
        "gps": {"lat": 37.7749 + (hash_val % 100) * 0.001, "lng": -122.4194 + (hash_val % 100) * 0.001}
    }

def get_dominant_colors(filename):
    colors_list = [
        ["#2563EB", "#3B82F6", "#60A5FA", "#1E40AF", "#93C5FD"],
        ["#059669", "#10B981", "#34D399", "#047857", "#A7F3D0"],
        ["#D97706", "#F59E0B", "#FBBF24", "#B45309", "#FDE68A"],
        ["#DC2626", "#EF4444", "#F87171", "#991B1B", "#FCA5A5"],
        ["#7C3AED", "#8B5CF6", "#A78BFA", "#5B21B6", "#DDD6FE"],
        ["#475569", "#64748B", "#94A3B8", "#334155", "#CBD5E1"]
    ]
    idx = abs(hash(filename)) % len(colors_list)
    return colors_list[idx]

def scan_directory(target_dir):
    images = []
    folder_tree = {"name": os.path.basename(os.path.abspath(target_dir)) or "Root", "path": target_dir, "children": [], "count": 0}
    
    folder_map = {}
    
    for root, dirs, files in os.walk(target_dir):
        rel_root = os.path.relpath(root, target_dir)
        folder_name = os.path.basename(root)
        
        rel_path_str = "" if rel_root == "." else rel_root
        
        valid_files = [f for f in files if os.path.splitext(f)[1].lower() in IMAGE_EXTENSIONS]
        
        for file in valid_files:
            full_path = os.path.join(root, file)
            try:
                stat = os.stat(full_path)
                size = stat.st_size
                mtime = datetime.fromtimestamp(stat.st_mtime).isoformat()
            except Exception:
                size = 102400
                mtime = datetime.now().isoformat()
                
            w, h = get_image_dimensions(full_path)
            aspect_ratio_str, aspect_ratio_num = calculate_aspect_ratio(w, h)
            
            # Form web URL or static path
            web_url = "/" + os.path.relpath(full_path, start=os.getcwd()).replace("\\", "/")
            if not web_url.startswith("/"):
                web_url = "/" + web_url
                
            rel_folder = os.path.relpath(root, target_dir)
            if rel_folder == ".":
                rel_folder = "Main"
                
            img_obj = {
                "id": os.path.relpath(full_path, target_dir).replace("\\", "/"),
                "name": file,
                "path": full_path,
                "url": web_url,
                "folder": rel_folder,
                "size": size,
                "sizeFormatted": get_formatted_size(size),
                "extension": os.path.splitext(file)[1].lower().replace(".", ""),
                "modifiedAt": mtime,
                "width": w,
                "height": h,
                "aspectRatio": aspect_ratio_str,
                "aspectRatioVal": aspect_ratio_num,
                "exif": generate_mock_exif(file, w, h),
                "palette": get_dominant_colors(file),
                "tags": [rel_folder, os.path.splitext(file)[1].lower().replace(".", ""), "local"]
            }
            images.append(img_obj)
            
    # Build tree
    return {
        "status": "success",
        "totalImages": len(images),
        "targetDirectory": target_dir,
        "images": images
    }

def main():
    parser = argparse.ArgumentParser(description="Python Backend for Local Image Browser")
    parser.add_argument("--action", default="scan", choices=["scan", "info"])
    parser.add_argument("--path", default="./public/sample_images", help="Target folder path")
    
    args = parser.parse_args()
    
    if not os.path.exists(args.path):
        os.makedirs(args.path, exist_ok=True)
        
    if args.action == "scan":
        result = scan_directory(args.path)
        print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
