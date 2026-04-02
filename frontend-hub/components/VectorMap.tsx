"use client";
import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import * as turf from '@turf/turf';
import 'maplibre-gl/dist/maplibre-gl.css';
import "@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css";

const MAPBOX_DRAW_STYLES = [
  { 'id': 'gl-draw-polygon-fill-inactive', 'type': 'fill', 'filter': ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon']], 'paint': { 'fill-color': '#4f46e5', 'fill-opacity': 0.1 } },
  { 'id': 'gl-draw-polygon-stroke-inactive', 'type': 'line', 'filter': ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon']], 'paint': { 'line-color': '#4f46e5', 'line-width': 2 } },
  { 'id': 'gl-draw-polygon-fill-active', 'type': 'fill', 'filter': ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']], 'paint': { 'fill-color': '#f59e0b', 'fill-opacity': 0.2 } },
  { 'id': 'gl-draw-polygon-stroke-active', 'type': 'line', 'filter': ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']], 'paint': { 'line-color': '#f59e0b', 'line-width': 3 } },
  { 'id': 'gl-draw-polygon-and-line-vertex-active', 'type': 'circle', 'filter': ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point']], 'paint': { 'circle-radius': 8, 'circle-color': '#f59e0b' } }
];

export default function VectorMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const draw = useRef<MapboxDraw | null>(null);

  const [selectedKiosk, setSelectedKiosk] = useState<any>(null);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', geometry: null as any });
  const [measurements, setMeasurements] = useState({ area: 0, perimeters: [] as any[] });
  const [toast, setToast] = useState<{show: boolean, msg: string} | null>(null);

  // --- 1. LOGIKA SYNC VISUAL (NOMOR & LABEL) ---
  const updatePrecisionLayers = (feature: any) => {
    if (!feature || !map.current) return;
    const coords = feature.geometry.coordinates[0];
    const labelFeatures: any[] = [];
    const numberFeatures: any[] = [];
    const sideData: any[] = [];

    coords.forEach((coord: any, index: number) => {
      if (index === coords.length - 1) return;
      numberFeatures.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: coord },
        properties: { text: (index + 1).toString() }
      });
    });

    for (let i = 0; i < coords.length - 1; i++) {
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const dist = turf.distance(turf.point(p1), turf.point(p2), { units: 'meters' });
      const mid = turf.midpoint(turf.point(p1), turf.point(p2));

      labelFeatures.push({
        type: 'Feature',
        geometry: mid.geometry,
        properties: { distance: `${dist.toFixed(2)} m` }
      });
      sideData.push({ val: dist.toFixed(2), from: i, to: i + 1 });
    }

    setMeasurements({ area: turf.area(feature), perimeters: sideData });
    if (map.current.getSource('precision-numbers')) {
      (map.current.getSource('precision-numbers') as any).setData({ type: 'FeatureCollection', features: numberFeatures });
      (map.current.getSource('precision-labels') as any).setData({ type: 'FeatureCollection', features: labelFeatures });
    }
  };

  // --- 2. EDIT PANJANG MANUAL (PARAMETRIC) ---
  const handleEdgeEdit = (index: number, newDist: string) => {
    const distMeters = parseFloat(newDist);
    if (isNaN(distMeters) || distMeters <= 0) return;

    const all = draw.current?.getAll();
    const feature = all?.features[0];
    if (!feature) return;

    const coords = [...(feature.geometry as any).coordinates[0]];
    const pStart = coords[index];
    const pEnd = coords[index + 1];

    const bearing = turf.bearing(turf.point(pStart), turf.point(pEnd));
    const newPoint = turf.destination(turf.point(pStart), distMeters, bearing, { units: 'meters' });

    coords[index + 1] = newPoint.geometry.coordinates;
    feature.geometry.coordinates = [coords];
    draw.current?.add(feature);
    updatePrecisionLayers(feature);
    setFormData(prev => ({ ...prev, geometry: feature.geometry }));
  };

  // --- 3. FETCH & DATABASE ACTIONS ---
  const loadKiosks = async () => {
    try {
      const res = await fetch('http://localhost:3000/kiosks');
      const data = await res.json();
      const kiosksArray = Array.isArray(data) ? data : [];
      const geojsonData: any = {
        type: 'FeatureCollection',
        features: kiosksArray.map((k: any) => ({
          type: 'Feature',
          properties: { name: k.name, id: k.id, area: k.area },
          geometry: k.geometry
        }))
      };

      if (map.current?.getSource('existing-kiosks')) {
        (map.current.getSource('existing-kiosks') as any).setData(geojsonData);
      }
    } catch (err) { console.error(err); }
  };

const handleSave = async () => {
  // 1. Ambil data langsung dari engine Draw (Bukan cuma dari State)
  const drawnData = draw.current?.getAll();
  const currentFeature = drawnData?.features[0];

  if (!formData.name) return alert("Nama Merchant wajib diisi!");
  if (!currentFeature) return alert("Gambar poligon belum terdeteksi!");

  console.log("Kirim ke Backend:", {
    name: formData.name,
    area: measurements.area,
    geometry: currentFeature.geometry // Pastikan ambil dari sini
  });

  try {
    const res = await fetch('http://localhost:3000/kiosks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.name,
        area: measurements.area,
        geometry: currentFeature.geometry // Data Spasial Mentah
      }),
    });

    if (res.ok) {
      setToast({ show: true, msg: "Data Tersimpan ke Database!" });
      setShowForm(false);
      draw.current?.deleteAll();
      loadKiosks(); // Refresh peta
      setTimeout(() => setToast(null), 3000);
    } else {
      const err = await res.json();
      alert("Server Error: " + err.message);
    }
  } catch (err) {
    console.error(err);
    alert("Gagal terhubung ke Backend!");
  }
};

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus kios ini secara permanen dari database?")) return;
    try {
      const res = await fetch(`http://localhost:3000/kiosks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setToast({ show: true, msg: "Data berhasil dihapus!" });
        setSelectedKiosk(null);
        loadKiosks();
        setTimeout(() => setToast(null), 3000);
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://tiles.openfreemap.org/styles/liberty', 
      center: [102.2608, -3.7928],
      zoom: 18,
    });

    draw.current = new MapboxDraw({ displayControlsDefault: false, styles: MAPBOX_DRAW_STYLES });
    map.current.addControl(draw.current as any);

    map.current.on('load', () => {
      // Layers for Existing Data
      map.current!.addSource('existing-kiosks', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.current!.addLayer({ id: 'kiosks-fill', type: 'fill', source: 'existing-kiosks', paint: { 'fill-color': '#4f46e5', 'fill-opacity': 0.15 } });
      map.current!.addLayer({ id: 'kiosks-outline', type: 'line', source: 'existing-kiosks', paint: { 'line-color': '#4f46e5', 'line-width': 2 } });
      
      // Layers for Precision Visuals
      map.current!.addSource('precision-numbers', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.current!.addLayer({ id: 'layer-numbers', type: 'symbol', source: 'precision-numbers', layout: { 'text-field': ['get', 'text'], 'text-size': 12 }, paint: { 'text-color': '#fff' } });
      map.current!.addSource('precision-labels', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.current!.addLayer({ id: 'layer-labels', type: 'symbol', source: 'precision-labels', layout: { 'text-field': ['get', 'distance'], 'text-size': 10, 'text-offset': [0, -1.2] }, paint: { 'text-color': '#f59e0b', 'text-halo-color': '#fff', 'text-halo-width': 2 } });

      loadKiosks();

      // Click event for existing kiosks
      map.current!.on('click', 'kiosks-fill', (e) => {
        if (e.features) setSelectedKiosk(e.features[0].properties);
      });
    });

    const onRender = (e: any) => { if (e.features?.length > 0) updatePrecisionLayers(e.features[0]); };
    map.current.on('draw.create', (e) => { onRender(e); setShowForm(true); setActiveTool(null); });
    map.current.on('draw.update', onRender);
    map.current.on('draw.selectionchange', onRender);
  }, []);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-slate-950 font-sans">
      <div ref={mapContainer} className="h-full w-full" />

      {/* HEADER */}
      <div className="absolute top-8 left-8 z-10 bg-white/95 backdrop-blur-xl px-6 py-4 rounded-[28px] shadow-2xl border border-white">
        <h1 className="text-base font-black text-slate-900 tracking-tight">Merchant-Hub <span className="text-indigo-600 italic">Parametric</span></h1>
        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.2em]">Geo-Intelligence Unit</p>
      </div>

      {/* TOOLBAR */}
      <div className="absolute left-8 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-4 bg-slate-900/95 backdrop-blur-2xl p-4 rounded-[40px] shadow-2xl border border-white/10">
        <button 
          onClick={() => { draw.current?.changeMode('draw_polygon'); setActiveTool('polygon'); }} 
          className={`p-4 rounded-[26px] transition-all ${activeTool === 'polygon' ? 'bg-indigo-500 text-white scale-110 shadow-lg' : 'text-slate-500 hover:text-indigo-400'}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 3v18"/><path d="M3 12h18"/><path d="m18 9 3 3-3 3"/><path d="m6 9-3 3 3 3"/></svg>
        </button>
      </div>

      {/* INFO CARD: EXISTING KIOSK (Untuk Delete) */}
      {selectedKiosk && (
        <div className="absolute top-32 left-8 z-20 w-80 animate-in slide-in-from-left-10 duration-500">
          <div className="bg-slate-900/95 backdrop-blur-2xl p-8 rounded-[40px] shadow-2xl border border-white/10 text-white">
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Registered Data</p>
                <h2 className="text-2xl font-black leading-tight tracking-tight">{selectedKiosk.name}</h2>
              </div>
              <button onClick={() => setSelectedKiosk(null)} className="text-slate-500 hover:text-white"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="space-y-4">
              <div className="bg-white/5 p-4 rounded-2xl">
                <p className="text-[9px] text-slate-500 font-bold uppercase mb-1">Area Size</p>
                <p className="text-sm font-mono text-indigo-300">{Number(selectedKiosk.area).toFixed(2)} m²</p>
              </div>
              <button 
                onClick={() => handleDelete(selectedKiosk.id)}
                className="w-full py-4 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white rounded-[20px] font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PARAMETRIC PANEL (KIRI BAWAH - Untuk Save) */}
      {showForm && (
        <div className="absolute bottom-10 left-10 z-20 w-[400px] animate-in slide-in-from-bottom-10">
          <div className="bg-white/95 backdrop-blur-3xl p-10 rounded-[48px] shadow-[0_40px_100px_rgba(0,0,0,0.3)] border border-white text-slate-900">
            <h3 className="text-xl font-black mb-6 italic underline decoration-indigo-500">Parametric Configuration</h3>
            <div className="space-y-3 mb-8 max-h-56 overflow-y-auto pr-2 custom-scrollbar">
              {measurements.perimeters.map((side, i) => (
                <div key={i} className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-100 group hover:border-indigo-300 transition-all">
                  <div className="w-8 h-8 bg-slate-900 text-white rounded-xl flex items-center justify-center text-[10px] font-black">{side.from + 1}→{side.to + 1}</div>
                  <input type="number" step="0.01" className="flex-1 bg-transparent font-mono font-bold text-slate-800 outline-none" value={side.val} onChange={(e) => handleEdgeEdit(i, e.target.value)} />
                  <span className="text-[10px] font-black text-slate-300 uppercase">Meter</span>
                </div>
              ))}
            </div>
            <input className="w-full px-8 py-5 bg-slate-100 border-2 border-transparent rounded-[24px] font-bold text-slate-900 focus:border-indigo-500 focus:bg-white outline-none mb-4" placeholder="Nama Merchant..." value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
            <div className="flex gap-3">
              <button onClick={() => { setShowForm(false); draw.current?.deleteAll(); }} className="flex-1 py-5 text-xs font-black text-slate-400 uppercase">Reset</button>
              <button onClick={handleSave} className="flex-[2] py-5 bg-indigo-600 text-white rounded-[24px] text-xs font-black uppercase shadow-xl shadow-indigo-500/40">Simpan Ke Database</button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast?.show && (
        <div className="absolute top-10 right-10 z-[3000] bg-indigo-600 text-white px-8 py-5 rounded-[24px] shadow-2xl animate-in slide-in-from-right-10 flex items-center gap-4">
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center shadow-inner">✓</div>
          <p className="text-sm font-black tracking-tight">{toast.msg}</p>
        </div>
      )}
    </div>
  );
}