import { useEffect, useRef } from 'react';
import Map from 'ol/Map.js';
import Overlay from 'ol/Overlay.js';
import View from 'ol/View.js';
import TileLayer from 'ol/layer/Tile.js';
import OSM from 'ol/source/OSM.js';
import { boundingExtent } from 'ol/extent.js';
import { fromLonLat } from 'ol/proj.js';
import 'ol/ol.css';

// Метки — обычные ссылки поверх карты: клик, клавиатура и «открыть в новой вкладке» работают сами.
function createMarker(branch) {
  const link = document.createElement('a');
  link.className = 'map-marker';
  link.href = `#/branch/${branch.id}`;
  link.setAttribute('aria-label', `${branch.shop}, ${branch.address}`);

  const pin = document.createElement('span');
  pin.className = 'map-pin';
  const letter = document.createElement('span');
  letter.textContent = branch.shop.slice(0, 1);
  pin.append(letter);
  const tip = document.createElement('span');
  tip.className = 'map-tip';
  const name = document.createElement('strong');
  name.textContent = branch.shop;
  tip.append(name, branch.address);
  link.append(pin, tip);
  return link;
}

export default function BranchMap({ branches }) {
  const target = useRef(null);

  useEffect(() => {
    if (!branches.length) return undefined;
    const points = branches.map((branch) => fromLonLat([branch.lon, branch.lat]));
    const map = new Map({
      target: target.current,
      layers: [new TileLayer({ source: new OSM() })],
      view: new View({ center: points[0], zoom: 13 }),
    });
    branches.forEach((branch, index) => {
      map.addOverlay(new Overlay({
        element: createMarker(branch),
        position: points[index],
        positioning: 'bottom-center',
      }));
    });
    map.updateSize();
    map.getView().fit(boundingExtent(points), { padding: [70, 50, 40, 50], maxZoom: 15 });
    return () => map.setTarget(undefined);
  }, [branches]);

  return <div ref={target} className="branch-map" role="region" aria-label="Map of cafe branches" />;
}
