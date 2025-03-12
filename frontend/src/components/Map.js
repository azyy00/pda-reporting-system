import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import Foods from '../assets/Food.png'; // Import the image
import Market from '../assets/supermarket.png'; 
import School from '../assets/school.png'; 
import Shop from '../assets/shop.png'; 
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/Map.css'; // Updated import path

// Update the routingStyle with Bootstrap-like styling
const routingStyle = `
    .leaflet-routing-container {
        background-color: white;
        border-radius: 8px;
        box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
        max-height: 300px;
        overflow-y: auto;
        width: 300px;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial;
        padding: 0;
    }

    .leaflet-routing-container h2 {
        font-size: 1.1rem;
        font-weight: 600;
        color: #fff;
        background-color: #0d6efd;
        padding: 0.75rem 1rem;
        margin: 0;
        border-radius: 8px 8px 0 0;
    }

    .leaflet-routing-container-hide {
        background: #0d6efd;
        border-radius: 4px;
    }

    .leaflet-routing-container.leaflet-routing-container-hide h2 {
        font-size: 0.9rem;
        border-radius: 4px;
    }

    .leaflet-routing-alt {
        padding: 1rem;
    }

    .leaflet-routing-alt tr {
        border-bottom: 1px solid #dee2e6;
    }

    .leaflet-routing-alt tr:hover {
        background-color: #f8f9fa;
    }

    .leaflet-routing-alt tr:last-child {
        border-bottom: none;
    }

    .leaflet-routing-alt td {
        padding: 0.75rem 0.5rem;
    }

    .leaflet-routing-alt-minimized {
        color: white;
        padding: 0.5rem 1rem;
    }

    .leaflet-routing-icon {
        filter: invert(46%) sepia(98%) saturate(2270%) hue-rotate(200deg) brightness(97%) contrast(98%);
        background-size: 20px;
        margin-right: 8px;
    }

    .leaflet-routing-container h3 {
        font-size: 0.9rem;
        color: #6c757d;
        padding: 0.5rem 1rem;
        margin: 0;
        border-bottom: 1px solid #dee2e6;
        background-color: #f8f9fa;
    }

    .leaflet-routing-summary {
        padding: 0.75rem 1rem;
        background-color: #e9ecef;
        border-bottom: 1px solid #dee2e6;
        font-size: 0.9rem;
        color: #495057;
    }

    /* Custom scrollbar */
    .leaflet-routing-container::-webkit-scrollbar {
        width: 8px;
    }

    .leaflet-routing-container::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 0 8px 8px 0;
    }

    .leaflet-routing-container::-webkit-scrollbar-thumb {
        background: #0d6efd;
        border-radius: 4px;
    }

    .leaflet-routing-container::-webkit-scrollbar-thumb:hover {
        background: #0b5ed7;
    }
`;

// Add these constants after the routingStyle definition
const graph = {
  "A1": { "A2": 1, "A3": 1 },
  "A2": { "B1": 1, "A1": 1, "A4": 1 },
  "A3": { "A1": 1, "B2": 1, "A7": 1, "B10": 1 },
  "A4": { "A2": 1, "A5": 1, "B6": 1 },
  "A5": { "A4": 1, "A6": 1, "A8": 1, "A10": 1 },
  "A6": { "A5": 1, "A7": 1 },
  "A7": { "A3": 1, "A8": 1, "A6": 1, "C4": 1 },
  "A8": { "A7": 1, "A9": 1, "A5": 1, "C5": 1 },
  "A9": { "A8": 1, "A10": 1, "D1": 1, "C9": 1 },
  "A10": { "A9": 1, "B6": 1, "A5": 1, "D4": 1 },
  "B1": { "B3": 1, "A2": 1, "B2": 1},
  "B2": { "B1": 1, "A3": 1, "C2": 1 },
  "B3": { "B5": 1, "B4": 1, "B1": 1 },
  "B4": { "B3": 1, "E2": 1, "B6": 1, "B7": 1 },
  "B5": { "F10": 1, "B3": 1 },
  "B6": { "B4": 1, "A4": 1, "A10": 1, "B8": 1 },
  "B7": { "B9": 1, "B4": 1, "B8": 1 },
  "B8": { "B7": 1, "B6": 1, "D4": 1, "D7": 1 },
  "B9": { "G1": 1, "B7": 1 },
  "B10": { "A3": 1, "C4": 1, "C1": 1 },
  "C1": { "C2": 1, "C3": 1, "B10": 1 },
  "C2": { "B2": 1, "C1": 1 },
  "C3": { "C1": 1},
  "C4": { "A7": 1, "B10": 1, "C6": 1, "C5": 1 },
  "C5": { "C4": 1, "A8": 1, "C7": 1, "C9": 1 },
  "C6": { "C4": 1, "C7": 1 },
  "C7": { "C5": 1, "C6": 1, "C8": 1 },
  "C8": { "C7": 1, "H1": 1 },
  "C9": { "C5": 1, "C10": 1, "A9": 1 },
  "C10":{ "C9": 1, "D1": 1, "D3": 1 },
  "D1": { "C10": 1, "A9": 1, "D2": 1, "D4": 1 },
  "D2": { "D5": 1, "D1": 1, "D3": 1 },
  "D3": { "C10": 1, "D2": 1, "G10": 1 },
  "D4": { "A10": 1, "B8": 1, "D5": 1, "D1": 1 },
  "D5": { "D4": 1, "D6": 1, "D2": 1 },
  "D6": { "D5": 1, "D7": 1 },
  "D7": { "D6": 1, "D8": 1, "B8": 1 },
  "D8": { "D7": 1, "D9": 1, "G4": 1 },
  "D9": { "D8": 1, "D10": 1, "G3": 1 },
  "D10": { "D9": 1, "E1": 1 },
  "E1": { "D10": 1, "E2": 1, "G1": 1, "F3": 1 },
  "E2": { "F9": 1, "E1": 1, "B4": 1 },
  "E3": { "F4": 1, "F10": 1, "F9": 1 },
  "E4": { "E5": 1, "F5": 1, "E7": 1 },
  "E5": { "E4": 1, "E6": 1 },
  "E6": { "E5": 1, "E7": 1, "E8": 1 },
  "E7": { "E4": 1, "E6": 1, "E9": 1 },
  "E8": { "E6": 1, "E9": 1, "E10": 1 },
  "E9": { "E7": 1, "E8": 1, "F1": 1 },
  "E10": { "E8": 1, "F1": 1, "F2": 1 },
  "F1": { "E10": 1, "E9": 1, "F3": 1 },
  "F2": { "E10": 1, "F3": 1 },
  "F3": { "F2": 1, "F1": 1, "E1": 1 },
  "F4": { "F5": 1, "E3": 1, "F7": 1 },
  "F5": { "E4": 1, "F4": 1, "F6": 1 },
  "F6": { "F5": 1, "F7": 1, "F8": 1 },
  "F7": { "F4": 1, "F6": 1 },
  "F8": { "F6": 1, "F9": 1 },
  "F9": { "F8": 1, "E2": 1, "E3": 1 },
  "F10": { "E3": 1, "B5": 1 },
  "G1": { "E1": 1, "B9": 1, "G2": 1 },
  "G2": { "G1": 1 },
  "G3": { "D9": 1 },
  "G4": { "D8": 1, "G5": 1 },
  "G5": { "G4": 1, "G6": 1 },
  "G6": { "G5": 1, "G7": 1 },
  "G7": { "G6": 1, "G8": 1 },
  "G8": { "G7": 1, "G9": 1 },
  "G9": { "G8": 1, "G10": 1 },
  "G10": { "D3": 1, "G9": 1 },
  "H1": { "C8": 1, "G10": 1 }
  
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
            'H1': [13.697165, 123.495206]
  
};

// Add this function before the Map component
function dijkstra(graph, start, end) {
  const distances = {};
  const previous = {};
  const unvisited = new Set();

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
    
    unvisited.delete(current);

    // Update distances to neighboring vertices
    for (let neighbor in graph[current]) {
      let distance = distances[current] + graph[current][neighbor];
      if (distance < distances[neighbor]) {
        distances[neighbor] = distance;
        previous[neighbor] = current;
      }
    }
  }

  // Reconstruct path
  const path = [];
  let current = end;
  while (current !== null) {
    path.unshift(current);
    current = previous[current];
  }

  return path;
}

const getStatusBadge = (status) => {
  switch(status) {
    case 'working':
      return '<span class="report-status-badge bg-primary text-white">In Progress</span>';
    case 'completed':
      return '<span class="report-status-badge bg-success text-white">Completed</span>';
    case 'pending':
    default:
      return '<span class="report-status-badge bg-warning text-dark">Pending</span>';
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

const Map = () => {
  // Add Icons function definition before state declarations
  const Icons = (iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
    if (!mapRef.current) return null;
    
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
  const routingControlRef = useRef(null); // Add this ref for routing control
  const markerRef = useRef(null); // Add this to store the marker reference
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

  const handleMapClick = (e) => {
    if (showEstablishmentModal) {
      if (tempMarker) {
        mapRef.current.removeLayer(tempMarker);
      }
      const marker = L.marker(e.latlng).addTo(mapRef.current);
      setTempMarker(marker);
      setNewEstablishment(prev => ({
        ...prev,
        lat: e.latlng.lat.toFixed(6),
        lng: e.latlng.lng.toFixed(6)
      }));
    }
  };

  const handleAddEstablishment = () => {
    if (newEstablishment.name && newEstablishment.lat && newEstablishment.lng) {
      const iconMap = {
        food: Foods,
        market: Market,
        school: School,
        shop: Shop
      };
      
      Icons(
        iconMap[newEstablishment.type],
        [20, 20],
        [15, 30],
        parseFloat(newEstablishment.lat),
        parseFloat(newEstablishment.lng),
        newEstablishment.name,
        '#000'
      );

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
    }
  };

  // Add the styles in a separate useEffect
  useEffect(() => {
    const styleSheet = document.createElement("style");
    styleSheet.innerText = routingStyle;
    document.head.appendChild(styleSheet);
    return () => {
      document.head.removeChild(styleSheet);
    };
  }, []);

  useEffect(() => {
    const initializeMap = async () => {
        try {
            // Set default center coordinates for MDRRMO Office
            const defaultLat = 13.699314763902745;
            const defaultLng = 123.48868054239962;

            if (!containerRef.current) {
                throw new Error('Map container not found');
            }

            if (mapRef.current) {
                mapRef.current.remove();
            }

            // Initialize map with default or provided location
            const [lat, lng] = location ? 
                location.split(', ').map(Number) : 
                [defaultLat, defaultLng];

            mapRef.current = L.map(containerRef.current, {
                center: [lat, lng],
                zoom: 17,
                maxZoom: 19,
                minZoom: 17,
                maxBounds: [
                    [13.68, 123.47],
                    [13.72, 123.50]
                ],
                maxBoundsViscosity: 1.0,
                zoomControl: false
            });

            L.tileLayer('https://tile.openstreetmap.bzh/ca/{z}/{x}/{y}.png', {
                maxZoom: 20,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(mapRef.current);

            Icons(Foods, [20, 20], [15, 30], 13.700180417677439, 123.48794953736363, 'Isang Cusina', '#CD5C08');
            Icons(Foods, [20, 20], [15, 30], 13.698309, 123.489842, 'Jollibee', '#CD5C08');
            Icons(Foods, [20, 20], [-20, 20], 13.6998,123.4901, 'Paborito', '#CD5C08');
            Icons(Foods, [20, 20], [1, 10], 13.6967,123.4865, 'Macdo', '#CD5C08');
            Icons(Foods, [20, 20], [2, 10], 13.6981, 123.4908, 'Graceland', '#CD5C08');
            Icons(Shop, [30, 30], [-7, 10], 13.6968,123.4903, '101', '#006BFF');
            Icons(Shop, [30, 30], [20, 10], 13.6981,123.4889, 'LCC', '#006BFF');
            Icons(Market, [30, 30], [-6, 5], 13.69814519585813, 123.48964060036022);
            Icons(School, [30, 30], [-6, 5], 13.69918264245446, 123.48871985313026);
            Icons(School, [30, 30], [ ], 13.6960,123.4871, 'Central School', 'black');
            Icons(School, [30, 30], [-2, 5], 13.6974,123.4823, 'Partido State University');
        
            // Function to add text at specific coordinates
            const addTextMarker = (lat, lng, text, rotation = 0, fontSize = '16px', color = 'black', backgroundColor = 'transparent', padding = '5px', borderRadius = '0px') => {
                L.marker([lat, lng], {
                icon: L.divIcon({
                    className: 'text-marker', // Optional CSS class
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
                    iconSize: [100, 30], // Adjust size as needed
                }),
                }).addTo(mapRef.current);
            };

            // Example: Add text at specific coordinates
            addTextMarker( 13.6989,123.4856, 'Belen', -5, '13px', '#9F8383'); 
            addTextMarker(13.6994,123.4876, 'Belen', -20, '13px', '#9F8383'); 
            addTextMarker( 13.6990, 123.4819, 'Belen', 16, '13px', '#9F8383'); 
            addTextMarker(13.6995,123.4882, 'Burgos', -98, '10px', '#9F8383'); 
            addTextMarker(13.6985,123.4882, 'Burgos', -90, '10px', '#9F8383'); 
            addTextMarker( 13.6974, 123.4848, 'Panday', -8, '13px', '#9F8383'); 
            addTextMarker( 13.6978,123.4875, 'Panday', -2, '13px', '#9F8383'); 
            addTextMarker( 13.6978892611838, 123.49112321655518, 'Panday', -2, '12px', '#9F8383'); 
            addTextMarker(13.6966, 123.4848, 'San Juan Bautista(Pob)', -10, '10px', '#9F8383');
            addTextMarker(13.69689,123.4877, 'San Juan Bautista (Pob)', -1, '10px', '#9F8383');
            addTextMarker(13.6969,123.4898, 'San Juan Evangelista (Pob)', -1, '10px', '#9F8383');
            addTextMarker( 13.6949, 123.4837, 'Mabini', -100, '13px', '#9F8383');
            addTextMarker( 13.6993,123.4896, 'La purisima', -6, '10px', '#9F8383');
            addTextMarker( 13.6995,123.4910, 'La purisima', -6, '10px', '#9F8383');
            addTextMarker( 13.6997,123.4928, 'La purisima', -6, '10px', '#9F8383');
            addTextMarker(13.69875,123.4907, 'San Isidro', -1, '12px', '#9F8383'); 
            addTextMarker(13.6988, 123.4935, 'San Isidro', -1, '12px', '#9F8383'); 
        
            // Fetch and display the specific report
            const fetchAndDisplayReport = async () => {
            try {
                if (locationState.state?.reportId) {
                console.log('Fetching report with ID:', locationState.state.reportId);
                const response = await fetch(`http://localhost:5000/api/reports/${locationState.state.reportId}`);
                
                if (response.ok) {
                    const report = await response.json();
                    console.log('Report data received:', {
                        id: report.id,
                        hasLocation: !!report.location,
                        hasProof: !!report.proof,
                        proofType: report.proof_type,
                    });

                    // Create a marker for the report location
                    const reportMarker = L.marker([lat, lng], {
                    icon: L.icon({
                        iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                        iconSize: [25, 41],
                        iconAnchor: [12, 41],
                        shadowSize: [41, 41]
                    })
                    }).addTo(mapRef.current);

                    // Store the marker reference
                    markerRef.current = reportMarker;

                    // Create popup content
                    const popupContent = `
  <div class="report-popup-container">
    <div class="report-popup-header">
      <h5 class="mb-0">Report Details</h5>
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
      <div class="d-flex justify-content-between align-items-center mb-3">
        ${getStatusBadge(report.status)}
        <span class="text-muted small">Date: ${new Date(report.date).toLocaleDateString()}</span>
      </div>

      ${getPlumberInfo(report)}

      <div class="report-info-block">
        <div class="fw-bold mb-1">
          <span class="report-field-label">Name:</span> ${report.client_name}
        </div>
        <div class="small text-muted">
          <span class="report-field-label">Contact:</span> ${report['contact no.']}
        </div>
      </div>

      <div class="report-info-block">
        <div class="mb-1">
          <span class="report-field-label">Address:</span> ${report.address}
        </div>
        <div>
          <span class="report-field-label">Service:</span> ${report['nature of service']}
        </div>
      </div>

      <div class="report-description-block">
        <span class="report-field-label">Details:</span> ${report.service_description}
      </div>

      ${report.status === 'completed' ? `
        <div class="completion-details mt-3">
          <div class="completion-info-block">
            <div><strong>Completed On:</strong> ${new Date(report.accomplish_date).toLocaleDateString()}</div>
            <div><strong>Service Time:</strong></div>
            <div class="ms-3">
              <small>Departure: ${report.departure_time}</small><br>
              <small>Arrival: ${report.arrival_time}</small>
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  </div>
`;

                    // First bind the popup
                    const popup = L.popup({
                    maxWidth: 400,
                    className: 'report-popup',
                    closeButton: true,
                    autoClose: false,
                    closeOnClick: false
                    }).setContent(popupContent);

                    reportMarker.bindPopup(popup);
                    
                    // Automatically open the popup after a short delay
                    setTimeout(() => {
                    reportMarker.openPopup();
                    }, 500); // 500ms delay to ensure smooth transition

                    // Center map on marker with some padding
                    const bounds = L.latLngBounds([lat, lng]);
                    bounds.extend([lat + 0.001, lng + 0.001]); // Add some padding
                    bounds.extend([lat - 0.001, lng - 0.001]); // Add some padding
                    mapRef.current.fitBounds(bounds);
                } else {
                    console.error('Failed to fetch report:', response.status);
                }
                } else {
                console.log('No reportId provided in location state');
                }
            } catch (error) {
                console.error('Error fetching report:', error);
            }
            };

            await fetchAndDisplayReport();

            // Add this function inside the Map component
            const findNearestNode = (lat, lng) => {
            let nearestNode = null;
            let minDistance = Infinity;
        
            for (let nodeId in coordinates) {
                const [nodeLat, nodeLng] = coordinates[nodeId];
                const distance = Math.sqrt(
                Math.pow(lat - nodeLat, 2) + Math.pow(lng - nodeLng, 2)
                );
                if (distance < minDistance) {
                minDistance = distance;
                nearestNode = nodeId;
                }
            }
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
            if (routingControlRef.current) {
                mapRef.current.removeControl(routingControlRef.current);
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
            
            // Update the routing initialization in useEffect
            if (location) {
            const [targetLat, targetLng] = location.split(', ').map(Number);
            const startNode = 'A1'; // Starting point (MDRRMO Office)
            const endNode = findNearestNode(targetLat, targetLng);
            
            // Find path using Dijkstra's algorithm
            const path = dijkstra(graph, startNode, endNode);
            
            // Draw only the shortest path
            drawPath(path);
            }

            console.log('Routing control added:', routingControlRef.current); // Debugging information
            setIsLoading(false);
        } catch (error) {
            console.error('Map initialization error:', error);
            setError(error.message || 'Failed to load map');
            setIsLoading(false);
        }
    };

    initializeMap();

    // Cleanup function
    return () => {
      if (routingControlRef.current) {
        // Remove routing control first
        try {
          routingControlRef.current.getPlan().setWaypoints([]);
          mapRef.current.removeControl(routingControlRef.current);
          routingControlRef.current = null;
        } catch (e) {
          console.error('Error cleaning up routing control:', e);
        }
      }
      
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      
      if (mapRef.current) {
        // Then remove the map
        try {
          mapRef.current.remove();
          mapRef.current = null;
        } catch (e) {
          console.error('Error cleaning up map:', e);
        }
      }
    };
  }, [location, locationState.state?.reportId, showEstablishmentModal]);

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
                <div className="d-flex align-items-center">
                  <img src={Shop} alt="Shop" style={{ width: '20px', marginRight: '10px' }} />
                  <span>Shops</span>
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
                  }}
                >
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
                        { value: 'shop', icon: 'bi-bag', label: 'Shop' }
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

                  <div className="location-picker mb-3">
                    <label className="form-label">
                      <i className="bi bi-geo-alt me-1"></i>
                      Location
                    </label>
                    <div className="location-info">
                      {newEstablishment.lat && newEstablishment.lng ? (
                        <>
                          <div className="coordinates">
                            <small className="text-muted">Latitude: {newEstablishment.lat}</small>
                            <small className="text-muted">Longitude: {newEstablishment.lng}</small>
                          </div>
                          <span className="location-status success">
                            <i className="bi bi-check-circle"></i> Location set
                          </span>
                        </>
                      ) : (
                        <div className="location-prompt">
                          <i className="bi bi-mouse"></i>
                          <span>Click on the map to set location</span>
                        </div>
                      )}
                    </div>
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
      </div>
    </div>
  );
};

export default Map;