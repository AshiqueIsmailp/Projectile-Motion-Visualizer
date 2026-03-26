// DOM Elements
const canvas = document.getElementById('simulation-canvas');
const ctx = canvas.getContext('2d');

const velocityInput = document.getElementById('velocity');
const angleInput = document.getElementById('angle');
const gravityInput = document.getElementById('gravity');
const dtInput = document.getElementById('dt');

const velocityVal = document.getElementById('velocity-val');
const angleVal = document.getElementById('angle-val');
const gravityVal = document.getElementById('gravity-val');
const dtVal = document.getElementById('dt-val');

const statHeight = document.getElementById('stat-height');
const statRange = document.getElementById('stat-range');
const statTime = document.getElementById('stat-time');

const launchBtn = document.getElementById('launch-btn');
const resetBtn = document.getElementById('reset-btn');

// State
let isAnimating = false;
let animationId = null;
let points = [];
let currentPointIndex = 0;

// Update UI Values
function setupListeners() {
    const updateVal = (input, display) => {
        input.addEventListener('input', () => {
            display.textContent = input.value;
            if (!isAnimating) drawInitialState();
        });
    };

    updateVal(velocityInput, velocityVal);
    updateVal(angleInput, angleVal);
    updateVal(gravityInput, gravityVal);
    updateVal(dtInput, dtVal);

    launchBtn.addEventListener('click', startSimulation);
    resetBtn.addEventListener('click', resetSimulation);
    window.addEventListener('resize', resizeCanvas);
}

// Window Resize
function resizeCanvas() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
    if (!isAnimating) {
        if (points.length > 0 && currentPointIndex >= points.length - 1) {
            // Re-draw full trajectory if finished
            drawFullTrajectory();
        } else {
            drawInitialState();
        }
    }
}

// Draw Grid and Axis
function drawBackground() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Origin calculation (bottom-left)
    const originX = 50;
    const originY = canvas.height - 50;

    // Axes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    // Y-axis
    ctx.beginPath(); ctx.moveTo(originX, 0); ctx.lineTo(originX, canvas.height); ctx.stroke();
    // X-axis
    ctx.beginPath(); ctx.moveTo(0, originY); ctx.lineTo(canvas.width, originY); ctx.stroke();

    // Origin Point
    ctx.fillStyle = '#ff5555';
    ctx.beginPath();
    ctx.arc(originX, originY, 5, 0, Math.PI * 2);
    ctx.fill();

    return { originX, originY };
}

function drawInitialState() {
    drawBackground();
}

/**
 * Step 3: Generate Projectile Points
 */
function generateProjectilePoints(u, thetaDeg, g, dt, scale) {
    const thetaRad = thetaDeg * Math.PI / 180;
    const pts = [];
    let t = 0;
    let y = 0;

    while (y >= 0) {
        // x = u * cos(θ) * t
        let x = u * Math.cos(thetaRad) * t;
        // y = u * sin(θ) * t - 0.5 * g * t^2
        y = (u * Math.sin(thetaRad) * t) - (0.5 * g * t * t);

        if (y < 0) {
            // Let's accurately find the exact time it hits the ground (y=0) to close the parabola perfectly
            let tEnd = (2 * u * Math.sin(thetaRad)) / g;
            let finalX = u * Math.cos(thetaRad) * tEnd;
            pts.push({ x: finalX, y: 0, t: tEnd });
            break;
        }

        pts.push({ x: x, y: y, t: t });
        t += dt;

        // Safety break to prevent infinite loops if inputs are crazy
        if (pts.length > 5000) break;
    }
    return pts;
}

/**
 * Scale the coordinates to fit the canvas nicely
 */
function calculateScale(u, thetaDeg, g) {
    const thetaRad = thetaDeg * Math.PI / 180;
    // Max range = u^2 * sin(2θ) / g
    const range = (u * u * Math.sin(2 * thetaRad)) / g;
    // Max height = u^2 * sin^2(θ) / (2g)
    const height = (u * u * Math.pow(Math.sin(thetaRad), 2)) / (2 * g);

    // Available screen space
    const availWidth = canvas.width - 100;
    const availHeight = canvas.height - 100;

    // Scale is pixels per meter
    const scaleX = availWidth / range;
    const scaleY = availHeight / height;

    // Use the smaller scale so it fits both width and height symmetrically 
    // Wait, projectile might not be 1:1 visually, but it's okay to scale uniformly
    // for mathematical accuracy visually, let's pick uniform scaling based on max limit
    const scale = Math.min(scaleX, scaleY) * 0.9; // 90% of screen

    return { scale: Math.max(scale, 0.1), range, height }; // Ensure scale > 0
}

/**
 * Step 6: DDA Line Drawing Algorithm Implementation
 * This function manually plots points using small squares to simulate pixels
 */
function drawDDA(x1, y1, x2, y2) {
    let dx = x2 - x1;
    let dy = y2 - y1;

    let steps = Math.max(Math.abs(dx), Math.abs(dy));

    let Xinc = dx / steps;
    let Yinc = dy / steps;

    let x = x1;
    let y = y1;

    ctx.fillStyle = '#58a6ff'; // The dot color

    for (let i = 0; i <= steps; i++) {
        // Plot "pixel" (we use rounded 2x2 rectangle so it's visible on high res canvas)
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        x += Xinc;
        y += Yinc;
    }
}

function startSimulation() {
    if (isAnimating) return;

    const u = parseFloat(velocityInput.value);
    const theta = parseFloat(angleInput.value);
    const g = parseFloat(gravityInput.value);
    const dt = parseFloat(dtInput.value);

    // Calculations
    const { scale, range, height } = calculateScale(u, theta, g);
    const timeOfFlight = (2 * u * Math.sin(theta * Math.PI / 180)) / g;

    // Update stats UI
    statHeight.textContent = height.toFixed(2);
    statRange.textContent = range.toFixed(2);
    statTime.textContent = timeOfFlight.toFixed(2);

    // Generate Points (Mathematical)
    const mathPoints = generateProjectilePoints(u, theta, g, dt);

    // Map to Screen Coordinates
    const { originX, originY } = drawBackground();
    points = mathPoints.map(p => ({
        x: originX + (p.x * scale),
        y: originY - (p.y * scale) // Y is inverted in canvas
    }));

    isAnimating = true;
    currentPointIndex = 0;
    launchBtn.disabled = true;

    animateSimulation();
}

function animateSimulation() {
    if (currentPointIndex >= points.length - 1) {
        isAnimating = false;
        launchBtn.disabled = false;
        drawProjectileHeadsUp(points[points.length - 1]);
        return;
    }

    const p1 = points[currentPointIndex];
    const p2 = points[currentPointIndex + 1];

    // Use DDA to draw from p1 to p2
    drawDDA(p1.x, p1.y, p2.x, p2.y);

    // Optional: Draw a current position marker
    drawProjectileHeadsUp(p2, p1);

    currentPointIndex++;

    // Request next frame (using setTimeout to control speed, or requestAnimationFrame for smooth)
    // We use setTimeout here because DDA computes super fast and we want to see it draw line by line
    // visually pleasing delay (e.g., 20ms) as requested in Step 7
    setTimeout(() => {
        animationId = requestAnimationFrame(animateSimulation);
    }, 20);
}

// Draws the red ball indicating current position
let lastHeadState = null;
function drawProjectileHeadsUp(p, pOld = null) {
    ctx.save();
    // Overwrite the previous ball drawing using an off-screen trick or just redraw the dot

    ctx.fillStyle = '#ff5555';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff5555';
    ctx.fill();
    ctx.restore();
}

// Instantly draw full trajectory on resize if it finished earlier
function drawFullTrajectory() {
    const { originX, originY } = drawBackground();
    if (points.length < 2) return;

    for (let i = 0; i < points.length - 1; i++) {
        drawDDA(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
    }
    drawProjectileHeadsUp(points[points.length - 1]);
}

function resetSimulation() {
    if (animationId) cancelAnimationFrame(animationId);
    isAnimating = false;
    currentPointIndex = 0;
    points = [];
    launchBtn.disabled = false;

    statHeight.textContent = '0.0';
    statRange.textContent = '0.0';
    statTime.textContent = '0.0';

    drawBackground();
}

// Initialization
window.onload = () => {
    setupListeners();
    resizeCanvas(); // Will call drawBackground
};
