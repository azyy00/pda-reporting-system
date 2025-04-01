import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import './styles/Pmap.css';
import Foods from '../assets/Food.png'; // Import the image
import Market from '../assets/supermarket.png'; 
import School from '../assets/school.png'; 
import Shop from '../assets/shop.png'; 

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
              'H1': [13.697165, 123.495206], 
              'Doña': [13.69817974029666, 123.49166487977112],
            'Grace': [13.698202744971873, 123.49085506336408],
            'LCC': [13.698150796792255, 123.48902188498839],
            'jolibee': [13.698268952008979, 123.48973535258801],
            'Isang Cusina': [13.699867325966405, 123.48813303572474],
            'Macdo': [13.696838185782298, 123.48649085735109],
            'Solid Metal': [13.697788095385784, 123.49002555916495],
            'Central': [13.69686180863905, 123.48773276231992],
            'PSU': [13.696319555810275, 123.48313839665808],
            '101': [13.696876356056952, 123.49032310435933],
            'Paborito': [13.699819359892137, 123.48995062357689],
            'St Paul': [13.698117851445376, 123.48691280872642],
            'Prime 1': [13.697871461891504, 123.48962974417067],
            'GCC': [13.69921252587411, 123.48872733544137],
            '7/11': [13.698281317958433, 123.48945546424207],
            'Motortrade': [13.696393698189283, 123.48910830744917]
    
  };

// Add the distance calculation function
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

const createPlumberPopupContent = (details) => {
    try {
        console.log('Report Details:', details); // Debug log to see what data we're receiving
        
        return `
            <div class="plumber-report-popup">
                <div class="plumber-popup-header">
                    <h5>Report Details</h5>
                </div>

                ${details.proof ? `
                    <div class="plumber-image-wrapper">
                        <img
                            src="${details.proof.startsWith('data:') ? details.proof : `data:image/jpeg;base64,${details.proof}`}"
                            alt="Report Image"
                            onerror="this.parentElement.style.display='none'"
                            style="max-width: 100%; height: auto;"
                        />
                    </div>
                ` : ''}

                <div class="plumber-popup-content">
                    <div class="plumber-status-row">
                        <span class="plumber-status-badge ${details.status === 'working' ? 'in-progress' : details.status}">
                            ${details.status === 'working' ? 'In Progress' : (details.status || 'N/A')}
                        </span>
                        <span class="plumber-date-text">
                            Date: ${details.date ? new Date(details.date).toLocaleDateString() : 'N/A'}
                        </span>
                    </div>

                    <div class="plumber-info-block">
                        <div class="mb-1">
                            <span class="plumber-field-label">Name:</span> 
                            <span class="fw-bold">${details.client_name || 'N/A'}</span>
                        </div>
                        <div class="small text-muted">
                            <span class="plumber-field-label">Contact:</span> 
                            ${details.contact_no || details['contact no.'] || 'N/A'}
                        </div>
                    </div>

                    <div class="plumber-info-block">
                        <div class="mb-1">
                            <span class="plumber-field-label">Address:</span> 
                            ${details.address || 'N/A'}
                        </div>
                        <div>
                            <span class="plumber-field-label">Service:</span> 
                            ${details['nature of service'] || details.service || 'N/A'}
                        </div>
                    </div>

                    <div class="plumber-description-block">
                        <span class="plumber-field-label">Details:</span> 
                        ${details.service_description || details.description || 'No details provided'}
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Error creating popup content:', error);
        return `
            <div class="plumber-report-popup">
                <div class="plumber-popup-header">
                    <h5>Error Loading Report</h5>
                </div>
                <div class="plumber-popup-content">
                    <div class="plumber-info-block">
                        <p>There was an error loading the report details. Please try again later.</p>
                    </div>
                </div>
            </div>
        `;
    }
};

const PlumberMap = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const locationState = useLocation();
    const navigate = useNavigate();
    const mapRef = useRef(null);
    const containerRef = useRef(null);
    const routingControlRef = useRef(null);
    const [pathInfo, setPathInfo] = useState({ distance: 0, nodes: [] });
    const [showPathInfo, setShowPathInfo] = useState(false);
    const pathLayerRef = useRef(null);
    const markersLayerRef = useRef(null);

    // Set default starting coordinates (PDA Office)
    const startingPoint = [13.699314763902745, 123.48868054239962];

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
      if (path.length > 0) {
        const [lastLat, lastLng] = coordinates[path[path.length - 1]];
        L.circle([lastLat, lastLng], {
          color: '#FF0000',
          fillColor: '#FF0000',
          fillOpacity: 0.7,
          radius: 5
        }).addTo(markersLayerRef.current);
      }
    };

    const Icons = (iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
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
        }).addTo(mapRef.current);

        // Add a simple popup without edit/delete buttons
        marker.bindPopup(`
            <div class="establishment-popup">
                <h3>${text}</h3>
                <div class="info-row">
                    <i class="bi bi-geo-alt"></i>
                    <span>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
                </div>
            </div>
        `);

        return marker;
    };

    const fetchAndDisplayEstablishments = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/locations');
            if (response.ok) {
                const locations = await response.json();
                
                // Create markers for each location
                Object.entries(locations).forEach(([name, data]) => {
                    const { lat, lng, type } = data;
                    const iconMap = {
                        food: Foods,
                        market: Market,
                        school: School,
                        shop: Shop
                    };

                    Icons(
                        iconMap[type] || Foods,
                        [20, 20],
                        [15, 30],
                        lat,
                        lng,
                        name,
                        '#333'
                    );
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
                    const [lat, lng] = locationState.state?.location ? 
                        locationState.state.location.split(',').map(num => parseFloat(num.trim())) : 
                        startingPoint;

                    // Initialize map first
                    mapRef.current = L.map(containerRef.current, {
                        zoomControl: false,
                        dragging: true,
                        tap: true,
                        touchZoom: true
                    }).setView([lat, lng], 17);

                    // Add zoom control
                    L.control.zoom({
                        position: 'bottomright'
                    }).addTo(mapRef.current);

                    // Add tile layer
                    L.tileLayer('https://tile.openstreetmap.bzh/ca/{z}/{x}/{y}.png', {
                              maxZoom: 20,
                              attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            }).addTo(mapRef.current);

                    // Add establishments to the map
                    await fetchAndDisplayEstablishments();

                    // Add PDA Office marker first
                    L.marker(startingPoint, {
                        icon: L.divIcon({
                            className: 'starting-marker',
                            html: '<div class="starting-dot"></div>',
                            iconSize: [20, 20]
                        })
                    })
                    .addTo(mapRef.current)
                    .bindPopup('PDA Office');

                    // Only add routing and destination marker if we have location
                    if (locationState.state?.location) {
                        // Add destination marker
                        const workMarker = L.marker([lat, lng], {
                            icon: L.divIcon({
                                className: 'pulsing-marker',
                                html: '<div class="marker-dot"></div>',
                                iconSize: [20, 20]
                            })
                        }).addTo(mapRef.current);

                        // Add popup if we have report details
                        if (locationState.state.reportDetails) {
                            const details = locationState.state.reportDetails;
                            const popupContent = createPlumberPopupContent(details);

                            workMarker.bindPopup(popupContent, {
                                maxWidth: 300,
                                className: 'pr-popup-container',
                                closeButton: true,
                                autoPan: true,
                                autoPanPadding: [10, 10]
                            });
                        }

                        const startNode = 'A1';
                        const endNode = findNearestNode(lat, lng);
                        const pathInfo = dijkstra(graph, startNode, endNode);
                        drawPath(pathInfo.path);
                    }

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
                }

                setIsLoading(false);
            } catch (error) {
                console.error('Map initialization error:', error);
                setError(error.message);
                setIsLoading(false);
            }
        };

        initializeMap();

        // Cleanup function
        return () => {
            if (mapRef.current) {
                if (routingControlRef.current) {
                    try {
                        mapRef.current.removeControl(routingControlRef.current);
                        routingControlRef.current = null;
                    } catch (error) {
                        console.error('Error removing routing control:', error);
                    }
                }
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [locationState.state]);

    const PathInfoOverlay = () => (
      <div
        className={`position-fixed ${showPathInfo ? 'bottom-0' : 'translate-y-full'}`}
        style={{
          left: 0,
          right: 0,
          background: 'white',
          borderTopLeftRadius: '15px',
          borderTopRightRadius: '15px',
          boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
          transition: 'transform 0.3s ease-in-out',
          transform: showPathInfo ? 'translateY(0)' : 'translateY(100%)',
          zIndex: 1000,
          maxHeight: '40vh',
          overflowY: 'auto'
        }}
      >
        {/* Path info content */}
        <div className="p-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="mb-0">Route Details</h6>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowPathInfo(false)}>
              <i className="bi bi-x"></i>
            </button>
          </div>
          <div className="mb-2">
            <strong>Distance:</strong> {pathInfo.distance} km
          </div>
          <div className="path-nodes">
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
    );

    return (
        <div className="map-app">
            <main className="main-content">
                <div className="map-view" ref={containerRef}></div>
                
                {pathInfo.distance > 0 && (
                  <>
                    <button
                      className="btn btn-danger rounded-circle position-fixed"
                      style={{
                        bottom: '80px',
                        right: '20px',
                        width: '50px',
                        height: '50px',
                        zIndex: 1001,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onClick={() => setShowPathInfo(!showPathInfo)}
                    >
                      <i className="bi bi-map"></i>
                    </button>
                    <PathInfoOverlay />
                  </>
                )}

                {isLoading && (
                    <div className="loading-overlay">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                )}

                <div className="action-panel">
                    <button 
                        className="btn-secondary"
                        onClick={() => navigate('/plumber/requests')}
                    >
                        <i className="bi bi-arrow-left"></i>
                        Back to Reports
                    </button>
                </div>
            </main>
        </div>
    );
};

export default PlumberMap;