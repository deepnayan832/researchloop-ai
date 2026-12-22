/**
 * Research workflow explorer
 * Canvas projection with HiDPI scaling, reduced-motion support, keyboard rotation,
 * tab visibility pause, IntersectionObserver suspension, and clean teardown.
 */
(function () {
  'use strict';

  var activeCleanup = null;
  var activeIndex = 0;
  var isPaused = false;
  var stages = [
    ['Plan', 'Break a company question into smaller questions that sources can answer.'],
    ['Research', 'Search the web, news and available market data for relevant sources.'],
    ['Evidence', 'Group repeated claims while keeping links to their original sources.'],
    ['Analysis', 'Separate supported observations from interpretations and unknowns.'],
    ['Critique', 'Check citations, conflicts and missing answers before accepting a report.'],
    ['Retry', 'Search again for unresolved questions within the remaining budget.'],
    ['Finalize', 'Summarize supported findings or explain why the run is limited.']
  ];

  function mountNeuralNexus() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }

    var container = document.getElementById('neural-nexus-3d');
    if (!container) return;

    var picker = document.getElementById('stage-picker');
    var description = document.getElementById('stage-description');
    var pauseBtn = document.getElementById('nexus-pause-btn');
    var resetBtn = document.getElementById('nexus-reset-btn');
    stages.forEach(function (stage, index) {
      picker.add(new Option((index + 1) + '. ' + stage[0], String(index)));
    });
    function updateStage() {
      picker.selectedIndex = activeIndex;
      description.textContent = stages[activeIndex][1];
    }
    updateStage();
    picker.onchange = function () {
      activeIndex = picker.selectedIndex;
      updateStage();
      if (ctx) render();
    };

    var canvas = document.createElement('canvas');
    canvas.className = 'neural-nexus-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      if (pauseBtn) pauseBtn.hidden = true;
      if (resetBtn) resetBtn.hidden = true;
      var fallback = document.createElement('div');
      fallback.className = 'webgl-fallback';
      fallback.setAttribute('role', 'status');
      fallback.textContent = 'Interactive canvas preview is unavailable in this browser context. Use the stage picker below to explore the 7 workflow stages.';
      container.replaceChildren(fallback);
      return;
    }
    container.replaceChildren(canvas);
    var constrained = window.matchMedia('(pointer: coarse)').matches ||
      navigator.hardwareConcurrency <= 2 || Boolean(navigator.connection && navigator.connection.saveData);
    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var prefersReducedMotion = Boolean(motionQuery && motionQuery.matches);

    var animId = null;
    var isVisible = true;
    var isDragging = false;
    var prevPointer = { x: 0, y: 0 };
    var rotX = 0.24;
    var rotY = 0.68;
    var targetRotX = 0.24;
    var targetRotY = 0.68;
    var time = 0;
    var lastFrame = 0;

    // The dashed return edge represents a possible retry, not a running job.
    var nodes = stages.map(function (stage, index) {
      var angle = index * 2 * Math.PI / stages.length - Math.PI / 2;
      return {
        label: stage[0], x: 106 * Math.cos(angle), y: 86 * Math.sin(angle),
        z: 42 * Math.sin(2 * angle), radius: 11,
        color: index === 5 ? '#fbbf24' : index === 4 ? '#c4b5fd' : '#5eead4'
      };
    });
    var edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [4, 6]];

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, constrained ? 1 : 2);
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
        var dy = Math.sin(time * 2 + i) * 3;
        var x1 = n.x * cosY + n.z * sinY;
        var y1 = n.y + dy;
        var z1 = -n.x * sinY + n.z * cosY;
        var y2 = y1 * cosX - z1 * sinX;
        var z2 = y1 * sinX + z1 * cosX;
        var scale = Math.min(1.05, width / 252, height / 234) * fov / (fov + z2);
        projected.push({
          idx: i,
          label: n.label,
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          depth: z2,
          scale: scale,
          radius: n.radius * scale,
          color: n.color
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
        ctx.setLineDash(e === 5 ? [4, 4] : []);
        ctx.strokeStyle = e === 5 ? '#fbbf24' : 'rgba(94, 234, 212, ' + edgeAlpha.toFixed(2) + ')';
        ctx.lineWidth = Math.max(1, 1.5 * ((p1.scale + p2.scale) / 2));
        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        ctx.lineTo(p2.px, p2.py);
        ctx.stroke();

        if (!prefersReducedMotion && !isPaused && !constrained) {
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
        ctx.shadowBlur = pt.idx === activeIndex ? 18 : 0;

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

        if (pt.idx === activeIndex) {
          ctx.save();
          ctx.font = '600 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(8, 13, 22, 0.92)';
          var dx = pt.px - width / 2;
          var dy = pt.py - height / 2;
          var dist = Math.hypot(dx, dy) || 1;
          var labelX = pt.px + (dx / dist) * (pt.radius + 14);
          var labelY = pt.py + (dy / dist) * (pt.radius + 13) + 4;
          var x = Math.min(width - 42, Math.max(42, labelX));
          var y = Math.min(height - 10, Math.max(16, labelY));
          ctx.strokeText(pt.label, x, y);
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(pt.label, x, y);
          ctx.restore();
        }
      }
    }

    function stopLoop() {
      lastFrame = 0;
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    }

    function loop(now) {
      if (!isVisible || document.hidden || isPaused || prefersReducedMotion) {
        animId = null;
        render();
        return;
      }
      var elapsed = lastFrame ? Math.min(now - lastFrame, 64) : 16;
      lastFrame = now;
      time += elapsed / 1000;
      if (!isDragging) targetRotY += elapsed * 0.00016;
      rotX += (targetRotX - rotX) * 0.08;
      rotY += (targetRotY - rotY) * 0.08;
      render();
      animId = requestAnimationFrame(loop);
    }

    function syncLoop() {
      pauseBtn.hidden = prefersReducedMotion || constrained;
      pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
      pauseBtn.setAttribute('aria-pressed', String(isPaused));
      if (!constrained && isVisible && !document.hidden && !isPaused && !prefersReducedMotion) {
        if (animId === null) animId = requestAnimationFrame(loop);
      } else {
        stopLoop();
        render();
      }
    }

    function onPointerDown(e) {
      if (e.button !== 0) return;
      isDragging = true;
      container.setPointerCapture(e.pointerId);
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
        updateStage();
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
        if (isPaused || prefersReducedMotion || constrained) {
          rotX = targetRotX;
          rotY = targetRotY;
          render();
        }
      } else if (!prefersReducedMotion && !isPaused && !constrained) {
        var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        var ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetRotX = 0.22 - ny * 0.22;
        targetRotY = 0.68 + nx * 0.32;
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
      updateStage();
      render();
    }

    function onPauseClick() {
      isPaused = !isPaused;
      syncLoop();
      var announce = document.getElementById('workflow-announcement');
      if (announce) announce.textContent = isPaused ? 'Workflow diagram animation paused.' : 'Workflow diagram animation resumed.';
    }

    function onResetClick() {
      targetRotX = 0.24;
      targetRotY = 0.68;
      rotX = 0.24;
      rotY = 0.68;
      activeIndex = 0;
      updateStage();
      render();
      var announce = document.getElementById('workflow-announcement');
      if (announce) announce.textContent = 'Workflow diagram view reset to Plan.';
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
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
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
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', syncLoop);
      window.removeEventListener('resize', resize);
      motionQuery && motionQuery.removeEventListener && motionQuery.removeEventListener('change', onMotionChange);
      pauseBtn && pauseBtn.removeEventListener('click', onPauseClick);
      resetBtn && resetBtn.removeEventListener('click', onResetClick);
    };
  }

  window.ResearchLoop3D = { mount: mountNeuralNexus };

})();
