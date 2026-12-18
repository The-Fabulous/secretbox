import { useEffect, useRef } from 'react';
import OlMap from 'ol/Map.js';
import Overlay from 'ol/Overlay.js';
import View from 'ol/View.js';
import Feature from 'ol/Feature.js';
import Point from 'ol/geom/Point.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import OSM from 'ol/source/OSM.js';
import VectorSource from 'ol/source/Vector.js';
import { defaults as defaultControls } from 'ol/control/defaults.js';
import ScaleLine from 'ol/control/ScaleLine.js';
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style.js';
import { boundingExtent } from 'ol/extent.js';
import { fromLonLat } from 'ol/proj.js';
import { shopColor, withAlpha } from '../shopColors';
import 'ol/ol.css';

const styleCache = new Map();

function pinStyles(feature) {
  const shop = String(feature.get('shop'));
  const hover = Boolean(feature.get('hover'));
  const key = `${shop}|${hover}`;
  if (!styleCache.has(key)) {
    const color = shopColor(shop);
    const scale = hover ? 1.18 : 1;
    const halo = new Style({
      image: new CircleStyle({
        radius: 15 * scale,
        fill: new Fill({ color: withAlpha(color, 0.16) }),
        stroke: new Stroke({ color: withAlpha(color, 0.35), width: 1 }),
      }),
    });
    const pin = new Style({
      image: new CircleStyle({
        radius: 10.5 * scale,
        fill: new Fill({ color }),
        stroke: new Stroke({ color: '#fffaf3', width: 2 }),
      }),
      text: new Text({
        text: shop.slice(0, 2).toUpperCase(),
        fill: new Fill({ color: '#fffaf3' }),
        font: '700 8.5px Georgia, serif',
      }),
    });
    styleCache.set(key, [halo, pin]);
  }
  return styleCache.get(key);
}

// Один слой с точками из базы вместо отдельной метки на каждый адрес.
export default function BranchMap({ branches }) {
  const target = useRef(null);

  useEffect(() => {
    if (!branches.length) return undefined;
    const features = branches.map((branch) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat([branch.lon, branch.lat])),
        shop: branch.shop,
        address: branch.address,
      });
      feature.setId(branch.id);
      return feature;
    });
    const source = new VectorSource({ features });

    const tip = document.createElement('div');
    tip.className = 'map-tip';
    const tipOverlay = new Overlay({ element: tip, offset: [0, -26], positioning: 'bottom-center' });

    const map = new OlMap({
      target: target.current,
      layers: [
        new TileLayer({ source: new OSM(), className: 'map-tiles' }),
        new VectorLayer({ source, style: pinStyles }),
      ],
      overlays: [tipOverlay],
      controls: defaultControls().extend([new ScaleLine({ units: 'metric', bar: false })]),
      view: new View({
        center: fromLonLat([branches[0].lon, branches[0].lat]),
        zoom: 12,
        minZoom: 10,
        maxZoom: 18,
      }),
    });

    const hit = (pixel) => map.forEachFeatureAtPixel(pixel, (feature) => feature);
    let hovered = null;
    const setHover = (feature) => {
      if (hovered === feature) return;
      if (hovered) { hovered.set('hover', false); hovered.changed(); }
      hovered = feature || null;
      if (hovered) { hovered.set('hover', true); hovered.changed(); }
    };

    map.on('pointermove', (event) => {
      const feature = event.dragging ? undefined : hit(event.pixel);
      map.getTargetElement().style.cursor = feature ? 'pointer' : '';
      setHover(feature);
      if (!feature) { tipOverlay.setPosition(undefined); return; }
      const row = document.createElement('span');
      row.className = 'map-tip-shop';
      const dot = document.createElement('i');
      dot.className = 'legend-dot';
      dot.style.background = shopColor(feature.get('shop'));
      const name = document.createElement('strong');
      name.textContent = feature.get('shop');
      row.append(dot, name);
      const address = document.createElement('span');
      address.className = 'map-tip-address';
      address.textContent = feature.get('address');
      tip.replaceChildren(row, address);
      tipOverlay.setPosition(feature.getGeometry().getCoordinates());
    });
    map.on('click', (event) => {
      const feature = hit(event.pixel);
      if (feature) window.location.hash = `#/branch/${feature.getId()}`;
    });

    map.updateSize();
    map.getView().fit(boundingExtent(source.getFeatures().map((f) => f.getGeometry().getCoordinates())), {
      padding: [70, 55, 50, 55],
      maxZoom: 14,
    });
    return () => map.setTarget(undefined);
  }, [branches]);

  return <div ref={target} className="branch-map" role="region" aria-label="Map of cafe branches. Use the list to open a branch with the keyboard." />;
}
