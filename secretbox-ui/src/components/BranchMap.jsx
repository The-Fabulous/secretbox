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
import { display } from '../utils/branchHours';
import { branchMenuUrl } from '../utils/branchMenuUrl';
import { DOOM_KFC, DOOM_COLOR, isDoomPoint, specialMapUrl } from '../utils/specialMapPoints';
import 'ol/ol.css';

const styleCache = new Map();

function pinStyles(feature) {
  const shop = String(feature.get('shop'));
  const hover = Boolean(feature.get('hover') || feature.get('selected'));
  if (isDoomPoint(String(feature.getId()))) {
    const key = `doom|${hover}`;
    if (!styleCache.has(key)) {
      const scale = hover ? 1.12 : 1;
      const ring = (radius, color, border, width, zIndex) => new Style({
        zIndex,
        image: new CircleStyle({
          radius: radius * scale,
          fill: new Fill({ color }),
          stroke: new Stroke({ color: border, width }),
        }),
      });
      styleCache.set(key, [
        ring(34, 'rgba(78, 255, 0, 0.10)', 'rgba(96, 255, 0, 0.22)', 1, 30),
        ring(26, 'rgba(80, 255, 0, 0.20)', 'rgba(96, 255, 0, 0.40)', 2, 31),
        ring(19, 'rgba(45, 215, 0, 0.48)', '#75ed29', 2, 32),
        new Style({
          zIndex: 33,
          image: new CircleStyle({
            radius: 14 * scale,
            fill: new Fill({ color: '#122b10' }),
            stroke: new Stroke({ color: '#a9ff49', width: 3 }),
          }),
          text: new Text({
            text: 'KFC',
            fill: new Fill({ color: '#c6ff91' }),
            font: '900 9px Arial, sans-serif',
          }),
        }),
      ]);
    }
    return styleCache.get(key);
  }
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
        network_id: branch.network_id,
        address: branch.address,
        hours: branch.hours,
      });
      feature.setId(branch.id);
      return feature;
    });
    const source = new VectorSource({ features });

    const tip = document.createElement('div');
    tip.className = 'map-tip';
    const tipOverlay = new Overlay({ element: tip, offset: [0, -26], positioning: 'bottom-center', stopEvent: false });
    const popup = document.createElement('div');
    popup.className = 'map-branch-popup';
    popup.setAttribute('role', 'group');
    const popupOverlay = new Overlay({
      element: popup, offset: [0, -23], positioning: 'bottom-center', autoPan: { margin: 16 },
    });

    const map = new OlMap({
      target: target.current,
      layers: [
        new TileLayer({ source: new OSM(), className: 'map-tiles' }),
        new VectorLayer({ source, style: pinStyles }),
      ],
      overlays: [tipOverlay, popupOverlay],
      controls: defaultControls().extend([new ScaleLine({ units: 'metric', bar: false })]),
      view: new View({
        center: fromLonLat([branches[0].lon, branches[0].lat]),
        zoom: 12,
        minZoom: 10,
        maxZoom: 18,
      }),
    });

    const hit = (pixel) => map.forEachFeatureAtPixel(pixel, (feature) => {
      // The decorative glow must not steal clicks from neighbouring cafe pins.
      if (isDoomPoint(String(feature.getId()))) {
        const center = map.getPixelFromCoordinate(feature.getGeometry().getCoordinates());
        if (!center || Math.hypot(pixel[0] - center[0], pixel[1] - center[1]) > 19) return undefined;
      }
      return feature;
    }, { hitTolerance: 4 });
    let selected = null;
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
      if (!feature || selected) { tipOverlay.setPosition(undefined); return; }
      const row = document.createElement('span');
      row.className = 'map-tip-shop';
      const dot = document.createElement('i');
      dot.className = 'legend-dot';
      dot.style.background = isDoomPoint(String(feature.getId())) ? DOOM_COLOR : shopColor(feature.get('shop'));
      const name = document.createElement('strong');
      name.textContent = isDoomPoint(String(feature.getId())) ? DOOM_KFC.title : feature.get('shop');
      row.append(dot, name);
      const address = document.createElement('span');
      address.className = 'map-tip-address';
      address.textContent = feature.get('address');
      tip.replaceChildren(row, address);
      tipOverlay.setPosition(feature.getGeometry().getCoordinates());
    });
    const ru = navigator.language.toLowerCase().startsWith('ru');
    const copy = ru
      ? { question: 'Перейти к меню филиала?', menu: 'Перейти в меню', details: 'Карточка филиала', close: 'Закрыть' }
      : { question: 'Open this branch’s menu?', menu: 'Open menu', details: 'Branch details', close: 'Close' };

    function closePopup(returnFocus = false) {
      if (selected) selected.set('selected', false);
      selected = null;
      popupOverlay.setPosition(undefined);
      if (returnFocus) map.getTargetElement()?.focus({ preventScroll: true });
    }

    function text(tag, className, value) {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = value;
      return element;
    }

    function showPopup(feature) {
      if (selected) selected.set('selected', false);
      selected = feature;
      feature.set('selected', true);
      tipOverlay.setPosition(undefined);
      const id = String(feature.getId());
      const shop = feature.get('shop');
      const link = branchMenuUrl({ shop, id, network_id: feature.get('network_id') });
      const close = text('button', 'map-branch-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', copy.close);
      close.addEventListener('click', () => closePopup(true));
      const name = text('strong', 'map-branch-name', shop);
      const address = text('p', 'map-branch-address', feature.get('address'));
      const details = text('a', 'button button-quiet', copy.details);
      details.href = `#/branch/${encodeURIComponent(id)}`;
      const actions = document.createElement('div');
      actions.className = 'map-branch-actions';
      let focusTarget = details;
      popup.setAttribute('aria-label', link ? copy.question : shop);
      const hours = display({ id, shop, hours: feature.get('hours') }, navigator.language.startsWith('ru') ? 'ru' : 'en');
      popup.replaceChildren(close, name, address, text('p', 'map-branch-address', hours));
      if (link) {
        popup.append(text('p', 'map-branch-question', copy.question));
        const menu = text('a', 'button button-primary', copy.menu);
        menu.href = link;
        actions.append(menu);
        focusTarget = menu;
      }
      actions.append(details);
      popup.append(actions);
      popupOverlay.setPosition(feature.getGeometry().getCoordinates());
      focusTarget.focus({ preventScroll: true });
    }

    function onKeyDown(event) {
      if (event.key === 'Escape' && selected) {
        event.preventDefault();
        closePopup(true);
      }
    }
    const element = map.getTargetElement();
    element.addEventListener('keydown', onKeyDown);
    // The external Doom point opens from the immediate user click, avoiding
    // delayed popup blocking. Normal cafe markers still use singleclick.
    let lastDoomClick = 0;
    map.on('click', (event) => {
      const feature = hit(event.pixel);
      const href = feature && specialMapUrl(String(feature.getId()));
      if (!href) return;
      const now = Date.now();
      if (now - lastDoomClick < 450) return;
      lastDoomClick = now;
      window.open(href, '_blank', 'noopener,noreferrer');
    });
    map.on('singleclick', (event) => {
      const feature = hit(event.pixel);
      if (!feature) { closePopup(); return; }
      if (isDoomPoint(String(feature.getId()))) return;
      const href = branchMenuUrl({
        id: String(feature.getId()),
        shop: feature.get('shop'),
        network_id: feature.get('network_id'),
      });
      if (href) window.location.assign(href);
      else showPopup(feature);
    });

    map.updateSize();
    map.getView().fit(boundingExtent(source.getFeatures().map((f) => f.getGeometry().getCoordinates())), {
      padding: [70, 55, 50, 55],
      maxZoom: 14,
    });
    return () => { element.removeEventListener('keydown', onKeyDown); map.dispose(); };
  }, [branches]);

  return <div ref={target} className="branch-map" tabIndex={0} role="region" aria-label="Map of cafe branches and special locations. Select a marker to open its menu or use the list with the keyboard." />;
}
