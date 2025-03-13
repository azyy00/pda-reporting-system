import L from 'leaflet';
import Foods from '../assets/Food.png';
import Market from '../assets/supermarket.png';
import School from '../assets/school.png';
import Shop from '../assets/shop.png';

// Base establishment styles
export const establishmentStyles = {
  food: {
    iconSize: [20, 20],
    iconAnchor: [15, 30],
    textColor: '#CD5C08',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  market: {
    iconSize: [30, 30],
    iconAnchor: [-6, 5],
    textColor: '#006633',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  school: {
    iconSize: [30, 30],
    iconAnchor: [-6, 5],
    textColor: '#000000',
    fontSize: '14px',
    fontWeight: 'normal'
  },
  shop: {
    iconSize: [25, 25],
    iconAnchor: [-7, 10],
    textColor: '#006BFF',
    fontSize: '13px',
    fontWeight: 'bold'
  }
};

// Location-specific overrides
export const locationOverrides = {
  'Isang Cusina': {
    iconSize: [25, 25],
    iconAnchor: [20, 35],
    textColor: '#FF4400'
  },
  'Jollibee': {
    iconSize: [30, 30],
    iconAnchor: [20, 35],
    textColor: '#FF0000'
  }
};

// Street names and locations
export const streetNames = [
  { lat: 13.6989, lng: 123.4856, text: 'Belen', rotation: -5, fontSize: '13px' },
  { lat: 13.6994, lng: 123.4876, text: 'Belen', rotation: -20, fontSize: '13px' },
  { lat: 13.6990, lng: 123.4819, text: 'Belen', rotation: 16, fontSize: '13px' },
  { lat: 13.6995, lng: 123.4882, text: 'Burgos', rotation: -98, fontSize: '10px' },
  { lat: 13.6985, lng: 123.4882, text: 'Burgos', rotation: -90, fontSize: '10px' },
  { lat: 13.6974, lng: 123.4848, text: 'Panday', rotation: -8, fontSize: '13px' },
  // ...add all other street names here
];

// Icon mapping
export const iconMap = {
  food: Foods,
  market: Market,
  school: School,
  shop: Shop
};

// Custom marker creation function
export const createCustomMarker = (mapInstance, iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
  if (!mapInstance) return null;
  
  const marker = L.marker([lat, lng], {
    icon: L.divIcon({
      className: 'icon-with-label',
      html: `<div style="display: flex; align-items: center;">
              <img src="${iconUrl}" style="width: ${iconSize[0]}px; height: ${iconSize[1]}px; margin-right: 5px;" />
              <span style="color: ${textColor};">${text}</span>
          </div>`,
      iconSize: [iconSize[0] + 50, iconSize[1]],
      iconAnchor: [iconAnchor[0] + 25, iconAnchor[1]]
    })
  }).addTo(mapInstance);

  return marker;
};

// Street text marker function
export const addStreetMarker = (mapInstance, lat, lng, text, rotation = 0, fontSize = '13px', color = '#9F8383') => {
  return L.marker([lat, lng], {
    icon: L.divIcon({
      className: 'text-marker',
      html: `
        <div style="
          font-size: ${fontSize};
          font-weight: bold;
          color: ${color};
          transform: rotate(${rotation}deg);
          white-space: nowrap;
        ">
          ${text}
        </div>
      `,
      iconSize: [100, 30],
    })
  }).addTo(mapInstance);
};
