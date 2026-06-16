import os
import glob
from PIL import Image
import numpy as np

def process_images(directory):
    print(f"Processing images in {directory}")
    # Find all PNGs
    png_files = glob.glob(os.path.join(directory, "*.png"))
    
    if not png_files:
        print("No PNG files found.")
        return

    for png_path in png_files:
        try:
            print(f"Processing {png_path}...")
            img = Image.open(png_path).convert("RGBA")
            # White background removal (updated as requested)
            # Calculate distance from white
            data = np.array(img)
            r, g, b, a = data.T
            
            # Define what is "white" - reasonably high threshold
            white_threshold = 235
            is_white = (r > white_threshold) & (g > white_threshold) & (b > white_threshold)
            
            # Set alpha to 0 for white pixels
            data[..., 3][is_white.T] = 0
            
            # Convert back to image
            res_img = Image.fromarray(data)
            
            # Save as WebP
            webp_path = png_path.replace(".png", ".webp")
            res_img.save(webp_path, "WEBP")
            print(f"Saved {webp_path}")
            
            # Move original PNG to a 'raw' folder instead of deleting
            # raw_dir = os.path.join(directory, "raw_pngs") 
            # Use absolute path to project assets
            raw_dir = r"d:\Coding\DND_VTT2\public\assets\icons\generated\raw_pngs"
            os.makedirs(raw_dir, exist_ok=True)
            
            filename = os.path.basename(png_path)
            new_png_path = os.path.join(raw_dir, filename)
            
            # Handle potential name collisions
            if os.path.exists(new_png_path):
                os.remove(new_png_path)
                
            os.rename(png_path, new_png_path)
            print(f"Archived original to {new_png_path}")
            
        except Exception as e:
            print(f"Error processing {png_path}: {e}")

if __name__ == "__main__":
    # Artifacts directory
    target_dir = r"C:\Users\da_fi\.gemini\antigravity\brain\4e6aacf7-88b3-422a-af79-00c122fdc11d"
    process_images(target_dir)
