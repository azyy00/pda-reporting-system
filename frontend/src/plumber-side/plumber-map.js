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

function dijkstra(graph, start, end) {
  const distances = {};
  const previous = {};
  const unvisited = new Set();

  for (let vertex in graph) {
    distances[vertex] = Infinity;
    previous[vertex] = null;
    unvisited.add(vertex);
  }
  distances[start] = 0;

  while (unvisited.size > 0) {
    let current = Array.from(unvisited).reduce((min, vertex) => 
      distances[vertex] < distances[min] ? vertex : min
    );

    if (current === end) break;
    unvisited.delete(current);

    for (let neighbor in graph[current]) {
      let distance = distances[current] + graph[current][neighbor];
      if (distance < distances[neighbor]) {
        distances[neighbor] = distance;
        previous[neighbor] = current;
      }
    }
  }

  const path = [];
  let current = end;
  while (current !== null) {
    path.unshift(current);
    current = previous[current];
  }

  return path;
}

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

    const drawPath = (path) => {
      if (pathLayerRef.current) {
        mapRef.current.removeLayer(pathLayerRef.current);
      }
      if (markersLayerRef.current) {
        mapRef.current.removeLayer(markersLayerRef.current);
      }
  
      pathLayerRef.current = L.layerGroup().addTo(mapRef.current);
      markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
  
      let totalDistance = 0;
      const pathPoints = [];
  
      for (let i = 0; i < path.length - 1; i++) {
        const [lat1, lng1] = coordinates[path[i]];
        const [lat2, lng2] = coordinates[path[i + 1]];
        
        L.polyline([[lat1, lng1], [lat2, lng2]], {
          color: '#FF0000',
          weight: 4,
          opacity: 0.8,
          smoothFactor: 1
        }).addTo(pathLayerRef.current);
  
        const distance = mapRef.current.distance([lat1, lng1], [lat2, lng2]);
        totalDistance += distance;
        pathPoints.push(path[i]);
      }
      pathPoints.push(path[path.length - 1]);
  
      setPathInfo({
        distance: (totalDistance / 1000).toFixed(2),
        nodes: pathPoints
      });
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
                            const Icons = (iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
                                const marker = L.marker([lat, lng], {
                                  icon: L.divIcon({
                                    className: 'icon-with-label',
                                    html: `<div style="display: flex; align-items: center;">
                                             <img src="${iconUrl}" style="width: ${iconSize[0]}px; height: ${iconSize[1]}px; margin-right: 5px;" />
                                             <span style="color: ${textColor};">${text}</span>
                                           </div>`,
                                    iconSize: [iconSize[0] + 50, iconSize[1]], // Adjust size as needed
                                    iconAnchor: [iconAnchor[0] + 25, iconAnchor[1]] // Adjust anchor as needed
                                  })
                                }).addTo(mapRef.current);
                      
                                return marker;
                              };
                      
                              Icons(Foods, [20, 20], [15, 30], 13.700180417677439, 123.48794953736363, 'Isang Cusina', '#CD5C08');
                              Icons(Foods, [20, 20], [15, 30], 13.698309, 123.489842, 'Jollibee', '#CD5C08');
                              Icons(Foods, [20, 20], [-20, 20], 13.6998,123.4901, 'Paborito', '#CD5C08');
                              Icons(Foods, [20, 20], [1, 10], 13.6967,123.4865, 'Macdo', '#CD5C08');
                              Icons(Foods, [20, 20], [2, 10], 13.6981, 123.4908, 'Graceland', '#CD5C08');
                              Icons(Shop, [30, 30], [-7, 10], 13.6968,123.4903, '101', '#006BFF');
                              Icons(Shop, [30, 30], [20, 10], 13.6981,123.4889, 'LCC', '#006BFF');
                              Icons(Market, [30, 30], [-6, 5], 13.69814519585813, 123.48964060036022);
                              Icons(School, [30, 30], [-6, 5], 13.69918264245446, 123.48871985313026);
                              Icons(School, [30, 30], [-2, 5], 13.6974,123.4823, 'Partido State University');
                              Icons(School, [30, 30], [ ], 13.6960,123.4871, 'Central School', 'black');
                            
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
                            const popupContent = `
                                <div class="incident-popup">
                                    ${details.proof ? `
                                        <div class="popup-image-container">
                                            <img 
                                                src="${details.proof.startsWith('data:') ? 
                                                    details.proof : 
                                                    `data:image/jpeg;base64,${details.proof}`}" 
                                                alt="Report Image"
                                                class="popup-img"
                                                onerror="this.style.display='none';this.parentElement.innerHTML='<div class=\'no-image-fallback\'>No image available</div>'"
                                            />
                                        </div>
                                    ` : ''}
                                    
                                    <div class="popup-content">
                                        <div class="popup-info-grid">
                                            <div class="popup-info-row">
                                                <div class="popup-info-item">
                                                    <span class="info-label">Name:</span>
                                                    <span class="info-value">${details.client_name}</span>
                                                </div>
                                                <div class="popup-info-item">
                                                    <span class="info-label">Contact:</span>
                                                    <span class="info-value">${details.contact_no}</span>
                                                </div>
                                            </div>
                                            
                                            <div class="popup-info-row">
                                                <div class="popup-info-item">
                                                    <span class="info-label">Service:</span>
                                                    <span class="info-value">${details.service}</span>
                                                </div>
                                                <div class="popup-info-item">
                                                    <span class="info-label">Date:</span>
                                                    <span class="info-value">${new Date(details.date).toLocaleDateString()}</span>
                                                </div>
                                            </div>

                                            <div class="popup-info-full">
                                                <span class="info-label">Address:</span>
                                                <span class="info-value">${details.address}</span>
                                            </div>

                                            ${details.service_description ? `
                                                <div class="popup-info-full">
                                                    <span class="info-label">Description:</span>
                                                    <span class="info-value description">${details.service_description}</span>
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                            `;

                            workMarker.bindPopup(popupContent, {
                                maxWidth: 280,
                                className: 'mobile-popup',
                                closeButton: true,
                                autoPan: true,
                                autoPanPadding: [50, 50]
                            }).openPopup();
                        }

                        const startNode = 'A1';
                        const endNode = findNearestNode(lat, lng);
                        const path = dijkstra(graph, startNode, endNode);
                        drawPath(path);
                        
                        // Remove or comment out the existing routing control code if you want to use only Dijkstra's path
                    }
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