import { MapContainer, TileLayer, LayersControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';

export default function Map() {
  return (
    <MapContainer 
      center={[-3.7928, 102.2608]} // Koordinat Bengkulu
      zoom={15} 
      maxZoom={21}
      className="h-full w-full"
    >
      <LayersControl position="topright">
  {/* GOOGLE ROADMAP: Tajam, Bersih, Skala Jalan Jelas */}
  <LayersControl.BaseLayer checked name="Google Maps (Roadmap)">
    <TileLayer
      url="https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
      subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
      maxZoom={21}
      attribution="&copy; Google Maps"
    />
  </LayersControl.BaseLayer>

  {/* GOOGLE SATELLITE: Untuk detail fisik bangunan/kios */}
  <LayersControl.BaseLayer name="Google Maps (Satellite)">
    <TileLayer
      url="https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
      subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
      maxZoom={21}
      attribution="&copy; Google Maps"
    />
  </LayersControl.BaseLayer>

  {/* ESRI LIGHT GRAY: Kalau mau tetap pakai gaya abu-abu profesional */}
  <LayersControl.BaseLayer name="Mode Profesional (Abu-abu)">
    <TileLayer
      url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
      maxNativeZoom={20}
      maxZoom={36}
      attribution="Tiles &copy; Esri"
    />
  </LayersControl.BaseLayer>
</LayersControl>

      <GeomanIntegration />
    </MapContainer>
  );
}

function GeomanIntegration() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    
    // Aktifkan Tools Gambar
    map.pm.addControls({
      position: 'topleft',
      drawMarker: true,
      drawPolygon: true,
      editMode: true,
      removalMode: true,
    });

    map.on('pm:create', (e: any) => {
      const geoJson = e.layer.toGeoJSON();
      console.log("Koordinat Siap Simpan:", JSON.stringify(geoJson.geometry));
      
      const nama = prompt("Masukkan Nama Kios/Wilayah:");
      if (nama) {
        e.layer.bindPopup(`<strong>${nama}</strong>`).openPopup();
      }
    });
  }, [map]);

  return null;
}