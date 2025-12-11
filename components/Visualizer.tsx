
import React, { useRef, useEffect } from 'react';

export type VisualizerMode = 'fractal' | 'cymatics';

interface VisualizerProps {
  analyserNode: AnalyserNode | null;
  isPlaying: boolean;
  primaryColor?: string;
  mode: VisualizerMode;
  frequency: number; // To drive the Chladni patterns
  symmetryLevel?: number;
  beatFrequency?: number; // For Binaural interference patterns
}

interface Particle {
  x: number;
  y: number;
  vx: number; // Velocity X
  vy: number; // Velocity Y
}

const Visualizer: React.FC<VisualizerProps> = ({ 
  analyserNode, 
  isPlaying, 
  primaryColor = '#ffffff', 
  mode, 
  frequency,
  symmetryLevel = 6,
  beatFrequency = 0
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameId = useRef<number | null>(null);
  const rotationRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);

  // Initialize particles
  useEffect(() => {
    particlesRef.current = [];
    // Increased particle count for higher definition patterns
    const count = 6000; 
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0,
        vy: 0
      });
    }
  }, []); 

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const canvasCtx = canvas.getContext('2d', { alpha: true });
    if (!canvasCtx) return;

    // Configure canvas for high DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvasCtx.scale(dpr, dpr);

    let bufferLength = 0;
    let dataArray: Uint8Array;

    if (analyserNode) {
      bufferLength = analyserNode.fftSize;
      dataArray = new Uint8Array(bufferLength);
    }

    // Reuse arrays for physics performance (Avoid GC in render loop)
    const GRID_DIM = 32;
    const gridLastX = new Float32Array(GRID_DIM * GRID_DIM);
    const gridLastY = new Float32Array(GRID_DIM * GRID_DIM);
    const gridHasData = new Uint8Array(GRID_DIM * GRID_DIM);

    // --- FRACTAL MODE RENDERER ---
    const drawFractal = (width: number, height: number, data: Uint8Array) => {
       // Clear with slight transparency for trails
       canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.15)';
       canvasCtx.fillRect(0, 0, width, height);

       const cx = width / 2;
       const cy = height / 2;
       const maxRadius = Math.min(cx, cy) * 0.9;
       
       rotationRef.current += 0.002;
       
       canvasCtx.save();
       canvasCtx.translate(cx, cy);
       canvasCtx.rotate(rotationRef.current);

       canvasCtx.lineWidth = 2;
       canvasCtx.strokeStyle = primaryColor;
       canvasCtx.lineJoin = 'round';
       canvasCtx.lineCap = 'round';
       
       // Create symmetry (Mandala effect)
       const symmetry = symmetryLevel; 
       const angleStep = (Math.PI * 2) / symmetry;

       // Use only lower frequencies for shape to avoid jitter
       const sliceSize = Math.floor(bufferLength / 16);

       for (let s = 0; s < symmetry; s++) {
         canvasCtx.save();
         canvasCtx.rotate(s * angleStep);
         
         canvasCtx.beginPath();
         
         const sliceWidth = maxRadius / sliceSize;
         let x = 0;

         for (let i = 0; i < sliceSize; i++) {
           const v = data[i] / 128.0; // 128 is zero
           const y = (v - 1) * (maxRadius * 0.4); 

           if (i === 0) {
             canvasCtx.moveTo(x, y);
           } else {
             const prevX = (i - 1) * sliceWidth;
             const prevV = data[i - 1] / 128.0;
             const prevY = (prevV - 1) * (maxRadius * 0.4);
             
             const cp1x = prevX + sliceWidth / 2;
             const cp1y = prevY;
             const cp2x = x - sliceWidth / 2;
             const cp2y = y;
             
             canvasCtx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y);
           }
           x += sliceWidth;
         }
         
         canvasCtx.stroke();
         
         // Mirrored reflection
         canvasCtx.save();
         canvasCtx.scale(1, -1);
         canvasCtx.beginPath();
         x = 0;
         for (let i = 0; i < sliceSize; i++) {
            const v = data[i] / 128.0;
            const y = (v - 1) * (maxRadius * 0.4);
            if (i === 0) canvasCtx.moveTo(x, y);
            else {
               const prevX = (i - 1) * sliceWidth;
               const prevV = data[i - 1] / 128.0;
               const prevY = (prevV - 1) * (maxRadius * 0.4);
               canvasCtx.bezierCurveTo(prevX + sliceWidth/2, prevY, x - sliceWidth/2, y, x, y);
            }
            x += sliceWidth;
         }
         canvasCtx.stroke();
         canvasCtx.restore();
         canvasCtx.restore();
       }
       canvasCtx.restore();
    };

    // --- CYMATICS MODE RENDERER ---
    const drawCymatics = (width: number, height: number, data: Uint8Array) => {
      // Reset Grid for this frame
      gridHasData.fill(0);

      // Fade background faster for cleaner movement
      canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.5)'; 
      canvasCtx.fillRect(0, 0, width, height);

      // Calculate volume for vibration strength
      let sum = 0;
      for(let i=0; i<data.length; i++) sum += Math.abs(data[i] - 128);
      const average = sum / data.length;
      const vibration = (average / 30) + 0.02; // Base vibration
      
      const PI = Math.PI;
      const SCALE_FACTOR = 0.04; 
      
      // Physics Parameters
      const GRADIENT_STEP = 0.01; // Distance to sample for gradient
      
      // Dynamic Physics based on Vibration:
      const ELASTICITY = 0.08 + (vibration * 0.15); 
      const JITTER = 0.01 + (vibration * 0.05); 

      // Helper to calculate Chladni value for a specific frequency (n, m modes)
      const getChladniValue = (x: number, y: number, freq: number) => {
          // We map frequency to Mode Numbers (N, M)
          // u(x,y) = cos(n*pi*x)cos(m*pi*y) - cos(m*pi*x)cos(n*pi*y)
          const n = 3 + (freq * SCALE_FACTOR); 
          const m = 3 + (freq * SCALE_FACTOR * 1.32);
          
          return Math.cos(n * PI * x) * Math.cos(m * PI * y) - 
                 Math.cos(m * PI * x) * Math.cos(n * PI * y);
      };

      // Function to sample the amplitude. 
      // If beatFrequency > 0, we calculate superposition of Left and Right channels
      const getAmplitude = (u: number, v: number) => {
         // Normalize to -1..1
         const x = (u * 2) - 1;
         const y = (v * 2) - 1;
         
         // Circular Mask
         const r = x*x + y*y;
         if (r > 1) return 5.0; // High amplitude outside circle to push particles in

         let val = 0;

         if (beatFrequency && beatFrequency > 0) {
             // BINAURAL MODE: Superposition
             // The plate is being driven by two frequencies simultaneously.
             // This creates an interference pattern that shifts as the beat frequency changes.
             const fLeft = frequency - (beatFrequency / 2);
             const fRight = frequency + (beatFrequency / 2);
             
             const valL = getChladniValue(x, y, fLeft);
             const valR = getChladniValue(x, y, fRight);
             
             // Average the displacement from both sources
             val = (valL + valR) / 2;
         } else {
             // STANDARD MODE: Single Frequency
             val = getChladniValue(x, y, frequency);
         }
         
         return Math.abs(val);
      };

      const particles = particlesRef.current;
      const size = Math.min(width, height);
      const offsetX = (width - size) / 2;
      const offsetY = (height - size) / 2;

      // Separate coordinates for batch rendering
      const stableCoords: number[] = [];
      const activeCoords: number[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        
        // 1. Measure Vibration Amplitude at current spot
        const amp = getAmplitude(p.x, p.y);
        
        // 2. Physics: Gradient Descent
        if (amp > 0.01) {
            const aLeft  = getAmplitude(p.x - GRADIENT_STEP, p.y);
            const aRight = getAmplitude(p.x + GRADIENT_STEP, p.y);
            const aUp    = getAmplitude(p.x, p.y - GRADIENT_STEP);
            const aDown  = getAmplitude(p.x, p.y + GRADIENT_STEP);
            
            // Gradient vector (pointing uphill)
            const gradX = (aRight - aLeft);
            const gradY = (aDown - aUp);

            // Move downhill (opposite to gradient) + Apply Vibration speed
            const speed = vibration * ELASTICITY;
            
            p.x -= gradX * speed;
            p.y -= gradY * speed;
            
            // 3. Saltation (Jumping/Randomness)
            const jump = amp * vibration * JITTER;
            p.x += (Math.random() - 0.5) * jump;
            p.y += (Math.random() - 0.5) * jump;
        } else {
            // STABLE PARTICLES
            // Ripple Effect: stable particles can still be disturbed by nearby activity or heavy vibration.
            // We use 'amp' as a proxy for proximity to active zones (amplitude nearing 0.01).
            const proximity = amp / 0.01; // 0 to 1 scale relative to threshold
            
            // Logic: Higher vibration + closer proximity = higher chance to jitter
            const rippleChance = (vibration * 0.05) + (proximity * 0.05);
            
            if (vibration > 0.1 && Math.random() < rippleChance) {
                const rippleForce = vibration * JITTER * 2.5; // Subtle kick
                p.x += (Math.random() - 0.5) * rippleForce;
                p.y += (Math.random() - 0.5) * rippleForce;
            }
        }

        // 4. Soft Boundaries
        if (p.x < 0) p.x = 0; else if (p.x > 1) p.x = 1;
        if (p.y < 0) p.y = 0; else if (p.y > 1) p.y = 1;

        // 5. Dynamic Clustering (Attraction)
        // Use a spatial grid to find neighbors. If vibration is high, active particles
        // subtly clump together before being dispersed by the vibration.
        if (vibration > 0.05 && amp > 0.1) {
            const gx = Math.floor(p.x * GRID_DIM);
            const gy = Math.floor(p.y * GRID_DIM);
            
            if (gx >= 0 && gx < GRID_DIM && gy >= 0 && gy < GRID_DIM) {
                const cellIdx = gy * GRID_DIM + gx;
                
                // If this cell already has a recent particle, pull towards it
                if (gridHasData[cellIdx]) {
                    const tx = gridLastX[cellIdx];
                    const ty = gridLastY[cellIdx];
                    
                    // Attraction strength scales with vibration, creating ephemeral clusters
                    const attraction = 0.08 * vibration; 
                    
                    p.x += (tx - p.x) * attraction;
                    p.y += (ty - p.y) * attraction;
                }
                
                // Mark this particle as the new 'center' for this cell for the next iteration
                gridLastX[cellIdx] = p.x;
                gridLastY[cellIdx] = p.y;
                gridHasData[cellIdx] = 1;
            }
        }

        // Render Prep
        const sx = offsetX + p.x * size;
        const sy = offsetY + p.y * size;
        
        // Visual Feedback: Particles with high amplitude (moving) are added to active list
        if (amp > 0.15) {
           activeCoords.push(sx, sy);
        } else {
           stableCoords.push(sx, sy);
        }
      }

      // Batch Render: Stable Particles (Primary Color)
      canvasCtx.fillStyle = primaryColor;
      for (let i = 0; i < stableCoords.length; i += 2) {
          canvasCtx.fillRect(stableCoords[i], stableCoords[i+1], 1.5, 1.5);
      }

      // Batch Render: Active Particles (Bright Highlight / Bloom)
      canvasCtx.save();
      canvasCtx.globalCompositeOperation = 'screen';
      canvasCtx.fillStyle = '#ffffff'; 
      
      for (let i = 0; i < activeCoords.length; i += 2) {
          canvasCtx.fillRect(activeCoords[i], activeCoords[i+1], 2, 2);
      }
      canvasCtx.restore();
    };

    const draw = () => {
      animationFrameId.current = requestAnimationFrame(draw);
      
      if (analyserNode) {
        analyserNode.getByteTimeDomainData(dataArray);
      } else {
        // Mock data if engine not running but we want to show something
        if (mode === 'cymatics') {
           dataArray = new Uint8Array(bufferLength).fill(128);
        } else {
           return; 
        }
      }

      if (mode === 'fractal') {
        drawFractal(rect.width, rect.height, dataArray);
      } else {
        drawCymatics(rect.width, rect.height, dataArray);
      }
    };

    if (isPlaying || mode === 'cymatics') { 
        draw();
    } else {
        // Idle state
        canvasCtx.fillStyle = 'rgb(0, 0, 0)';
        canvasCtx.fillRect(0, 0, rect.width, rect.height);
        
        canvasCtx.beginPath();
        canvasCtx.strokeStyle = 'rgba(255,255,255,0.2)';
        canvasCtx.lineWidth = 1;
        const r = Math.min(rect.width, rect.height) * 0.3;
        canvasCtx.arc(rect.width/2, rect.height/2, r, 0, Math.PI*2);
        canvasCtx.stroke();
    }

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [analyserNode, isPlaying, primaryColor, mode, frequency, symmetryLevel, beatFrequency]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};

export default Visualizer;
