import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Foods from '../assets/Food.png'; // Import the image
import Market from '../assets/supermarket.png'; 
import School from '../assets/school.png'; 
import Shop from '../assets/shop.png'; 
import RCF from '../assets/fuelgas.png';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/Map.css'; // Updated import path
import { motion, AnimatePresence } from 'framer-motion';
import { 
  getRouteToPoint,
  initializeGraphData,
  parseCoordinatePair
} from '../utils/algorithms.js';
import { resolveMediaSource } from '../utils/media.js';
import { apiUrl } from '../utils/api.js';

// Icons function for creating markers
const createIcon = (iconUrl, iconSize, iconAnchor, lat, lng, text, textColor = '#333') => {
  const icon = L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div class="icon-container">
        <img 
          src="${iconUrl}" 
          class="establishment-icon" 
          alt="${text}"
        />
        <span class="icon-label" style="color: ${textColor};">${text}</span>
      </div>
    `,
    iconSize: [120, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });

  const marker = L.marker([lat, lng], { icon });
  marker.options.establishmentName = text;
  
  marker.bindPopup(`
    <div class="leaflet-popup-content">
      <h3>${text}</h3>
      <div class="action-buttons">
        <button class="edit-btn" onclick="window.handleEditEstablishment('${text}')">
          <i class="bi bi-pencil"></i>
          Edit
        </button>
        <button class="delete-btn" onclick="window.handleDeleteEstablishment('${text}')">
          <i class="bi bi-trash"></i>
          Delete
        </button>
      </div>
    </div>
  `);

  return marker;
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entityMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };

    return entityMap[character] || character;
  });

const formatPopupDate = (value) => {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'No date';
  }

  return parsedDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const formatPopupService = (value) => {
  const rawValue = String(value || 'Service not specified')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();

  return escapeHtml(rawValue || 'Service not specified');
};

const getStatusBadge = (status) => {
  switch (status) {
    case 'working':
    case 'in-progress':
      return '<span class="report-status-badge report-status-in-progress">In Progress</span>';
    case 'completed':
      return '<span class="report-status-badge report-status-completed">Completed</span>';
    case 'pending':
    default:
      return '<span class="report-status-badge report-status-pending">Pending</span>';
  }
};

const createPopupContent = (report) => {
    const clientName = escapeHtml(report.client_name || 'Unknown client');
    const contactNumber = escapeHtml(report['contact no.'] || 'Not provided');
    const address = escapeHtml(report.address || 'No address provided');
    const serviceLabel = formatPopupService(report['nature of service']);
    const description = escapeHtml(report.service_description || 'No description provided');
    const formattedDate = escapeHtml(formatPopupDate(report.date));
    const plumberName = report.plumber_username ? escapeHtml(report.plumber_username) : '';
    const proofSource = resolveMediaSource(report.proof, report.proof_type);
    const proofMarkup = report.proof
        ? `
            <div class="report-popup-media">
                <img src="${proofSource}" alt="Report proof for ${clientName}" />
            </div>
        `
        : `
            <div class="report-popup-media report-popup-media-empty">
                <i class="bi bi-image"></i>
                <span>No proof image uploaded</span>
            </div>
        `;

    return `
        <div class="report-popup-card">
            <div class="report-popup-topbar">
                <span class="report-popup-kicker">Incident report</span>
                ${getStatusBadge(report.status)}
            </div>
            <div class="report-popup-title-row">
                <div class="report-popup-heading">
                    <h5>${clientName}</h5>
                    <p>${address}</p>
                </div>
                <span class="report-popup-date">${formattedDate}</span>
            </div>
            ${proofMarkup}
            <div class="report-popup-content">
                <div class="report-popup-facts">
                    <div class="report-popup-fact">
                        <span class="report-popup-label">Contact</span>
                        <strong>${contactNumber}</strong>
                    </div>
                    <div class="report-popup-fact">
                        <span class="report-popup-label">Service</span>
                        <strong>${serviceLabel}</strong>
                    </div>
                </div>
                <div class="report-popup-section">
                    <span class="report-popup-label">Description</span>
                    <p>${description}</p>
                </div>
                ${plumberName ? `
                    <div class="report-popup-note">
                        <i class="bi bi-person-check"></i>
                        <span>Assigned plumber: <strong>${plumberName}</strong></span>
                    </div>
                ` : `
                    <div class="report-popup-note report-popup-note-muted">
                        <i class="bi bi-hourglass-split"></i>
                        <span>Waiting for plumber assignment</span>
                    </div>
                `}
            </div>
        </div>
    `;
};

const iconMap = {
    'food': Foods,
    'market': Market,
    'school': School,
    'shop': Shop,
    'gas': RCF
};

const DEFAULT_MAP_CENTER = [13.699314763902745, 123.48868054239962];

const getEstimatedTravelMinutes = (distanceInKm) => {
  if (!Number.isFinite(distanceInKm) || distanceInKm <= 0) {
    return 0;
  }

  return Math.max(3, Math.round(distanceInKm * 4));
};

const ESTABLISHMENT_STYLES = {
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
  },
  gas: {
    iconSize: [15, 15],
    iconAnchor: [-7, 10],
    textColor: '#8B0000',
    fontSize: '12px',
    fontWeight: '200'
  }
};

const Map = () => {
  const [pathInfo, setPathInfo] = useState({ distance: 0, nodes: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const locationState = useLocation();
  const navigate = useNavigate();
  const location = locationState.state?.location;
  const reportFromState = locationState.state?.report;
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
  const establishmentsRef = useRef({});
  const [editingEstablishment, setEditingEstablishment] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [clickedLocation, setClickedLocation] = useState(null);
  const [showLegend, setShowLegend] = useState(true);
  const routeBoundsRef = useRef(null);

  const incidentCoordinates = parseCoordinatePair(reportFromState?.location || location);
  const routeDistanceKm = Number.parseFloat(pathInfo.distance) || 0;
  const routeNodeCount = pathInfo.nodes.length;
  const estimatedTravelMinutes = getEstimatedTravelMinutes(routeDistanceKm);
  const destinationLabel = reportFromState?.client_name || 'Selected incident';
  const destinationAddress = reportFromState?.address || location || 'Waiting for incident coordinates';
  const routeReady = routeDistanceKm > 0 && routeNodeCount > 0;

  const openReportFromMapPoint = useCallback((lat, lng) => {
    const formattedCoordinates = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    const today = new Date().toISOString().split('T')[0];

    navigate('/report', {
      state: {
        prefillLocation: formattedCoordinates,
        prefillDate: today,
        prefillAddress: '',
        prefillSource: 'map-click'
      }
    });
  }, [navigate]);

  useEffect(() => {
    establishmentsRef.current = establishments;
  }, [establishments]);

  const clearRouteLayers = useCallback(() => {
    if (!mapRef.current) {
      return;
    }

    if (pathLayerRef.current) {
      mapRef.current.removeLayer(pathLayerRef.current);
      pathLayerRef.current = null;
    }

    if (markersLayerRef.current) {
      mapRef.current.removeLayer(markersLayerRef.current);
      markersLayerRef.current = null;
    }
  }, []);

  const drawRoute = useCallback((route, nodeCoordinates) => {
    if (!mapRef.current) {
      return;
    }

    clearRouteLayers();

    const segmentLayers = [];
    const markerLayers = [];

    for (let index = 0; index < route.pathCoordinates.length - 1; index += 1) {
      const currentPoint = route.pathCoordinates[index];
      const nextPoint = route.pathCoordinates[index + 1];

      if (!currentPoint || !nextPoint) {
        continue;
      }

      segmentLayers.push(
        L.polyline([currentPoint, nextPoint], {
          color: '#dc3545',
          weight: 4,
          opacity: 0.9,
        })
      );
    }

    route.path
      .filter((nodeId) => nodeCoordinates[nodeId])
      .forEach((nodeId) => {
        const [lat, lng] = nodeCoordinates[nodeId];
        const nodeMarker = L.circleMarker([lat, lng], {
          radius: 5,
          fillColor: '#ff0000',
          color: '#000',
          weight: 1,
          opacity: 1,
          fillOpacity: 0.85,
        });

        nodeMarker.bindTooltip(nodeId);
        markerLayers.push(nodeMarker);
      });

    if (route.snappedPoint) {
      const [snappedLat, snappedLng] = route.snappedPoint;
      const snappedMarker = L.circleMarker([snappedLat, snappedLng], {
        radius: 6,
        fillColor: '#f59e0b',
        color: '#7c2d12',
        weight: 1,
        opacity: 1,
        fillOpacity: 0.9,
      });

      snappedMarker.bindTooltip('Road snap point');
      markerLayers.push(snappedMarker);
    }

    pathLayerRef.current = L.layerGroup(segmentLayers).addTo(mapRef.current);
    markersLayerRef.current = L.layerGroup(markerLayers).addTo(mapRef.current);
    routeBoundsRef.current = route.pathCoordinates.length > 1
      ? L.latLngBounds(route.pathCoordinates)
      : null;
  }, [clearRouteLayers]);

  const focusRoute = useCallback(() => {
    if (mapRef.current && routeBoundsRef.current && routeBoundsRef.current.isValid()) {
      mapRef.current.fitBounds(routeBoundsRef.current, { padding: [70, 70] });
    }
  }, []);

  const focusIncident = useCallback(() => {
    if (mapRef.current && incidentCoordinates) {
      mapRef.current.flyTo(incidentCoordinates, 18, { duration: 1.1 });
    }
  }, [incidentCoordinates]);

  const focusOffice = useCallback(() => {
    if (mapRef.current) {
      mapRef.current.flyTo(DEFAULT_MAP_CENTER, 17, { duration: 1.1 });
    }
  }, []);

  const copyRouteSummary = useCallback(async () => {
    if (!routeReady || !navigator?.clipboard) {
      return;
    }

    const routeSummary = [
      `Destination: ${destinationLabel}`,
      `Address: ${destinationAddress}`,
      `Distance: ${pathInfo.distance} km`,
      `ETA: ${estimatedTravelMinutes} min`,
      `Path: ${pathInfo.nodes.join(' -> ')}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(routeSummary);
    } catch (copyError) {
      console.error('Failed to copy route summary:', copyError);
    }
  }, [destinationAddress, destinationLabel, estimatedTravelMinutes, pathInfo.distance, pathInfo.nodes, routeReady]);

  const handleAddEstablishment = async () => {
    const lat = Number(newEstablishment.lat || clickedLocation?.lat);
    const lng = Number(newEstablishment.lng || clickedLocation?.lng);

    if (newEstablishment.name && isValidCoordinate(lat, lng)) {
      try {
        const response = await fetch(apiUrl('/api/locations'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            location: `${lat}, ${lng}`,
            location_name: newEstablishment.name,
            type: newEstablishment.type
          })
        });

        if (response.ok) {
          await fetchEstablishments();
          setShowEstablishmentModal(false);
          setClickedLocation(null);
          setNewEstablishment({
            name: '',
            type: 'food',
            lat: '',
            lng: ''
          });

          if (tempMarker && mapRef.current) {
            mapRef.current.removeLayer(tempMarker);
            setTempMarker(null);
          }
        } else {
          throw new Error('Failed to add establishment');
        }
      } catch (error) {
        console.error('Error adding establishment:', error);
        alert('Failed to add establishment. Please try again.');
      }
    } else {
      alert('Please provide a name and valid coordinates for the establishment.');
    }
  };

  // Modify fetchEstablishments to handle object structure
  const fetchEstablishments = useCallback(async () => {
    try {
        // Clear existing markers
        establishmentMarkersRef.current.forEach(marker => {
            if (mapRef.current && marker) {
                marker.removeFrom(mapRef.current);
            }
        });
        establishmentMarkersRef.current = [];

        const response = await fetch(apiUrl('/api/locations'));
        if (response.ok) {
            const locations = await response.json();
            setEstablishments(locations);
            establishmentsRef.current = locations;
            
            // Create markers for each location
            Object.entries(locations).forEach(([name, data]) => {
                const { lat, lng, type } = data;
                const iconUrl = iconMap[type] || Foods;
                
                const marker = createIcon(
                    iconUrl,
                    ESTABLISHMENT_STYLES[type]?.iconSize || [20, 20],
                    ESTABLISHMENT_STYLES[type]?.iconAnchor || [15, 30],
                    parseFloat(lat),
                    parseFloat(lng),
                    name,
                    ESTABLISHMENT_STYLES[type]?.textColor || '#333'
                );

                if (marker) {
                    marker.addTo(mapRef.current);
                    establishmentMarkersRef.current.push(marker);
                }
            });
        }
    } catch (error) {
        console.error('Error fetching establishments:', error);
    }
  }, []);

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

  const createReportMarker = (report, latlng) => {
    const reportIcon = L.divIcon({
        className: 'report-pin',
        html: '<i class="fas fa-exclamation"></i>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15]
    });

    const marker = L.marker(latlng, { icon: reportIcon });
    
    const popupContent = createPopupContent(report);

    marker.bindPopup(popupContent, {
        className: 'report-popup',
        maxWidth: 356,
        minWidth: 304,
        autoPan: true,
        closeButton: true
    });

    return marker;
  };

  useEffect(() => {
    const initializeMap = async () => {
      try {
        // Initialize graph data first
        const data = await initializeGraphData();
        if (!data || !data.coordinates || !data.graph) {
          throw new Error('Failed to initialize graph data - invalid data structure');
        }
        console.log('Graph data initialized:', data);

        if (!mapRef.current && containerRef.current) {
          // Initialize map after graph data is loaded
          const [lat, lng] = parseCoordinatePair(location) || DEFAULT_MAP_CENTER;

          mapRef.current = L.map(containerRef.current).setView([lat, lng], 17);

          // Add tile layer
          L.tileLayer('https://tile.openstreetmap.bzh/ca/{z}/{x}/{y}.png', {
            maxZoom: 20,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }).addTo(mapRef.current);

          // Add window function for edit establishment
          window.handleEditEstablishment = (name) => {
            const establishment = establishmentsRef.current[name];
            if (establishment) {
              setEditingEstablishment({
                name: name,
                lat: establishment.lat,
                lng: establishment.lng,
                type: establishment.type
              });
              setShowEditModal(true);
            }
          };

          // Add window function for delete establishment
          window.handleDeleteEstablishment = async (name) => {
            if (window.confirm(`Are you sure you want to delete ${name}?`)) {
              try {
                const response = await fetch(apiUrl(`/api/locations/${name}`), {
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
                alert('Failed to delete establishment. Please try again.');
              }
            }
          };

          // Add click handler to map
          mapRef.current.on('click', (e) => {
            const { lat, lng } = e.latlng;

            setClickedLocation({ lat, lng });
            setNewEstablishment((prev) => ({
              ...prev,
              name: '',
              type: 'food',
              lat: lat.toFixed(6),
              lng: lng.toFixed(6)
            }));

            const popupContent = `
              <div class="clicked-location-popup">
                <span class="clicked-location-kicker">Map action</span>
                <h6>Selected map point</h6>
                <p>Choose what you want to do with this exact location.</p>
                <div class="clicked-location-coordinates">
                  <i class="bi bi-geo-alt-fill"></i>
                  <span>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
                </div>
                <div class="clicked-location-actions">
                  <button class="btn btn-sm btn-primary clicked-location-report-btn">
                    <i class="bi bi-plus-circle"></i> Issue report here
                  </button>
                  <button class="btn btn-sm btn-outline-primary clicked-location-establishment-btn">
                    <i class="bi bi-building-add"></i> Add establishment
                  </button>
                </div>
              </div>
            `;

            const popup = L.popup()
              .setLatLng([lat, lng])
              .setContent(popupContent)
              .openOn(mapRef.current);

            setTimeout(() => {
              const container = popup.getElement();
              if (!container) return;

              const reportButton = container.querySelector('.clicked-location-report-btn');
              const establishmentButton = container.querySelector('.clicked-location-establishment-btn');

              if (reportButton) {
                reportButton.addEventListener('click', () => {
                  mapRef.current.closePopup();
                  openReportFromMapPoint(lat, lng);
                });
              }

              if (establishmentButton) {
                establishmentButton.addEventListener('click', () => {
                  mapRef.current.closePopup();
                  setClickedLocation({ lat, lng });
                  setShowEstablishmentModal(true);
                });
              }
            }, 100);
          });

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

          // If we have a report location, show it and open popup automatically
          if (reportFromState) {
            const report = reportFromState;
            console.log('Report coordinates:', report.location);
            
            if (!report.location) {
              console.error('No location data in report');
              return;
            }
            
            // Parse location string to get coordinates
            const reportCoordinates = parseCoordinatePair(report.location);
            
            if (!reportCoordinates) {
              console.error('Invalid coordinates in report:', report.location);
              return;
            }

            const [reportLat, reportLng] = reportCoordinates;

            // Add report marker with popup
            const reportMarker = createReportMarker(report, [reportLat, reportLng]);
            reportMarker.addTo(mapRef.current);

            // Automatically open the popup after a short delay to ensure map is ready
            setTimeout(() => {
              reportMarker.openPopup();
              // Center the map on the marker with some offset for the popup
              mapRef.current.setView([reportLat + 0.0005, reportLng], 18);
            }, 500);

            const route = getRouteToPoint({
              network: data.graph,
              nodeCoordinates: data.coordinates,
              startLat: DEFAULT_MAP_CENTER[0],
              startLng: DEFAULT_MAP_CENTER[1],
              endLat: reportLat,
              endLng: reportLng,
            });
            
            console.log('Calculated route:', route);
            
            if (route.path.length > 0 && Number.isFinite(route.distance)) {
                drawRoute(route, data.coordinates);
                
                setPathInfo({
                    distance: route.distance.toFixed(2),
                    nodes: route.displayNodes
                });
                
                const pathCoordinates = [DEFAULT_MAP_CENTER, ...route.pathCoordinates].filter(Boolean);
                
                if (pathCoordinates.length > 1) {
                    const bounds = L.latLngBounds(pathCoordinates);
                    mapRef.current.fitBounds(bounds, { padding: [50, 50] });
                }
            } else {
                console.error('No valid path found');
                clearRouteLayers();
                setPathInfo({
                    distance: '0',
                    nodes: []
                });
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
  }, [clearRouteLayers, drawRoute, fetchEstablishments, location, openReportFromMapPoint, reportFromState]);

  useEffect(() => () => {
    clearRouteLayers();

    if (mapRef.current) {
      mapRef.current.off();
      mapRef.current.remove();
      mapRef.current = null;
    }
  }, [clearRouteLayers]);

  const isValidCoordinate = (lat, lng) => {
    return !Number.isNaN(lat) && !Number.isNaN(lng) &&
           Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  };

  // Add this new function to handle manual coordinate input
  const handleCoordinateInput = (e) => {
    const value = e.target.value;
    const coords = value.split(',').map((coord) => coord.trim());

    if (coords.length === 2) {
        const lat = Number(coords[0]);
        const lng = Number(coords[1]);

        if (!isValidCoordinate(lat, lng)) {
            return;
        }

        if (e.target.id === 'editCoordinates') {
            setEditingEstablishment((prev) => ({
                ...prev,
                lat,
                lng
            }));
        } else {
            setNewEstablishment((prev) => ({
                ...prev,
                lat,
                lng
            }));
        }

        if (tempMarker) {
            mapRef.current.removeLayer(tempMarker);
        }

        const marker = L.marker([lat, lng]).addTo(mapRef.current);
        setTempMarker(marker);
        mapRef.current.setView([lat, lng], 18);
    }
  };

  // Add this function to handle establishment updates
  const handleUpdateEstablishment = async () => {
    try {
      const response = await fetch(apiUrl(`/api/locations/${editingEstablishment.name}`), {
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

  return (
    <div className="admin-map-page">
      <div className="admin-map-layout">
        <motion.aside
          className="admin-map-sidebar"
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <div className="admin-map-sidebar-scroll">
            <motion.section
              className="admin-map-card admin-map-card-spotlight"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.45 }}
            >
              <div className="admin-map-card-header">
                <div>
                  <span className="admin-map-card-kicker">Destination</span>
                  <h2>{destinationLabel}</h2>
                </div>
                <button type="button" className="admin-map-icon-button" onClick={focusIncident} disabled={!incidentCoordinates}>
                  <i className="bi bi-crosshair2"></i>
                </button>
              </div>
              <p className="admin-map-address">
                <i className="bi bi-geo-alt-fill"></i>
                {destinationAddress}
              </p>
              <div className="admin-map-metrics">
                <div className="admin-map-metric">
                  <span>Distance</span>
                  <strong>{routeReady ? `${pathInfo.distance} km` : '--'}</strong>
                </div>
                <div className="admin-map-metric">
                  <span>ETA</span>
                  <strong>{routeReady ? `${estimatedTravelMinutes} min` : '--'}</strong>
                </div>
                <div className="admin-map-metric">
                  <span>Route nodes</span>
                  <strong>{routeReady ? routeNodeCount : '--'}</strong>
                </div>
              </div>
            </motion.section>

            <motion.section
              className="admin-map-card"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.45 }}
            >
              <div className="admin-map-card-header">
                <div>
                  <span className="admin-map-card-kicker">Quick actions</span>
                  <h2>Operate the map faster</h2>
                </div>
              </div>
              <div className="admin-map-actions-grid">
                <button type="button" className="admin-map-action" onClick={() => window.history.back()}>
                  <i className="bi bi-arrow-left-circle"></i>
                  <span>Back to reports</span>
                </button>
                <button type="button" className="admin-map-action" onClick={focusRoute} disabled={!routeReady}>
                  <i className="bi bi-bounding-box-circles"></i>
                  <span>Fit route</span>
                </button>
                <button type="button" className="admin-map-action" onClick={focusIncident} disabled={!incidentCoordinates}>
                  <i className="bi bi-pin-map"></i>
                  <span>Focus incident</span>
                </button>
                <button type="button" className="admin-map-action" onClick={focusOffice}>
                  <i className="bi bi-house-door"></i>
                  <span>Office origin</span>
                </button>
                <button type="button" className="admin-map-action" onClick={copyRouteSummary} disabled={!routeReady}>
                  <i className="bi bi-clipboard-check"></i>
                  <span>Copy summary</span>
                </button>
                <button type="button" className="admin-map-action" onClick={() => setShowLegend((current) => !current)}>
                  <i className="bi bi-palette2"></i>
                  <span>{showLegend ? 'Hide legend' : 'Show legend'}</span>
                </button>
              </div>
            </motion.section>

            <AnimatePresence initial={false}>
              {showLegend && (
                <motion.section
                  className="admin-map-card"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  <div className="admin-map-card-header">
                    <div>
                      <span className="admin-map-card-kicker">Legend</span>
                      <h2>Map semantics</h2>
                    </div>
                  </div>
                  <div className="admin-map-legend">
                    {[
                      { src: Foods, label: 'Food establishments' },
                      { src: Market, label: 'Markets' },
                      { src: School, label: 'Educational institutions' },
                      { src: Shop, label: 'Shops' },
                      { src: RCF, label: 'Gas stations' },
                    ].map((item) => (
                      <div key={item.label} className="admin-map-legend-item">
                        <img src={item.src} alt={item.label} />
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

          </div>
        </motion.aside>

        <motion.section
          className="admin-map-stage"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          

          <div className="admin-map-canvas-shell">
            <div ref={containerRef} className="admin-map-canvas" />

            {isLoading && (
              <div className="admin-map-loading">
                <motion.div
                  className="admin-map-loading-card"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <div className="spinner-border text-primary mb-3" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <h3>Preparing the map workspace</h3>
                  <p>Loading graph data, establishments, and the latest route overlay.</p>
                </motion.div>
              </div>
            )}

            {error && (
              <div className="admin-map-error" role="alert">
                <i className="bi bi-exclamation-triangle-fill"></i>
                <span>{error}</span>
              </div>
            )}
          </div>
        </motion.section>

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
                    setClickedLocation(null);
                    setNewEstablishment({
                      name: '',
                      type: 'food',
                      lat: '',
                      lng: ''
                    });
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
                    setClickedLocation(null);
                    setNewEstablishment({
                      name: '',
                      type: 'food',
                      lat: '',
                      lng: ''
                    });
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
