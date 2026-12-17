import type { VectorDocumentSummary } from '../types/vectorTypes';

export async function inspectSvgDocument(assetId: string, url: string): Promise<VectorDocumentSummary> {
  try {
    const res = await fetch(url);
    const svgText = await res.text();
    const viewBoxMatch = svgText.match(/viewBox=["']([^"']+)["']/i);
    const pathMatches = svgText.match(/<path\b/gi);
    const shapeMatches = svgText.match(/<(rect|circle|ellipse|polygon|polyline|line)\b/gi);
    const hasGradients = /<(linearGradient|radialGradient)\b/i.test(svgText);

    return {
      assetId,
      viewBox: viewBoxMatch ? viewBoxMatch[1] : null,
      pathCount: pathMatches ? pathMatches.length : 0,
      shapeCount: shapeMatches ? shapeMatches.length : 0,
      hasGradients,
    };
  } catch {
    return {
      assetId,
      viewBox: null,
      pathCount: 0,
      shapeCount: 0,
      hasGradients: false,
    };
  }
}
