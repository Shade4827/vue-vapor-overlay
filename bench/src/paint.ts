function canvasHasInk(canvas: HTMLCanvasElement): boolean {
  const context = canvas.getContext('2d')
  if (!context || canvas.width < 2 || canvas.height < 2) return false
  const yStep = Math.max(1, Math.floor(canvas.height / 12))
  const xStep = 16
  for (let y = Math.floor(yStep / 2); y < canvas.height; y += yStep) {
    const row = context.getImageData(0, y, canvas.width, 1).data
    for (let i = 3; i < row.length; i += xStep * 4) {
      if (row[i] > 0) return true
    }
  }
  return false
}

function allCanvasesPainted(): boolean {
  const canvases = document.querySelectorAll('canvas')
  if (canvases.length === 0) return false
  for (const canvas of canvases) {
    if (!(canvas instanceof HTMLCanvasElement) || !canvasHasInk(canvas)) return false
  }
  return true
}

export function watchFirstPaint(mountCall: number, mountReturn: number) {
  const tick = () => {
    const now = performance.now()
    if (!allCanvasesPainted()) {
      if (now - mountReturn > 8000) {
        const canvases = [...document.querySelectorAll('canvas')]
        window.__pageTimingError = 'canvas ink not detected within 8000ms'
        window.__pageTiming = {
          error: window.__pageTimingError,
          mountCall,
          mountReturn,
          syncMountMs: mountReturn - mountCall,
          canvasCount: canvases.length,
          canvasSizes: canvases.map((canvas) => ({
            width: canvas.width,
            height: canvas.height,
            clientWidth: canvas.clientWidth,
            clientHeight: canvas.clientHeight,
          })),
        }
        return
      }
      requestAnimationFrame(tick)
      return
    }

    const paints = performance.getEntriesByType('paint').map((entry) => ({
      name: entry.name,
      startTime: entry.startTime,
    }))
    const entryBody = performance.getEntriesByName('entry-body')[0]
    const mountMark = performance.getEntriesByName('mount-call')[0]
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    const resources = performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.endsWith('.js') || (entry as PerformanceResourceTiming).initiatorType === 'script')
      .map((entry) => {
        const resource = entry as PerformanceResourceTiming
        return {
          name: resource.name,
          initiatorType: resource.initiatorType,
          startTime: resource.startTime,
          duration: resource.duration,
          responseEnd: resource.responseEnd,
          requestStart: resource.requestStart,
          domainLookupStart: resource.domainLookupStart,
          encodedBodySize: resource.encodedBodySize,
          decodedBodySize: resource.decodedBodySize,
          transferSize: resource.transferSize,
        }
      })

    const canvases = [...document.querySelectorAll('canvas')]
    window.__pageTiming = {
      mountCall,
      mountReturn,
      syncMountMs: mountReturn - mountCall,
      firstPaintAt: now,
      mountToFirstPaintMs: now - mountCall,
      entryBodyMs: entryBody?.startTime ?? null,
      mountMarkMs: mountMark?.startTime ?? null,
      paints,
      navigation: navigation
        ? {
            domContentLoaded: navigation.domContentLoadedEventStart,
            loadEvent: navigation.loadEventStart,
            responseEnd: navigation.responseEnd,
            domInteractive: navigation.domInteractive,
            duration: navigation.duration,
            type: navigation.type,
            transferSize: navigation.transferSize,
            decodedBodySize: navigation.decodedBodySize,
          }
        : null,
      resources,
      scriptResourceDurationMs: resources.reduce((total, resource) => total + resource.duration, 0),
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      crossOriginIsolated: window.crossOriginIsolated,
      devicePixelRatio: window.devicePixelRatio,
      canvasCount: canvases.length,
      overlayCount: document.querySelectorAll('[data-vapor-overlay]').length,
      canvasSizes: canvases.map((canvas) => ({
        width: canvas.width,
        height: canvas.height,
        clientWidth: canvas.clientWidth,
        clientHeight: canvas.clientHeight,
      })),
    }
  }

  requestAnimationFrame(tick)
}
