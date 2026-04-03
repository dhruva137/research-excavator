"use client";

import React, { useEffect, useRef } from 'react';

export default function NetworkBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    const particles: Particle[] = [];
    const particleCount = Math.min(Math.floor((width * height) / 15000), 100);

    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      baseSpeed: number;
      speedOffset: number;
      colorSeed: number;

      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
        this.size = Math.random() * 2 + 1;
        this.baseSpeed = Math.random() * 0.5 + 0.5;
        this.speedOffset = Math.random() * 1000;
        this.colorSeed = Math.random();
      }

      update(time: number) {
        const pulse = Math.sin(time / 2000 + this.speedOffset) * 0.2 + 1;
        this.x += this.vx * pulse;
        this.y += this.vy * pulse;

        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        // Gold/Yellow nodes
        ctx.fillStyle = '#FBBF24'; 
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#FBBF24';
        ctx.fill();
        ctx.shadowBlur = 0; // reset for links
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      
      // Draw links with dynamic colors
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 180) {
            const opacity = (1 - distance / 180) * 0.3;
            
            // Dynamic color oscillation between White and Red
            // We use a combination of time and the particles' indices to create variety
            const colorFactor = (Math.sin(time / 1000 + i + j) + 1) / 2;
            
            if (colorFactor > 0.6) {
              // Red-leaning
              ctx.strokeStyle = `rgba(239, 68, 68, ${opacity})`;
            } else if (colorFactor < 0.3) {
              // White-leaning
              ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.8})`;
            } else {
              // Faded transition
              ctx.strokeStyle = `rgba(249, 250, 251, ${opacity * 0.3})`;
            }

            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      particles.forEach(p => {
        p.update(time);
        p.draw();
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    animationFrameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 w-full h-full pointer-events-none z-0 bg-transparent"
      style={{ opacity: 0.6 }}
    />
  );
}
