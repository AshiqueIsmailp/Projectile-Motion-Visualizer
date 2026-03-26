import math
import os
import time

def dda_draw_line(grid, x1, y1, x2, y2, char='*'):
    """
    Step 6: DDA Line Drawing Algorithm in Python
    Plots characters into a 2D grid
    """
    dx = x2 - x1
    dy = y2 - y1
    
    steps = max(abs(dx), abs(dy))
    if steps == 0:
        if 0 <= round(y1) < len(grid) and 0 <= round(x1) < len(grid[0]):
            grid[round(y1)][round(x1)] = char
        return

    x_inc = dx / steps
    y_inc = dy / steps
    
    x = x1
    y = y1
    
    for _ in range(int(steps) + 1):
        # Round coordinates to nearest integer for grid indexing
        grid_x = int(round(x))
        grid_y = int(round(y))
        
        # Check boundaries
        if 0 <= grid_y < len(grid) and 0 <= grid_x < len(grid[0]):
            grid[grid_y][grid_x] = char
            
        x += x_inc
        y += y_inc

def generate_points(u, theta_deg, g, dt):
    """Calculate projectile points (mathematical)"""
    theta_rad = math.radians(theta_deg)
    pts = []
    t = 0
    y = 0
    while y >= 0:
        x = u * math.cos(theta_rad) * t
        y = u * math.sin(theta_rad) * t - 0.5 * g * t**2
        if y < 0:
            # Final point where y=0
            t_end = (2 * u * math.sin(theta_rad)) / g
            x_end = u * math.cos(theta_rad) * t_end
            pts.append((x_end, 0))
            break
        pts.append((x, y))
        t += dt
    return pts

def run_visualizer():
    print("--- Projectile Motion Visualizer (Terminal) ---")
    print("Algorithm: DDA Line Drawing")
    print("-" * 40)
    
    try:
        u = float(input("Enter Initial Velocity (u) [default 50]: ") or 50)
        theta = float(input("Enter Launch Angle (theta) in degrees [default 45]: ") or 45)
        g = float(input("Enter Gravity (g) [default 9.8]: ") or 9.8)
    except ValueError:
        print("Invalid input. Using defaults.")
        u, theta, g = 50, 45, 9.8
    
    dt = 0.1
    math_pts = generate_points(u, theta, g, dt)
    
    # Terminal Grid Setup
    cols = 80
    rows = 24
    grid = [[' ' for _ in range(cols)] for _ in range(rows)]
    
    # Calculate Scaling
    max_x = math_pts[-1][0]
    max_y = max(p[1] for p in math_pts)
    
    scale_x = (cols - 5) / max_x if max_x > 0 else 1
    scale_y = (rows - 5) / max_y if max_y > 0 else 1
    
    # Use uniform scale for accuracy if desired, 
    # but for terminal visualization, we often stretch to fit.
    # We'll use independent scales to fill the screen nicely.
    
    # Map and Draw using DDA
    # Origin is at (2, rows - 2)
    origin_x = 2
    origin_y = rows - 2
    
    screen_pts = []
    for px, py in math_pts:
        sx = origin_x + (px * scale_x)
        sy = origin_y - (py * scale_y)
        screen_pts.append((sx, sy))
        
    for i in range(len(screen_pts) - 1):
        p1 = screen_pts[i]
        p2 = screen_pts[i+1]
        dda_draw_line(grid, p1[0], p1[1], p2[0], p2[1], char='*')
        
    # Draw Axes
    for r in range(rows):
        if 0 <= origin_x < cols:
            grid[r][origin_x] = '|'
    for c in range(cols):
        grid[origin_y][c] = '-'
    grid[origin_y][origin_x] = '+'

    # Render Visualizer
    os.system('cls' if os.name == 'nt' else 'clear')
    print(f"\nProjectile Parameters: u={u}, theta={theta}, g={g}")
    print(f"Max Height: {max_y:.2f} m | Range: {max_x:.2f} m\n")

    for row in grid:
        print("".join(row))
        
    print("\nSimulation complete. (DDA Algorithm implemented)")

if __name__ == "__main__":
    run_visualizer()
