/**
 * 3D Autonomous Research Neural Nexus & Knowledge Graph
 * Canvas projection with HiDPI scaling, reduced-motion support, keyboard rotation,
 * tab visibility pause, IntersectionObserver suspension, and clean teardown.
 */
(function () {
  'use strict';

  var activeCleanup = null;

  function mountNeuralNexus() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }

    var container = document.getElementById('neural-nexus-3d');
    if (!container) return;

    container.innerHTML = '';
    var canvas = document.createElement('canvas');
    canvas.className = 'neural-nexus-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    var statusNode = document.getElementById('nexus-active-node');
    var pauseBtn = document.getElementById('nexus-pause-btn');
    var resetBtn = document.getElementById('nexus-reset-btn');

    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var prefersReducedMotion = Boolean(motionQuery && motionQuery.matches);

    var animId = null;
    var isVisible = true;
    var isPaused = false;
    var isDragging = false;
    var prevPointer = { x: 0, y: 0 };
    var rotX = 0.24;
    var rotY = 0.68;
    var targetRotX = 0.24;
    var targetRotY = 0.68;
    var time = 0;
    var activeIndex = 0;

    var nodes = [
      { id: 'core', label: 'Forensic Core', x: 0, y: 0, z: 0, radius: 17, color: '#34d399', isCore: true },
      { id: 'filings', label: 'Filing Ingestion', x: -96, y: -38, z: 38, radius: 10, color: '#38bdf8' },
      { id: 'sentiment', label: 'Transcript Signals', x: 96, y: -46, z: -28, radius: 9, color: '#a78bfa' },
      { id: 'verifier', label: 'Hypothesis Verifier', x: 94, y: 44, z: 34, radius: 11, color: '#2dd4bf' },
      { id: 'governance', label: 'Governance Audit', x: -88, y: 50, z: -26, radius: 9, color: '#f472b6' },
      { id: 'watchlist', label: 'Live Telemetry', x: -4, y: -78, z: -20, radius: 8, color: '#fbbf24' },
      { id: 'evidence', label: 'Evidence Gate', x: 10, y: 76, z: 24, radius: 10, color: '#4ade80' }
    ];

    var edges = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
      [1, 4], [2, 3], [5, 2], [6, 3]
    ];

    function updateStatusLabel() {
      if (!statusNode) return;
      var node = nodes[activeIndex] || nodes[0];
      statusNode.textContent = node.label + (isPaused || prefersReducedMotion ? ' · Static' : ' · Active');
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var width = container.clientWidth || 320;
      var height = container.clientHeight || 220;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render();
    }

    function projectNodes(width, height) {
      var cx = width / 2;
      var cy = height / 2;
      var cosY = Math.cos(rotY);
      var sinY = Math.sin(rotY);
      var cosX = Math.cos(rotX);
      var sinX = Math.sin(rotX);
      var fov = 300;
      var projected = [];

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var dy = n.isCore || prefersReducedMotion || isPaused ? 0 : Math.sin(time * 2 + i) * 5;
        var x1 = n.x * cosY + n.z * sinY;
        var y1 = n.y + dy;
        var z1 = -n.x * sinY + n.z * cosY;
        var y2 = y1 * cosX - z1 * sinX;
        var z2 = y1 * sinX + z1 * cosX;
        var scale = fov / (fov + z2 + 155);
        projected.push({
          idx: i,
          id: n.id,
          label: n.label,
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          depth: z2,
          scale: scale,
          radius: n.radius * scale,
          color: n.color,
          isCore: n.isCore
        });
      }
      return projected;
    }

    function render() {
      var width = container.clientWidth || 320;
      var height = container.clientHeight || 220;
      ctx.clearRect(0, 0, width, height);

      var projected = projectNodes(width, height);

      ctx.save();
      for (var e = 0; e < edges.length; e++) {
        var p1 = projected[edges[e][0]];
        var p2 = projected[edges[e][1]];
        if (!p1 || !p2) continue;
        var edgeAlpha = Math.max(0.18, Math.min(0.6, (p1.scale + p2.scale) * 0.34));
        ctx.strokeStyle = 'rgba(52, 211, 153, ' + edgeAlpha.toFixed(2) + ')';
        ctx.lineWidth = Math.max(1, 1.5 * ((p1.scale + p2.scale) / 2));
        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        ctx.lineTo(p2.px, p2.py);
        ctx.stroke();

        if (!prefersReducedMotion && !isPaused) {
          var pulseT = (time * 0.75 + e * 0.29) % 1;
          ctx.fillStyle = '#a7f3d0';
          ctx.beginPath();
          ctx.arc(p1.px + (p2.px - p1.px) * pulseT, p1.py + (p2.py - p1.py) * pulseT, 2.2 * p1.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      var sorted = projected.slice().sort(function (a, b) { return b.depth - a.depth; });
      for (var j = 0; j < sorted.length; j++) {
        var pt = sorted[j];
        if (pt.scale <= 0) continue;

        ctx.save();
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = pt.idx === activeIndex ? 24 * pt.scale : (pt.isCore ? 20 * pt.scale : 10 * pt.scale);

        var grad = ctx.createRadialGradient(pt.px - pt.radius * 0.3, pt.py - pt.radius * 0.3, 1, pt.px, pt.py, pt.radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, pt.color);
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.9)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, pt.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = pt.idx === activeIndex ? '#ffffff' : 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = pt.idx === activeIndex ? 1.8 : 1;
        ctx.stroke();
        ctx.restore();

        if (pt.scale > 0.78 || pt.idx === activeIndex) {
          ctx.save();
          ctx.font = '600 10px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(8, 13, 22, 0.9)';
          ctx.strokeText(pt.label, pt.px, pt.py + pt.radius + 14);
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(pt.label, pt.px, pt.py + pt.radius + 14);
          ctx.restore();
        }
      }
    }

    function stopLoop() {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    }

    function loop() {
      if (!isVisible || document.hidden || isPaused || prefersReducedMotion) {
        animId = null;
        render();
        return;
      }
      time += 0.02;
      if (!isDragging) targetRotY += 0.004;
      rotX += (targetRotX - rotX) * 0.08;
      rotY += (targetRotY - rotY) * 0.08;
      render();
      animId = requestAnimationFrame(loop);
    }

    function syncLoop() {
      updateStatusLabel();
      if (isVisible && !document.hidden && !isPaused && !prefersReducedMotion) {
        if (animId === null) animId = requestAnimationFrame(loop);
      } else {
        stopLoop();
        render();
      }
    }

    function onPointerDown(e) {
      if (e.button !== 0) return;
      isDragging = true;
      prevPointer = { x: e.clientX, y: e.clientY };
      var rect = canvas.getBoundingClientRect();
      var clickX = e.clientX - rect.left;
      var clickY = e.clientY - rect.top;
      var projected = projectNodes(container.clientWidth || 320, container.clientHeight || 220);
      var closest = -1;
      var bestDist = 28;
      for (var i = 0; i < projected.length; i++) {
        var d = Math.hypot(projected[i].px - clickX, projected[i].py - clickY);
        if (d < bestDist) {
          bestDist = d;
          closest = i;
        }
      }
      if (closest >= 0) {
        activeIndex = closest;
        updateStatusLabel();
        render();
      }
    }

    function onPointerMove(e) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (isDragging) {
        targetRotY += (e.clientX - prevPointer.x) * 0.01;
        targetRotX += (e.clientY - prevPointer.y) * 0.01;
        prevPointer = { x: e.clientX, y: e.clientY };
        if (isPaused || prefersReducedMotion) {
          rotX = targetRotX;
          rotY = targetRotY;
          render();
        }
      } else if (!prefersReducedMotion && !isPaused) {
        var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        var ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetRotX = 0.22 - ny * 0.25;
        targetRotY += nx * 0.01;
      }
    }

    function onPointerUp() {
      isDragging = false;
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); targetRotY -= 0.2; }
      else if (e.key === 'ArrowRight') { e.preventDefault(); targetRotY += 0.2; }
      else if (e.key === 'ArrowUp') { e.preventDefault(); targetRotX -= 0.15; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); targetRotX += 0.15; }
      else if (e.key.toLowerCase() === 'r' || e.key === '0') {
        e.preventDefault();
        targetRotX = 0.24;
        targetRotY = 0.68;
        activeIndex = 0;
      } else {
        return;
      }
      rotX = targetRotX;
      rotY = targetRotY;
      updateStatusLabel();
      render();
    }

    function onPauseClick() {
      isPaused = !isPaused;
      if (pauseBtn) {
        pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
        pauseBtn.setAttribute('aria-pressed', String(isPaused));
      }
      syncLoop();
    }

    function onResetClick() {
      targetRotX = 0.24;
      targetRotY = 0.68;
      rotX = 0.24;
      rotY = 0.68;
      activeIndex = 0;
      updateStatusLabel();
      render();
    }

    function onMotionChange(e) {
      prefersReducedMotion = e.matches;
      syncLoop();
    }

    var resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(function () { resize(); })
      : null;
    resizeObserver && resizeObserver.observe(container);

    var intersectionObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(function (entries) {
          isVisible = Boolean(entries[0] && entries[0].isIntersecting);
          syncLoop();
        }, { threshold: 0.05 })
      : null;
    intersectionObserver && intersectionObserver.observe(canvas);

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', syncLoop);
    window.addEventListener('resize', resize);
    motionQuery && motionQuery.addEventListener && motionQuery.addEventListener('change', onMotionChange);
    pauseBtn && pauseBtn.addEventListener('click', onPauseClick);
    resetBtn && resetBtn.addEventListener('click', onResetClick);

    resize();
    syncLoop();

    activeCleanup = function () {
      stopLoop();
      resizeObserver && resizeObserver.disconnect();
      intersectionObserver && intersectionObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', syncLoop);
      window.removeEventListener('resize', resize);
      motionQuery && motionQuery.removeEventListener && motionQuery.removeEventListener('change', onMotionChange);
      pauseBtn && pauseBtn.removeEventListener('click', onPauseClick);
      resetBtn && resetBtn.removeEventListener('click', onResetClick);
    };
  }

  window.ResearchLoop3D = { mount: mountNeuralNexus };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountNeuralNexus);
  } else {
    mountNeuralNexus();
  }
})();
