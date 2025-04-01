import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Foods from '../assets/Food.png'; // Import the image
import Market from '../assets/supermarket.png'; 
import School from '../assets/school.png'; 
import Shop from '../assets/shop.png'; 
import RCF from '../assets/fuelgas.png';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/Map.css'; // Updated import path

const graph = {
  "A1": { "A2": null, "A3": null, "GCC": null },
  "A2": { "B1": null, "A1": null, "A4": null },
  "A3": { "A1": null, "Paborito": null, "A7": null, "B10": null },
  "A4": { "A2": null, "A5": null, "B6": null },
  "A5": { "A4": null, "A6": null, "7/11": null, "LCC": null },
  "A6": { "A5": null, "A7": null },
  "A7": { "A3": null, "A8": null, "A6": null, "C4": null },
  "A8": { "A7": null, "A9": null, "jolibee": null, "Grace": null },
  "Grace": { "A8": null, "Doña": null },
  "Doña": { "Grace": null, "C5": null },
  "GCC": { "A1": null, "Paborito": null },
  "A9": { "A8": null, "Prime 1": null, "Solid Metal": null, "C9": null },
  "A10": { "Prime 1": null, "B6": null, "LCC": null, "D4": null },
  "Prime 1": { "A9": null, "A10": null },
  "B1": { "Isang Cusina": null, "B3": null, "A2": null, "B2": null },
  "Isang Cusina": { "B1": null },
  "LCC": { "A5": null, "A10": null },
  "jolibee": { "A8": null, "7/11": null },
  "7/11": { "jolibee": null, "A5": null },
  "B2": { "B1": null, "Paborito": null, "C2": null },
  "Paborito": { "B2": null, "A3": null },
  "B3": { "B5": null, "St Paul": null, "B1": null },
  "St Paul": { "B3": null, "B4": null },
  "B4": { "St Paul": null, "E2": null, "B6": null, "B7": null },
  "B5": { "F10": null, "B3": null },
  "B6": { "B4": null, "A4": null, "A10": null, "B8": null },
  "B7": { "B9": null, "B4": null, "Central": null },
  "B8": { "Central": null, "B6": null, "D4": null, "D7": null },
  "Central": { "B8": null, "B7": null },
  "B9": { "G1": null, "B7": null },
  "B10": { "A3": null, "C4": null, "C1": null },
  "C1": { "C2": null, "C3": null, "B10": null },
  "C2": { "B2": null, "C1": null },
  "C3": { "C1": null },
  "C4": { "A7": null, "B10": null, "C6": null, "C5": null },
  "C5": { "C4": null, "Doña": null, "C7": null, "C9": null },
  "C6": { "C4": null, "C7": null },
  "C7": { "C5": null, "C6": null, "C8": null },
  "C8": { "C7": null, "H1": null },
  "C9": { "C5": null, "C10": null, "A9": null },
  "C10": { "C9": null, "101": null, "D3": null },
  "D1": { "101": null, "Solid Metal": null, "D2": null, "D4": null },
  "Solid Metal": { "D1": null, "A9": null },
  "101": { "D1": null, "C10": null },
  "D2": { "D5": null, "D1": null, "D3": null },
  "D3": { "C10": null, "D2": null, "G10": null },
  "D4": { "A10": null, "B8": null, "Motortrade": null, "D1": null },
  "D5": { "Motortrade": null, "D6": null, "D2": null },
  "Motortrade": { "D5": null, "D4": null },
  "D6": { "D5": null, "D7": null },
  "D7": { "D6": null, "D8": null, "B8": null },
  "D8": { "D7": null, "D9": null, "G4": null },
  "D9": { "D8": null, "D10": null, "G3": null },
  "D10": { "D9": null, "E1": null },
  "E1": { "D10": null, "E2": null, "G1": null, "PSU": null },
  "PSU": { "E1": null, "7-Eleven": null },
  "7-Eleven": { "PSU": null, "F3": null },
  "E2": { "F9": null, "E1": null, "B4": null },
  "E3": { "F5": null, "F10": null, "F9": null },
  "E4": { "E5": null, "F5": null, "E7": null },
  "E5": { "E4": null, "E6": null },
  "E6": { "E5": null, "E7": null, "E8": null },
  "E7": { "E4": null, "E6": null, "E9": null },
  "E8": { "E6": null, "E9": null, "E10": null },
  "E9": { "E7": null, "E8": null, "F1": null },
  "E10": { "E8": null, "F1": null, "F2": null },
  "F1": { "E10": null, "E9": null, "F3": null },
  "F2": { "E10": null, "F3": null },
  "F3": { "F2": null, "F1": null, "7-Eleven": null },
  "F5": { "E4": null, "E3": null },
  "F9": { "E2": null, "E3": null },
  "F10": { "E3": null, "B5": null },
  "G1": { "E1": null, "B9": null, "G2": null },
  "G2": { "G1": null },
  "G3": { "D9": null },
  "G4": { "D8": null, "G5": null },
  "G5": { "G4": null, "G6": null },
  "G6": { "G5": null, "G7": null },
  "G7": { "G6": null, "G8": null },
  "G8": { "G7": null, "G9": null },
  "G9": { "G8": null, "G10": null },
  "G10": { "D3": null, "G9": null },
  "H1": { "C8": null }
};


const coordinates = {
  'A1': [13.699208, 123.488681], 'A2': [13.699149, 123.488221],
       'A3': [13.699368, 123.489980], 'A4': [13.698364, 123.488196],
       'A5': [13.698301, 123.489024], 'A6': [13.698728, 123.489034],
       'A7': [13.698762, 123.490014], 'A8': [13.698245, 123.490011],
       'A9': [13.697875, 123.490022], 'A10': [13.697858, 123.489030],
       'B1': [13.699606, 123.488171], 'B2': [13.700247, 123.489926],
       'B3': [13.699146, 123.486900], 'B4': [13.697783, 123.486905],
       'B5': [13.698998, 123.486036], 'B6': [13.697838, 123.488179],
       'B7': [13.696867, 123.486868], 'B8': [13.696861, 123.488140],
       'B9': [13.696837, 123.486491], 'B10': [13.699646, 123.491924],
       'C1': [13.700565, 123.491895], 'C2': [13.700402, 123.490970],
       'C3': [13.700838, 123.492998], 'C4': [13.698776, 123.491974],
       'C5': [13.698165, 123.492020], 'C6': [13.698856, 123.494610],
       'C7': [13.698109, 123.494595], 'C8': [13.697762, 123.495973],
       'C9': [13.697909, 123.492027], 'C10': [13.696925, 123.492063],
       'D1': [13.696867, 123.490069], 'D2': [13.696142, 123.490097],
       'D3': [13.696348, 123.492127], 'D4': [13.696903, 123.489051],
       'D5': [13.696022, 123.489160], 'D6': [13.695563, 123.489277],
       'D7': [13.695309, 123.488162], 'D8': [13.695217, 123.487718],
       'D9': [13.694362, 123.484679], 'D10': [13.694148, 123.483893],
       'E1': [13.696391, 123.483597], 'E2': [13.697178, 123.483450],
       'E3': [13.698649, 123.483274], 'E4': [13.699137, 123.481457],
       'E5': [13.699375, 123.480658], 'E6': [13.698253, 123.480420],
       'E7': [13.698149, 123.481462], 'E8': [13.697806, 123.480417],
       'E9': [13.697720, 123.481495], 'E10': [13.696611, 123.480873],
       'F1': [13.697021, 123.481569], 'F2': [13.695979, 123.481021],
       'F3': [13.696077, 123.481812], 'F4': [13.698843, 123.482426],
       'F5': [13.699074, 123.481638], 'F6': [13.698610, 123.481601],
       'F7': [13.698465, 123.482325], 'F8': [13.697695, 123.481662],
       'F9': [13.697941, 123.483354], 'F10': [13.698885, 123.485161],
       'G1': [13.696780215809977, 123.48597164839553], 'G2': [13.695886, 123.485995],
       'G3': [13.693068, 123.485034], 'G4': [13.694358, 123.487732],
       'G5': [13.694223, 123.487709], 'G6': [13.693819, 123.487637],
       'G7': [13.692837, 123.487414], 'G8': [13.693722, 123.489786],
       'G9': [13.693317, 123.489903], 'G10': [13.693009, 123.489996],
       'H1': [13.697165, 123.495206],  'Doña': [13.69817974029666, 123.49166487977112],
       'Grace': [13.698202744971873, 123.49085506336408],
       'LCC': [13.698150796792255, 123.48902188498839],
       'jolibee': [13.698268952008979, 123.48973535258801],
       'Isang Cusina': [13.699867325966405, 123.48813303572474],
       'Solid Metal': [13.697788095385784, 123.49002555916495],
       'Central': [13.69686180863905, 123.48773276231992],
       'PSU': [13.696319555810275, 123.48313839665808],
       '101': [13.696876356056952, 123.49032310435933],
       'Paborito': [13.699819359892137, 123.48995062357689],
       'St Paul': [13.698117851445376, 123.48691280872642],
       'Prime 1': [13.697871461891504, 123.48962974417067],
       'GCC': [13.69921252587411, 123.48872733544137],
       '7/11': [13.698281317958433, 123.48945546424207],
       'Motortrade': [13.696393698189283, 123.48910830744917],
       '7-Eleven': [13.696143636228976, 123.48221147350071]
};

// Add this function before the dijkstra function
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Add this function before the Map component
function dijkstra(graph, start, end) {
  const distances = {};
  const previous = {};
  const unvisited = new Set();
  const visited = new Set();

  // Initialize distances
  for (let vertex in graph) {
    distances[vertex] = Infinity;
    previous[vertex] = null;
    unvisited.add(vertex);
  }
  distances[start] = 0;

  while (unvisited.size > 0) {
    // Find vertex with minimum distance
    let current = Array.from(unvisited).reduce((min, vertex) => 
      distances[vertex] < distances[min] ? vertex : min
    );

    if (current === end) break;
    if (distances[current] === Infinity) break;
    
    unvisited.delete(current);
    visited.add(current);

    // Update distances to neighboring vertices using actual geographic distances
    for (let neighbor in graph[current]) {
      if (!visited.has(neighbor)) {
        const [lat1, lng1] = coordinates[current];
        const [lat2, lng2] = coordinates[neighbor];
        
        // Calculate actual distance using Haversine formula
        const distance = calculateDistance(lat1, lng1, lat2, lng2);
        const totalDistance = distances[current] + distance;
        
        if (totalDistance < distances[neighbor]) {
          distances[neighbor] = totalDistance;
          previous[neighbor] = current;
        }
      }
    }
  }

  // Reconstruct path
  const path = [];
  let current = end;
  
  if (distances[end] === Infinity) {
    console.error('No path found to destination');
    return { path: [], distance: Infinity };
  }

  while (current !== null) {
    path.unshift(current);
    current = previous[current];
  }

  return {
    path,
    distance: distances[end]
  };
}

const getStatusBadge = (status) => {
  switch(status) {
    case 'working':  // Keep this case to handle existing data
    case 'in-progress':
      return '<span class="status-badges in-progress">In Progress</span>';
    case 'completed':
      return '<span class="status-badges completed">Completed</span>';
    case 'pending':
    default:
      return '<span class="status-badges pending">Pending</span>';
  }
};

const getPlumberInfo = (report) => {
  if (report.plumber_username) {
    return `
      <div class="plumber-info ${report.status === 'completed' ? 'completed' : ''}">
        <i class="bi ${report.status === 'completed' ? 'bi-check-circle-fill' : 'bi-person-check-fill'}"></i>
        <span>${report.plumber_username} ${report.status === 'completed' ? 'completed this report' : 'accepted this report'}</span>
      </div>
    `;
  }
  return '';
};

// Add this function before the Map component
const createPopupContent = (report) => {
  return `
    <div class="report-popup-container">
      <div class="report-popup-header">
        <h5>Report Details</h5>
      </div>

      ${report.proof ? `
        <div class="report-image-wrapper">
          <img
            src="${report.proof}"
            alt="Report Image"
            onerror="this.parentElement.style.display='none'"
          />
        </div>
      ` : ''}

      <div class="report-popup-content">
        <div class="status-date-row">
          <span class="status-badges ${report.status === 'working' ? 'in-progress' : report.status}">
            ${report.status === 'working' ? 'In Progress' : report.status}
          </span>
          <span class="date-text">Date: ${new Date(report.date).toLocaleDateString()}</span>
        </div>

        <div class="report-info-block">
          <div class="mb-1">
            <span class="report-field-label">Name:</span> 
            <span class="fw-bold">${report.client_name}</span>
          </div>
          <div class="small text-muted">
            <span class="report-field-label">Contact:</span> 
            ${report['contact no.']}
          </div>
        </div>

        <div class="report-info-block">
          <div class="mb-1">
            <span class="report-field-label">Address:</span> 
            ${report.address}
          </div>
          <div>
            <span class="report-field-label">Service:</span> 
            ${report['nature of service']}
          </div>
        </div>

        <div class="report-description-block">
          <span class="report-field-label">Details:</span> 
          ${report.service_description || ''}
        </div>
      </div>
    </div>
  `;
};

// At the top of the file, after imports
const customIcon = (type, name) => {
  const iconUrls = {
    'food': Foods,
    'market': Market,
    'school': School,
    'shop': Shop
  };

  return L.divIcon({
    className: 'custom-icon',
    html: `
      <div class="icon-container">
        <img 
          src="${iconUrls[type] || Foods}" 
          class="establishment-icon" 
          alt="${type}"
        />
        <span class="icon-label">${name}</span>
      </div>
    `,
    iconSize: [120, 32], // Increased width to accommodate the label
    iconAnchor: [16, 16], // Adjusted to center the icon
    popupAnchor: [0, -16]
  });
};

const Map = () => {
  // Add Icons function definition before state declarations
  const Icons = (iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
    if (!mapRef.current) return null;
    
    const marker = L.marker([lat, lng], {
      icon: L.divIcon({
        className: 'icon-with-label',
        html: `<div class="icon-container">
                <img src="${iconUrl}" class="establishment-icon" />
                <span class="icon-label">${text}</span>
              </div>`,
        iconSize: [iconSize[0] + 50, iconSize[1]],
        iconAnchor: [iconAnchor[0] + 25, iconAnchor[1]]
      }),
      establishmentName: text
    }).addTo(mapRef.current);

    // Add popup with edit/delete buttons
    marker.bindPopup(() => {
      const popupContent = document.createElement('div');
      popupContent.className = 'establishment-popup';
      popupContent.innerHTML = `
        <h3>${text}</h3>
        <div class="info-row">
          <i class="bi bi-geo-alt"></i>
          <span>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
        </div>
        <div class="action-buttons">
          <button class="edit-btn">
            <i class="bi bi-pencil"></i>
            Edit
          </button>
          <button class="delete-btn">
            <i class="bi bi-trash"></i>
            Delete
          </button>
        </div>
      `;

      // Add event listeners
      const editBtn = popupContent.querySelector('.edit-btn');
      const deleteBtn = popupContent.querySelector('.delete-btn');

      editBtn.addEventListener('click', () => {
        setEditingEstablishment({
          name: text,
          lat: lat,
          lng: lng,
          type: getEstablishmentType(iconUrl)
        });
        setShowEditModal(true);
        marker.closePopup();
      });

      deleteBtn.addEventListener('click', () => {
        handleDeleteEstablishment(text);
        marker.closePopup();
      });

      return popupContent;
    });

    return marker;
  };

  // Add this state for path information
  const [pathInfo, setPathInfo] = useState({ distance: 0, nodes: [] });
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const locationState = useLocation();
  const location = locationState.state?.location;
  const mapRef = useRef(null);
  const containerRef = useRef(null);
  const pathLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const [showEstablishmentModal, setShowEstablishmentModal] = useState(false);
  const [newEstablishment, setNewEstablishment] = useState({
    name: '',
    type: 'food', // Default type
    lat: '',
    lng: '',
  });
  const [tempMarker, setTempMarker] = useState(null);
  const establishmentMarkersRef = useRef([]);
  const [establishments, setEstablishments] = useState({});
  const [editingEstablishment, setEditingEstablishment] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const handleAddEstablishment = async () => {
    if (newEstablishment.name && newEstablishment.lat && newEstablishment.lng) {
        try {
            const response = await fetch('http://localhost:5000/api/locations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    location: `${newEstablishment.lat}, ${newEstablishment.lng}`,
                    location_name: newEstablishment.name,
                    type: newEstablishment.type
                })
            });

            if (response.ok) {
                const iconMap = {
                    food: Foods,
                    market: Market,
                    school: School,
                    shop: Shop,
                    gas: RCF
                };
                
                // Create and store the new marker
                const marker = Icons(
                    iconMap[newEstablishment.type] || Foods,
                    [20, 20],
                    [15, 30],
                    parseFloat(newEstablishment.lat),
                    parseFloat(newEstablishment.lng),
                    newEstablishment.name,
                    '#CD5C08'
                );

                if (marker) {
                    establishmentMarkersRef.current.push(marker);
                }

                // Update establishments state as an object
                setEstablishments(prev => ({
                    ...prev,
                    [newEstablishment.name]: {
                        ...newEstablishment,
                        location: `${newEstablishment.lat}, ${newEstablishment.lng}`
                    }
                }));

                if (tempMarker) {
                    mapRef.current.removeLayer(tempMarker);
                    setTempMarker(null);
                }

                setShowEstablishmentModal(false);
                setNewEstablishment({
                    name: '',
                    type: 'food',
                    lat: '',
                    lng: ''
                });
            } else {
                throw new Error('Failed to add establishment');
            }
        } catch (error) {
            console.error('Error adding establishment:', error);
            alert('Failed to add establishment. Please try again.');
        }
    }
};

  // Add establishment style configurations
  const establishmentStyles = {
    food: {
      iconSize: [15, 15],
      iconAnchor: [15, 30],
      textColor: '#CD5C08',
      fontSize: '12px',
      fontWeight: '200'
    },
    market: {
      iconSize: [15, 15],
      iconAnchor: [-6, 5],
      textColor: '#006633',
      fontSize: '12px',
      fontWeight: '200'
    },
    school: {
      iconSize: [15, 15],
      iconAnchor: [-6, 5],
      textColor: '#000000',
      fontSize: '12px',
      fontWeight: '200'
    },
    shop: {
      iconSize: [15, 15],
      iconAnchor: [-7, 10],
      textColor: '#006BFF',
      fontSize: '12px',
      fontWeight: '200'
    }
  };

  // Location-specific overrides
  const locationOverrides = {
    'Isang Cusina': {
      iconSize: [15, 15],
      iconAnchor: [15, 30],
      textColor: '#CD5C08',
      fontSize: '12px',
      fontWeight: '200'
     
    },
    'Jollibee': {
      
    },
    // Add more specific location overrides as needed
  };

  // Modify fetchEstablishments to handle object structure
  const fetchEstablishments = async () => {
    try {
        // Clear existing markers
        establishmentMarkersRef.current.forEach(marker => {
            if (mapRef.current && marker) {
                marker.removeFrom(mapRef.current);
            }
        });
        establishmentMarkersRef.current = [];

        const response = await fetch('http://localhost:5000/api/locations');
        if (response.ok) {
            const locations = await response.json();
            setEstablishments(locations); // Set the locations object directly
            
            // Create markers for each location
            Object.entries(locations).forEach(([name, data]) => {
                const { lat, lng, type } = data;
                const iconMap = {
                    food: Foods,
                    market: Market,
                    school: School,
                    shop: Shop,
                    gas: RCF
                };

                const marker = Icons(
                    iconMap[type] || Foods,
                    [20, 20],
                    [15, 30],
                    parseFloat(lat),
                    parseFloat(lng),
                    name,
                    '#333'
                );

                if (marker) {
                    establishmentMarkersRef.current.push(marker);
                }
            });
        }
    } catch (error) {
        console.error('Error fetching establishments:', error);
    }
};

  // Add the text marker function
  const addTextMarker = (lat, lng, text, rotation = 0, fontSize = '16px', color = 'black', backgroundColor = 'transparent', padding = '5px', borderRadius = '0px') => {
    L.marker([lat, lng], {
      icon: L.divIcon({
        className: 'text-marker',
        html: `
          <div style="
            font-size: ${fontSize};
            font-weight: bold;
            color: ${color};
            background-color: ${backgroundColor};
            padding: ${padding};
            border-radius: ${borderRadius};
            transform: rotate(${rotation}deg);
            white-space: nowrap;
          ">
            ${text}
          </div>
        `,
        iconSize: [100, 30],
      }),
    }).addTo(mapRef.current);
  };

  useEffect(() => {
    const initializeMap = async () => {
      try {
        if (!mapRef.current && containerRef.current) {
          // Initialize map first
          const [lat, lng] = locationState.state?.location ? 
            locationState.state.location.split(',').map(num => parseFloat(num.trim())) : 
            [13.699314763902745, 123.48868054239962];

          mapRef.current = L.map(containerRef.current).setView([lat, lng], 17);

          // Add tile layer
          L.tileLayer('https://tile.openstreetmap.bzh/ca/{z}/{x}/{y}.png', {
            maxZoom: 20,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }).addTo(mapRef.current);

          // Fetch and add establishments
          await fetchEstablishments();

          // Add text markers after map initialization
          addTextMarker(13.6989, 123.4856, 'Belen', -5, '13px', '#9F8383');
          addTextMarker(13.6994, 123.4876, 'Belen', -20, '13px', '#9F8383');
          addTextMarker(13.6990, 123.4819, 'Belen', 16, '13px', '#9F8383');
          addTextMarker(13.6995, 123.4882, 'Burgos', -98, '10px', '#9F8383');
          addTextMarker(13.6985, 123.4882, 'Burgos', -90, '10px', '#9F8383');
          addTextMarker(13.6974, 123.4848, 'Panday', -8, '13px', '#9F8383');
          addTextMarker(13.6978, 123.4875, 'Panday', -2, '13px', '#9F8383');
          addTextMarker(13.6978892611838, 123.49112321655518, 'Panday', -2, '12px', '#9F8383');
          addTextMarker(13.6966, 123.4848, 'San Juan Bautista(Pob)', -10, '10px', '#9F8383');
          addTextMarker(13.69689, 123.4877, 'San Juan Bautista (Pob)', -1, '10px', '#9F8383');
          addTextMarker(13.6969, 123.4898, 'San Juan Evangelista (Pob)', -1, '10px', '#9F8383');
          addTextMarker(13.6949, 123.4837, 'Mabini', -100, '13px', '#9F8383');
          addTextMarker(13.6993, 123.4896, 'La purisima', -6, '10px', '#9F8383');
          addTextMarker(13.6995, 123.4910, 'La purisima', -6, '10px', '#9F8383');
          addTextMarker(13.6997, 123.4928, 'La purisima', -6, '10px', '#9F8383');
          addTextMarker(13.69875, 123.4907, 'San Isidro', -1, '12px', '#9F8383');
          addTextMarker(13.6988, 13.6935, 'San Isidro', -1, '12px', '#9F8383');

          // If we have a report location, show it
          if (locationState.state?.reportId) {
            const response = await fetch(`http://localhost:5000/api/reports/${locationState.state.reportId}`);
            if (response.ok) {
              const report = await response.json();
              // Add marker for the report
              const reportMarker = L.marker([lat, lng], {
                icon: L.divIcon({
                  className: 'pulsing-marker',
                  html: '<div class="marker-dot"></div>',
                  iconSize: [20, 20]
                })
              }).addTo(mapRef.current);

              // Create and bind popup
              if (report) {
                const popupContent = createPopupContent(report);
                reportMarker.bindPopup(popupContent).openPopup();
              }

              // Debug logging
              console.log('Starting coordinates:', 13.699212250594186, 123.48870968405092);
              console.log('Destination coordinates:', lat, lng);
              
              const startNode = findNearestNode(13.699212250594186, 123.48870968405092);
              const endNode = findNearestNode(lat, lng);
              
              console.log('Start node:', startNode);
              console.log('End node:', endNode);
              console.log('Available nodes:', Object.keys(graph));
              
              const { path, distance } = dijkstra(graph, startNode, endNode);
              
              console.log('Path found:', path);
              console.log('Distance:', distance);

              if (path.length > 0) {
                drawPath(path);
                setPathInfo({
                  distance: distance.toFixed(2),
                  nodes: path
                });
              } else {
                console.error('No valid path found between nodes:', startNode, 'and', endNode);
                // Check if both nodes exist in the graph
                console.log('Start node exists:', graph.hasOwnProperty(startNode));
                console.log('End node exists:', graph.hasOwnProperty(endNode));
                // Check if there are connections from start node
                console.log('Start node connections:', graph[startNode]);
              }
            }
          }
        }
      } catch (error) {
        console.error('Map initialization error:', error);
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    initializeMap();
  }, [location, locationState.state?.reportId]);

  // Add this function inside the Map component
  const findNearestNode = (lat, lng) => {
    let nearestNode = null;
    let minDistance = Infinity;

    console.log('Finding nearest node for coordinates:', lat, lng);

    for (let nodeId in coordinates) {
      const [nodeLat, nodeLng] = coordinates[nodeId];
      // Use the Haversine formula for more accurate distance calculation
      const distance = calculateDistance(lat, lng, nodeLat, nodeLng);
      
      if (distance < minDistance) {
        minDistance = distance;
        nearestNode = nodeId;
      }
    }

    console.log('Nearest node found:', nearestNode, 'with distance:', minDistance, 'km');
    return nearestNode;
  };

  // Add this function inside the Map component
  const drawPath = (path) => {
    // Clear existing path and markers
    if (pathLayerRef.current) {
        mapRef.current.removeLayer(pathLayerRef.current);
    }
    if (markersLayerRef.current) {
        mapRef.current.removeLayer(markersLayerRef.current);
    }
    
    // Create layers
    pathLayerRef.current = L.layerGroup().addTo(mapRef.current);
    markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
    
    // Draw path segments
    for (let i = 0; i < path.length - 1; i++) {
        const [lat1, lng1] = coordinates[path[i]];
        const [lat2, lng2] = coordinates[path[i + 1]];
    
        // Draw path segment with solid red line
        L.polyline([[lat1, lng1], [lat2, lng2]], {
        color: '#FF0000',
        weight: 4,
        opacity: 0.8,
        smoothFactor: 1
        }).addTo(pathLayerRef.current);
    
        // Add node markers
        L.circle([lat1, lng1], {
        color: '#FF0000',
        fillColor: '#FF0000',
        fillOpacity: 0.7,
        radius: 5
        }).addTo(markersLayerRef.current);
    }
    
    // Add final node marker
    const [lastLat, lastLng] = coordinates[path[path.length - 1]];
    L.circle([lastLat, lastLng], {
        color: '#FF0000',
        fillColor: '#FF0000',
        fillOpacity: 0.7,
        radius: 5
    }).addTo(markersLayerRef.current);
    
    // Add path distance information
    let totalDistance = 0;
    const pathPoints = [];
    
    for (let i = 0; i < path.length - 1; i++) {
        const [lat1, lng1] = coordinates[path[i]];
        const [lat2, lng2] = coordinates[path[i + 1]];
        const distance = mapRef.current.distance([lat1, lng1], [lat2, lng2]);
        totalDistance += distance;
        pathPoints.push(path[i]);
    }
    pathPoints.push(path[path.length - 1]);

    // Update path information state
    setPathInfo({
        distance: (totalDistance / 1000).toFixed(2),
        nodes: pathPoints
    });
  };

  // Add this new function to handle manual coordinate input
  const handleCoordinateInput = (e) => {
    const value = e.target.value;
    const coords = value.split(',').map(coord => coord.trim());
    
    if (coords.length === 2 && coords.every(coord => !isNaN(coord) && Math.abs(coord) <= 180)) {
        const [lat, lng] = coords;
        setNewEstablishment(prev => ({
            ...prev,
            lat,
            lng
        }));

        if (tempMarker) {
            mapRef.current.removeLayer(tempMarker);
        }

        const marker = L.marker([lat, lng]).addTo(mapRef.current);
        setTempMarker(marker);
        mapRef.current.setView([lat, lng], 18);
    }
};

  // Inside your Map component where you create establishment markers
  const createEstablishmentMarker = (establishment) => {
    const iconHtml = `
      <div class="icon-container">
        <img 
          src="${getEstablishmentIcon(establishment.type)}" 
          class="establishment-icon" 
          alt="${establishment.type}"
        />
        <span class="icon-label">${establishment.name}</span>
      </div>
    `;

    const icon = L.divIcon({
      html: iconHtml,
      className: 'custom-icon',
      iconSize: null
    });

    return L.marker([establishment.lat, establishment.lng], { icon });
  };

  // Helper function to get icon URL based on establishment type
  const getEstablishmentIcon = (type) => {
    switch (type) {
      case 'food':
        return '/icons/restaurant.png';
      case 'market':
        return '/icons/market.png';
      case 'school':
        return '/icons/school.png';
      case 'shop':
        return '/icons/shop.png';
      case 'gas':
        return RCF;
      default:
        return '/icons/default.png';
    }
  };

  // Add this function to handle establishment deletion
  const handleDeleteEstablishment = async (name) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        const response = await fetch(`http://localhost:5000/api/locations/${name}`, {
          method: 'DELETE'
        });

        if (response.ok) {
          // Remove marker from map
          const markerToRemove = establishmentMarkersRef.current.find(
            marker => marker.options.establishmentName === name
          );
          if (markerToRemove) {
            mapRef.current.removeLayer(markerToRemove);
            establishmentMarkersRef.current = establishmentMarkersRef.current.filter(
              marker => marker.options.establishmentName !== name
            );
          }
          
          // Update establishments state
          setEstablishments(prev => {
            const newEstablishments = { ...prev };
            delete newEstablishments[name];
            return newEstablishments;
          });

          alert('Establishment deleted successfully');
        } else {
          throw new Error('Failed to delete establishment');
        }
      } catch (error) {
        console.error('Error deleting establishment:', error);
        alert('Failed to delete establishment');
      }
    }
  };

  // Add this function to handle establishment updates
  const handleUpdateEstablishment = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/locations/${editingEstablishment.name}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          location: `${editingEstablishment.lat}, ${editingEstablishment.lng}`,
          location_name: editingEstablishment.name,
          type: editingEstablishment.type
        })
      });

      if (response.ok) {
        // Remove old marker
        const markerToRemove = establishmentMarkersRef.current.find(
          marker => marker.options.establishmentName === editingEstablishment.name
        );
        if (markerToRemove) {
          mapRef.current.removeLayer(markerToRemove);
        }

        // Fetch updated establishments
        await fetchEstablishments();
        setShowEditModal(false);
        setEditingEstablishment(null);
        alert('Establishment updated successfully');
      } else {
        throw new Error('Failed to update establishment');
      }
    } catch (error) {
      console.error('Error updating establishment:', error);
      alert('Failed to update establishment');
    }
  };

  // Helper function to determine establishment type from icon URL
  const getEstablishmentType = (iconUrl) => {
    if (iconUrl === Foods) return 'food';
    if (iconUrl === Market) return 'market';
    if (iconUrl === School) return 'school';
    if (iconUrl === Shop) return 'shop';
    if (iconUrl === RCF) return 'gas';
    return iconUrl;
  };

  const isValidCoordinate = (lat, lng) => {
    return !isNaN(lat) && !isNaN(lng) && 
           Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  };

  return (
    <div className="container-fluid p-0">
      <div className="row g-0">
        {/* Sidebar */}
        <div className="col-md-3 bg-light border-end" style={{ height: '100vh', overflowY: 'auto' }}>
          <div className="p-4">
            <h4 className="mb-4 text-primary">Navigation Panel</h4>
            
            {/* Location Info */}
            <div className="card mb-4 shadow-sm">
              <div className="card-body">
                <h5 className="card-title text-secondary">Current Location</h5>
                <p className="card-text">
                  <i className="bi bi-geo-alt-fill text-danger me-2"></i>
                  {location || 'Loading...'}
                </p>
              </div>
            </div>

            {/* Legend */}
            <div className="card mb-4 shadow-sm">
              <div className="card-header bg-primary text-white">
                <h6 className="mb-0">Map Legend</h6>
              </div>
              <div className="card-body">
                <div className="d-flex align-items-center mb-2">
                  <img src={Foods} alt="Food" style={{ width: '20px', marginRight: '10px' }} />
                  <span>Food Establishments</span>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <img src={Market} alt="Market" style={{ width: '20px', marginRight: '10px' }} />
                  <span>Markets</span>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <img src={School} alt="School" style={{ width: '20px', marginRight: '10px' }} />
                  <span>Educational Institutions</span>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <img src={Shop} alt="Shop" style={{ width: '20px', marginRight: '10px' }} />
                  <span>Shops</span>
                </div>
                <div className="d-flex align-items-center">
                  <img src={RCF} alt="Gas" style={{ width: '20px', marginRight: '10px' }} />
                  <span>Gas Stations</span>
                </div>
              </div>
            </div>

            {/* Navigation Controls */}
            <div className="card shadow-sm mb-4">
              <div className="card-header bg-primary text-white">
                <h6 className="mb-0">Controls</h6>
              </div>
              <div className="card-body"> 
                <button 
                  className="btn btn-outline-primary mb-2 w-100"
                  onClick={() => window.history.back()}
                >
                  <i className="bi bi-arrow-left me-2"></i>
                  Back to Reports
                </button>
                <button 
                  className="btn btn-outline-success mb-2 w-100"
                  onClick={() => setShowEstablishmentModal(true)}
                >
                  <i className="bi bi-plus-circle me-2"></i>
                  Add Establishment
                </button>
                <button 
                  className="btn btn-outline-secondary w-100"
                  onClick={() => {
                    if (mapRef.current) {
                      mapRef.current.setView([13.699314763902745, 123.48868054239962], 17);
                    }
                  }}>
                  <i className="bi bi-house me-2"></i>
                  Reset View
                </button>
              </div>
            </div>

            {/* Path Information Panel */}
            {pathInfo.distance > 0 && (
              <div className="card shadow-sm">
                <div className="card-header bg-danger text-white">
                  <h6 className="mb-0">
                    <i className="bi bi-graph-up me-2"></i>
                    Shortest Path Information
                  </h6>
                </div>
                <div className="card-body">
                  <div className="mb-3">
                    <strong>Total Distance:</strong>
                    <span className="ms-2">{pathInfo.distance} km</span>
                  </div>
                  <div>
                    <strong>Path Sequence:</strong>
                    <div className="mt-2" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                      {pathInfo.nodes.map((node, index) => (
                        <div key={node} className="d-flex align-items-center mb-1">
                          <i className="bi bi-circle-fill text-danger me-2" style={{ fontSize: '8px' }}></i>
                          <span>Node {node}</span>
                          {index < pathInfo.nodes.length - 1 && (
                            <i className="bi bi-arrow-down ms-2" style={{ fontSize: '12px' }}></i>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Map Container */}
        <div className="col-md-9 position-relative">
          <div 
            ref={containerRef} 
            style={{ 
              height: '100vh',
              width: '100%'
            }}
          />
          
          {/* Loading Overlay */}
          {isLoading && (
            <div 
              className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
              style={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                zIndex: 1000
              }}
            >
              <div className="text-center">
                <div className="spinner-border text-primary mb-2" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <div>Loading map...</div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div 
              className="position-absolute top-50 start-50 translate-middle alert alert-danger"
              role="alert"
            >
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </div>
          )}
        </div>

        {/* Map Establishment Modal - Updated with custom styling */}
        <div className={`map-modal ${showEstablishmentModal ? 'show' : ''}`} 
             style={{ display: showEstablishmentModal ? 'block' : 'none' }}
             tabIndex="-1">
          <div className="map-modal-dialog">
            <div className="map-modal-content">
              <div className="map-modal-header">
                <h5 className="map-modal-title">
                  <i className="bi bi-building-add me-2"></i>
                  Add New Establishment
                </h5>
                <button type="button" className="map-modal-close" 
                  onClick={() => {
                    setShowEstablishmentModal(false);
                    if (tempMarker) {
                      mapRef.current.removeLayer(tempMarker);
                      setTempMarker(null);
                    }
                  }}
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
              <div className="map-modal-body">
                <div className="establishment-form">                  
                  <div className="form-floating mb-3">
                    <input 
                      type="text" 
                      className="form-control"
                      id="establishmentName" 
                      placeholder="Enter establishment name"
                      value={newEstablishment.name}
                      onChange={(e) => setNewEstablishment(prev => ({
                        ...prev,
                        name: e.target.value
                      }))}
                    />
                    <label htmlFor="establishmentName">Establishment Name</label>
                  </div>
                  
                  <div className="establishment-type-selector mb-3">
                    <label className="form-label d-block">Type of Establishment</label>
                    <div className="type-options">
                      {[
                        { value: 'food', icon: 'bi-cup-hot', label: 'Food' },
                        { value: 'market', icon: 'bi-shop', label: 'Market' },
                        { value: 'school', icon: 'bi-book', label: 'School' },
                        { value: 'shop', icon: 'bi-bag', label: 'Shop' },
                        { value: 'gas', icon: 'bi-fuel-pump', label: 'Gas Station' }
                      ].map(type => (
                        <div 
                          key={type.value}
                          className={`type-option ${newEstablishment.type === type.value ? 'selected' : ''}`}
                          onClick={() => setNewEstablishment(prev => ({ ...prev, type: type.value }))}
                        >
                          <i className={`bi ${type.icon}`}></i>
                          <span>{type.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-floating mb-3">
                    <input 
                        type="text" 
                        className="form-control"
                        id="coordinates"
                        placeholder="Enter coordinates"
                        value={`${newEstablishment.lat}${newEstablishment.lat && newEstablishment.lng ? ',' : ''} ${newEstablishment.lng}`}
                        onChange={(e) => handleCoordinateInput(e)}
                    />
                    <label htmlFor="coordinates">Coordinates (latitude, longitude)</label>
                </div>
                <div className="alert alert-info mb-3">
                    <i className="bi bi-info-circle-fill me-2"></i>
                    Enter the coordinates in format: latitude, longitude
                </div>
                </div>
              </div>
              <div className="map-modal-footer">
                <button 
                  type="button" 
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setShowEstablishmentModal(false);
                    if (tempMarker) {
                      mapRef.current.removeLayer(tempMarker);
                      setTempMarker(null);
                    }
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary"
                  onClick={handleAddEstablishment}
                  disabled={!newEstablishment.name || !newEstablishment.lat || !newEstablishment.lng}
                >
                  <i className="bi bi-plus-circle me-1"></i>
                  Add Establishment
                </button>
              </div>
            </div>
          </div>
        </div>
        {showEstablishmentModal && (
          <div className="map-modal-backdrop"></div>
        )}

        {/* Edit Establishment Modal */}
        {showEditModal && (
          <>
            <div className="map-modal show">
              <div className="map-modal-dialog">
                <div className="map-modal-content">
                  <div className="map-modal-header">
                    <h5 className="map-modal-title">
                      <i className="bi bi-pencil-square me-2"></i>
                      Edit Establishment
                    </h5>
                    <button 
                      type="button" 
                      className="map-modal-close"
                      onClick={() => {
                        setShowEditModal(false);
                        setEditingEstablishment(null);
                      }}
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                  <div className="map-modal-body">
                    <div className="establishment-form">
                      <div className="form-floating mb-3">
                        <input 
                          type="text"
                          className="form-control"
                          id="editEstablishmentName"
                          placeholder="Enter establishment name"
                          value={editingEstablishment?.name || ''}
                          onChange={(e) => setEditingEstablishment(prev => ({
                            ...prev,
                            name: e.target.value
                          }))}
                        />
                        <label htmlFor="editEstablishmentName">Establishment Name</label>
                      </div>

                      <div className="establishment-type-selector mb-3">
                        <label className="form-label">Type of Establishment</label>
                        <div className="type-options">
                          {[
                            { value: 'food', icon: 'bi-cup-hot', label: 'Food' },
                            { value: 'market', icon: 'bi-shop', label: 'Market' },
                            { value: 'school', icon: 'bi-book', label: 'School' },
                            { value: 'shop', icon: 'bi-bag', label: 'Shop' },
                            { value: 'gas', icon: 'bi-fuel-pump', label: 'Gas Station' }
                          ].map(type => (
                            <div 
                              key={type.value}
                              className={`type-option ${editingEstablishment?.type === type.value ? 'selected' : ''}`}
                              onClick={() => setEditingEstablishment(prev => ({
                                ...prev,
                                type: type.value
                              }))}
                            >
                              <i className={`bi ${type.icon}`}></i>
                              <span>{type.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="form-floating mb-3">
                        <input 
                          type="text"
                          className="form-control"
                          id="editCoordinates"
                          placeholder="Enter coordinates"
                          value={`${editingEstablishment?.lat || ''}, ${editingEstablishment?.lng || ''}`}
                          onChange={(e) => handleCoordinateInput(e)}
                        />
                        <label htmlFor="editCoordinates">Coordinates (latitude, longitude)</label>
                      </div>
                    </div>
                  </div>
                  <div className="map-modal-footer">
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary"
                      onClick={() => {
                        setShowEditModal(false);
                        setEditingEstablishment(null);
                      }}
                    >
                      Cancel
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-primary"
                      onClick={handleUpdateEstablishment}
                    >
                      <i className="bi bi-check-circle me-1"></i>
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="map-modal-backdrop"></div>
          </>
        )}
      </div>
    </div>
  );
};

export default Map;