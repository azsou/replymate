(() => {
  'use strict';

  const sourceCanvas = document.querySelector('#sourceCanvas');
  const sourceContext = sourceCanvas.getContext('2d', { alpha: false });
  const previewCanvas = document.querySelector('#previewCanvas');
  const previewContext = previewCanvas.getContext('2d', { alpha: false });
  const generateButton = document.querySelector('#generateButton');
  const cancelButton = document.querySelector('#cancelButton');
  const status = document.querySelector('#status');
  const canvasEmpty = document.querySelector('#canvasEmpty');
  const previewEmpty = document.querySelector('#previewEmpty');
  const selectionInfo = document.querySelector('#selectionInfo');

  let hasImage = false;
  let dragging = false;
  let dragPointerId = null;
  let startPoint = null;
  let selection = null;

  function setStatus(message) {
    status.textContent = message;
  }

  function clearCanvas(canvas, context) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 1;
    canvas.height = 1;
  }

  function resetPreview() {
    clearCanvas(previewCanvas, previewContext);
    previewEmpty.hidden = false;
    selectionInfo.textContent = '未选择区域';
  }

  function resetSelection() {
    selection = null;
    dragging = false;
    dragPointerId = null;
    startPoint = null;
    resetPreview();
    cancelButton.disabled = !hasImage;
    if (hasImage) {
      redrawImage();
      setStatus('已取消选区，可重新拖动选择。');
    }
  }

  function makeSyntheticImage() {
    const width = 960;
    const height = 600;
    sourceCanvas.width = width;
    sourceCanvas.height = height;
    const gradient = sourceContext.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#2c7be5');
    gradient.addColorStop(0.5, '#6f42c1');
    gradient.addColorStop(1, '#e83e8c');
    sourceContext.fillStyle = gradient;
    sourceContext.fillRect(0, 0, width, height);

    sourceContext.fillStyle = 'rgba(255, 255, 255, .14)';
    for (let x = -height; x < width; x += 96) {
      sourceContext.beginPath();
      sourceContext.moveTo(x, 0);
      sourceContext.lineTo(x + height, 0);
      sourceContext.lineTo(x, height);
      sourceContext.closePath();
      sourceContext.fill();
    }

    sourceContext.fillStyle = '#fff';
    sourceContext.font = '700 42px system-ui, sans-serif';
    sourceContext.fillText('Synthetic test image', 44, 86);
    sourceContext.font = '24px system-ui, sans-serif';
    sourceContext.fillText('Drag to select a local crop', 46, 126);
    sourceContext.strokeStyle = 'rgba(255, 255, 255, .8)';
    sourceContext.lineWidth = 5;
    sourceContext.strokeRect(70, 180, 250, 220);
    sourceContext.fillStyle = 'rgba(255, 255, 255, .2)';
    sourceContext.fillRect(70, 180, 250, 220);
    sourceContext.fillStyle = '#fff';
    sourceContext.font = '700 28px system-ui, sans-serif';
    sourceContext.fillText('A', 178, 315);

    sourceContext.fillStyle = '#ffd166';
    sourceContext.beginPath();
    sourceContext.arc(650, 320, 110, 0, Math.PI * 2);
    sourceContext.fill();
    sourceContext.fillStyle = '#1f2937';
    sourceContext.beginPath();
    sourceContext.arc(615, 300, 14, 0, Math.PI * 2);
    sourceContext.arc(685, 300, 14, 0, Math.PI * 2);
    sourceContext.fill();
    sourceContext.strokeStyle = '#1f2937';
    sourceContext.lineWidth = 10;
    sourceContext.beginPath();
    sourceContext.arc(650, 320, 56, 0.2, Math.PI - 0.2);
    sourceContext.stroke();
    sourceContext.fillStyle = 'rgba(255, 255, 255, .85)';
    sourceContext.font = '20px system-ui, sans-serif';
    sourceContext.fillText('960 × 600 px', 44, 548);
  }


  // Keep the source pixels separate so the selection overlay never degrades image data.
  let sourcePixels = null;

  function redrawImage() {
    if (!sourcePixels) return;
    sourceContext.putImageData(sourcePixels, 0, 0);
    if (!selection) return;
    sourceContext.save();
    sourceContext.fillStyle = 'rgba(0, 0, 0, .42)';
    sourceContext.fillRect(0, 0, sourceCanvas.width, sourceCanvas.height);
    // Restore the exact selected pixels rather than clearing them (the canvas is opaque).
    sourceContext.putImageData(sourcePixels, 0, 0, selection.x, selection.y, selection.width, selection.height);
    sourceContext.strokeStyle = '#fff';
    sourceContext.lineWidth = 2;
    sourceContext.setLineDash([8, 5]);
    sourceContext.strokeRect(selection.x + 1, selection.y + 1, Math.max(0, selection.width - 2), Math.max(0, selection.height - 2));
    sourceContext.restore();
  }

  function canvasPoint(event) {
    const rect = sourceCanvas.getBoundingClientRect();
    // Convert CSS pixels back to intrinsic canvas pixels, preserving accuracy when scaled.
    return {
      x: Math.max(0, Math.min(sourceCanvas.width, (event.clientX - rect.left) * sourceCanvas.width / rect.width)),
      y: Math.max(0, Math.min(sourceCanvas.height, (event.clientY - rect.top) * sourceCanvas.height / rect.height))
    };
  }

  function normalizedSelection(a, b) {
    const left = Math.min(a.x, b.x);
    const top = Math.min(a.y, b.y);
    return {
      x: Math.round(left),
      y: Math.round(top),
      width: Math.round(Math.max(0, Math.abs(b.x - a.x))),
      height: Math.round(Math.max(0, Math.abs(b.y - a.y)))
    };
  }

  function updatePreview() {
    if (!selection || selection.width < 1 || selection.height < 1) {
      resetPreview();
      return;
    }
    previewCanvas.width = selection.width;
    previewCanvas.height = selection.height;
    // drawImage uses intrinsic source coordinates, independent of displayed CSS size.
    previewContext.putImageData(sourcePixels, -selection.x, -selection.y, selection.x, selection.y, selection.width, selection.height);
    previewEmpty.hidden = true;
    selectionInfo.textContent = `选区：${selection.width} × ${selection.height} px（原图坐标 ${selection.x}, ${selection.y}）`;
    cancelButton.disabled = false;
  }

  function finishSelection(event) {
    if (!dragging || event.pointerId !== dragPointerId) return;
    dragging = false;
    sourceCanvas.releasePointerCapture(event.pointerId);
    const point = canvasPoint(event);
    selection = normalizedSelection(startPoint, point);
    if (selection.width < 1 || selection.height < 1) {
      resetSelection();
      setStatus('选区太小，请拖动选择至少 1 × 1 像素。');
      return;
    }
    redrawImage();
    updatePreview();
    setStatus('已生成本地裁切预览；未读取或发送活动标签页内容。');
  }

  generateButton.addEventListener('click', () => {
    makeSyntheticImage();
    sourcePixels = sourceContext.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
    hasImage = true;
    selection = null;
    canvasEmpty.hidden = true;
    cancelButton.disabled = false;
    resetPreview();
    redrawImage();
    setStatus('合成图已生成，请在图上拖动选择裁切区域。');
  });

  cancelButton.addEventListener('click', () => {
    resetSelection();
  });

  sourceCanvas.addEventListener('pointerdown', (event) => {
    if (!hasImage) return;
    event.preventDefault();
    dragging = true;
    dragPointerId = event.pointerId;
    startPoint = canvasPoint(event);
    selection = null;
    resetPreview();
    sourceCanvas.setPointerCapture(event.pointerId);
  });

  sourceCanvas.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerId !== dragPointerId) return;
    event.preventDefault();
    selection = normalizedSelection(startPoint, canvasPoint(event));
    redrawImage();
  });

  sourceCanvas.addEventListener('pointerup', finishSelection);
  sourceCanvas.addEventListener('pointercancel', (event) => {
    if (dragging && event.pointerId === dragPointerId) resetSelection();
  });

  // Keep keyboard cancellation available without embedding behavior in the HTML.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && hasImage) resetSelection();
  });
})();
