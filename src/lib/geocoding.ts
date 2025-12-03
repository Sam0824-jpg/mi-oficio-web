export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  try {
    // Usamos Nominatim (OpenStreetMap) que es gratuito.
    // Requiere un User-Agent válido para no ser bloqueado.
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
    
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'MiOficioWeb/1.0 (samuel@example.com)' // Reemplaza con un identificador real si es posible
      }
    });

    if (!res.ok) {
        console.warn(`Geocoding error: ${res.statusText}`);
        return null;
    }

    const data = await res.json();

    if (data && data.length > 0) {
      const location = data[0];
      return {
        lat: parseFloat(location.lat),
        lng: parseFloat(location.lon)
      };
    } else {
      console.warn(`Geocoding failed for address "${address}": No results found.`);
      return null;
    }
  } catch (error) {
    console.error("Error calling OpenStreetMap Geocoding API:", error);
    return null;
  }
}
