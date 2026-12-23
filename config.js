// Before a public/monetized launch configure services with valid usage rights.
// Do not put private API credentials in this browser-side file; use a restricted
// public token or your own HTTPS proxy.
window.MAPROAM_CONFIG={
 topoUrl:'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
 topoAttribution:'Map data © OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)',
 // Local desktop beta uses the same imagery endpoint as Android.
 // On a public host set a licensed imageryUrl/imageryAttribution yourself.
 enableLocalDemoImagery:true,
 imageryUrl:'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
imageryAttribution:'Esri, Vantor, Earthstar Geographics, GIS User Community',
 imageryMaxNativeZoom:19,
 // Example authorized service URL template: .../tile/{z}/{y}/{x}?token=PUBLIC_TOKEN
 // Public release: provide licensed URLs with {lat}, {lon}; kind 'elevation' or 'topodata'.
 demProviders:[],
 // Free Open-Meteo endpoint ONLY on local non-commercial development.
 enableLocalDemoDEM:true
};
