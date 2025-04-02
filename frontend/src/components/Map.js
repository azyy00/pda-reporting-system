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
import { 
  graph, 
  coordinates, 
  calculateDistance, 
  dijkstra, 
  findNearestNode 
} from '../utils/algorithms.js';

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

              if (report) {
                const popupContent = createPopupContent(report);
                reportMarker.bindPopup(popupContent).openPopup();
              }

              // Use fixed starting point coordinates
              const startLat = 13.699212250594186;
              const startLng = 123.48870968405092;

              console.log('Starting coordinates:', startLat, startLng);
              console.log('Destination coordinates:', lat, lng);
              
              const startNode = findNearestNode(startLat, startLng);
              const endNode = findNearestNode(lat, lng);
              
              console.log('Start node:', startNode);
              console.log('End node:', endNode);
              
              if (startNode && endNode) {
                const { path, distance } = dijkstra(graph, startNode, endNode);
                
                console.log('Path found:', path);
                console.log('Distance:', distance);

                if (path.length > 0) {
                  drawPath(path);
                  setPathInfo({
                    distance: distance.toFixed(2),
                    nodes: path
                  });
                }
              } else {
                console.error('Could not find valid start or end nodes');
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