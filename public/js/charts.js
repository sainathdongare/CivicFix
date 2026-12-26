/* CivicFix — Crisp Retina HTML5 Canvas Charts (Zero external CDN dependency) */
(function () {
  const CATEGORY_COLORS = [
    '#0f5132',
    '#d97706',
    '#15803d',
    '#0369a1',
    '#0d9488',
    '#7c3aed',
  ];

  const STATUS_COLORS = {
    Pending: '#f59e0b',
    'In Progress': '#0284c7',
    Resolved: '#10b981',
  };

  function setupCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(rect.width, 220);
    const height = Math.max(rect.height, 180);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }

  function shortenLabel(label) {
    const map = {
      'Roads & Potholes': 'Roads',
      'Street Lighting': 'Lighting',
      'Waste Management': 'Waste',
      'Water & Drainage': 'Water',
      'Public Parks & Safety': 'Parks',
      'Air & Noise Pollution': 'Air/Noise',
    };
    return map[label] || label;
  }

  function renderCategoryBarChart(canvas, data) {
    if (!canvas) return;
    const { ctx, width, height } = setupCanvas(canvas);
    ctx.clearRect(0, 0, width, height);

    const items = data || [];
    const maxVal = Math.max(...items.map((d) => d.count), 1);
    const yMax = Math.ceil(maxVal / 1) + (maxVal <= 3 ? 1 : 0);

    const padLeft = 36;
    const padRight = 16;
    const padTop = 26;
    const padBottom = 42;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    // Horizontal grid lines & Y labels
    ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const steps = Math.min(yMax, 5);
    for (let i = 0; i <= steps; i++) {
      const value = Math.round((yMax / steps) * i);
      const y = padTop + chartH - (value / yMax) * chartH;
      ctx.strokeStyle = '#e5ece8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + chartW, y);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.fillText(String(value), padLeft - 8, y);
    }

    if (items.length === 0) return;

    const slotW = chartW / items.length;
    const barW = Math.min(54, Math.max(22, slotW * 0.54));

    items.forEach((item, idx) => {
      const barH = item.count === 0 ? 0 : Math.max(4, (item.count / yMax) * chartH);
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + chartH - barH;

      if (barH > 0) {
        ctx.fillStyle = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
        drawRoundedRect(ctx, x, y, barW, barH, 7);
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x, padTop + chartH - 2, barW, 2);
      }

      // Value label above bar
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(item.count), x + barW / 2, y - 5);

      // X-axis label
      ctx.fillStyle = '#475569';
      ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(shortenLabel(item.category), x + barW / 2, padTop + chartH + 10);
    });
  }

  function renderStatusDoughnutChart(canvas, statusData, totalCount) {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.max(Math.min(rect.width, rect.height), 170);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.4;
    const thickness = size * 0.14;

    const total = (statusData || []).reduce((acc, item) => acc + item.count, 0);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = thickness;
      ctx.strokeStyle = '#e2e8f0';
      ctx.stroke();
    } else {
      let startAngle = -Math.PI / 2;
      const gap = statusData.filter((d) => d.count > 0).length > 1 ? 0.04 : 0;

      statusData.forEach((item) => {
        if (item.count <= 0) return;
        const slice = (item.count / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle + gap / 2, startAngle + slice - gap / 2);
        ctx.lineWidth = thickness;
        ctx.lineCap = 'butt';
        ctx.strokeStyle = STATUS_COLORS[item.status] || '#64748b';
        ctx.stroke();
        startAngle += slice;
      });
    }

    // Center summary text
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(totalCount ?? total), cx, cy - 6);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('TOTAL ISSUES', cx, cy + 16);
  }

  window.CivicCharts = {
    STATUS_COLORS,
    CATEGORY_COLORS,
    renderCategoryBarChart,
    renderStatusDoughnutChart,
  };
})();

