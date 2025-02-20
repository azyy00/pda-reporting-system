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

const Map = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const locationState = useLocation();
  const location = locationState.state?.location;
  const mapRef = useRef(null);
  const containerRef = useRef(null);
  const routingControlRef = useRef(null); // Add this ref for routing control
  const markerRef = useRef(null); // Add this to store the marker reference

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
    if (!location) {
      setError('No location provided');
      setIsLoading(false);
      return;
    }

    const initializeMap = async () => {
      try {
        const [lat, lng] = location.split(', ').map(Number);
        if (isNaN(lat) || isNaN(lng)) {
          throw new Error('Invalid location coordinates');
        }

        if (!containerRef.current) {
          throw new Error('Map container not found');
        }

        if (mapRef.current) {
          mapRef.current.remove();
        }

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
                  <div style="min-width: 300px;">
                    <h4 class="bg-primary text-white p-2 mb-3" style="text-align: center;">Report Details</h4>
                    ${report.proof ? `
                      <div style="text-align: center; margin-bottom: 15px;">
                        <img 
                          src="${report.proof}"
                          alt="Report Image" 
                          style="
                            max-width: 100%;
                            height: 200px;
                            object-fit: cover;
                            border-radius: 4px;
                            margin-bottom: 10px;
                          "
                          onload="console.log('Image loaded successfully')"
                          onerror="
                            console.error('Image failed to load:', this.src);
                            this.parentElement.innerHTML='<div class=text-danger>Image not available</div>';
                          "
                        />
                      </div>
                    ` : '<div class="text-muted text-center py-2">No image attached</div>'}
                    <table class="table table-borderless mb-0">
                      <tbody>
                        <tr>
                          <td><strong>Client:</strong></td>
                          <td>${report.client_name}</td>
                        </tr>
                        <tr>
                          <td><strong>Date:</strong></td>
                          <td>${new Date(report.date).toLocaleDateString()}</td>
                        </tr>
                        <tr>
                          <td><strong>Address:</strong></td>
                          <td>${report.address}</td>
                        </tr>
                        <tr>
                          <td><strong>Contact:</strong></td>
                          <td>${report['contact no.']}</td>
                        </tr>
                        <tr>
                          <td><strong>Description:</strong></td>
                          <td>${report.service_description}</td>
                        </tr>
                        <tr>
                          <td><strong>Service:</strong></td>
                          <td>${report['nature of service']}</td>
                        </tr>
                        <tr>
                          <td><strong>Status:</strong></td>
                          <td>
                            <span class="badge" style="background-color: #ffc107; color: #000;">
                              Pending
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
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

                // Then add click handler
                reportMarker.on('click', () => {
                  reportMarker.openPopup();
                });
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

        // Update the routing control configuration
        routingControlRef.current = L.Routing.control({
          waypoints: [
            L.latLng(13.699314763902745, 123.48868054239962),
            L.latLng(lat, lng)
          ],
          routeWhileDragging: true,
          createMarker: function() { return null; },
          lineOptions: {
            styles: [{ 
                color: '#0d6efd', 
                opacity: 0.7, 
                weight: 5 
            }]
          },
          router: new L.Routing.OSRMv1({
            serviceUrl: 'https://router.project-osrm.org/route/v1',
            profile: 'driving'
          }),
          collapsible: true,
          showAlternatives: false,
          fitSelectedRoutes: false,
          position: 'topright',
          containerClassName: 'custom-routing-container',
          formatter: new L.Routing.Formatter({
            distanceTemplate: '{value} {unit}',
            timeTemplate: '{time}',
            unitNames: {
              meters: 'm',
              kilometers: 'km',
              yards: 'yd',
              miles: 'mi'
            },
            roundingSensitivity: 5
          })
        }).addTo(mapRef.current);

        routingControlRef.current.getContainer().className += ' custom-routing-container';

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
  }, [location, locationState.state?.reportId]);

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
            <div className="card shadow-sm">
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
      </div>
    </div>
  );
};

export default Map;