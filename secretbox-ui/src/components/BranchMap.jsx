import { useEffect, useRef } from 'react';
import Map from 'ol/Map.js';
import Overlay from 'ol/Overlay.js';
import View from 'ol/View.js';
import Feature from 'ol/Feature.js';
import Point from 'ol/geom/Point.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import OSM from 'ol/source/OSM.js';
import VectorSource from 'ol/source/Vector.js';
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style.js';
import { boundingExtent } from 'ol/extent.js';
import { fromLonLat } from 'ol/proj.js';
import 'ol/ol.css';

const pinStyle = (feature) => new Style({
  image: new CircleStyle({
    radius: 14,
    fill: new Fill({ color: '#674733' }),
    stroke: new Stroke({ color: '#ffffff', width: 2 }),
  }),
  text: new Text({
    text: String(feature.get('shop')).slice(0, 1),
    fill: new Fill({ color: '#fffaf3' }),
    font: '700 13px Georgia, serif',
  }),
});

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
    const tipOverlay = new Overlay({ element: tip, offset: [0, -20], positioning: 'bottom-center' });

    const map = new Map({
      target: target.current,
      layers: [new TileLayer({ source: new OSM() }), new VectorLayer({ source, style: pinStyle })],
      overlays: [tipOverlay],
      view: new View({ center: fromLonLat([branches[0].lon, branches[0].lat]), zoom: 13 }),
    });

    const hit = (pixel) => map.forEachFeatureAtPixel(pixel, (feature) => feature);
    map.on('pointermove', (event) => {
      const feature = event.dragging ? undefined : hit(event.pixel);
      map.getTargetElement().style.cursor = feature ? 'pointer' : '';
      if (!feature) { tipOverlay.setPosition(undefined); return; }
      const name = document.createElement('strong');
      name.textContent = feature.get('shop');
      tip.replaceChildren(name, feature.get('address'));
      tipOverlay.setPosition(feature.getGeometry().getCoordinates());
    });
    map.on('click', (event) => {
      const feature = hit(event.pixel);
      if (feature) window.location.hash = `#/branch/${feature.getId()}`;
    });

    map.updateSize();
    map.getView().fit(boundingExtent(source.getFeatures().map((f) => f.getGeometry().getCoordinates())), {
      padding: [70, 50, 40, 50],
      maxZoom: 15,
    });
    return () => map.setTarget(undefined);
  }, [branches]);

  return <div ref={target} className="branch-map" role="region" aria-label="Map of cafe branches. Use the list to open a branch with the keyboard." />;
}
