// GeoNames SA place coordinates (CC BY 4.0): https://www.geonames.org/export/
export type CityRegion = 'east' | 'west' | 'south' | 'north';
export type SaudiCity = { id: string; name: string; lat: number; lng: number; geoId: string; region?: CityRegion };
export const saudiCities: readonly SaudiCity[] = [
    {"id": "riyadh", "name": "الرياض", "geoId": "108410", "lat": 24.68773, "lng": 46.72185},
    {"id": "jeddah", "name": "جدة", "geoId": "105343", "region": "west", "lat": 21.49012, "lng": 39.18624},
    {"id": "makkah", "name": "مكة", "geoId": "104515", "region": "west", "lat": 21.42664, "lng": 39.82563},
    {"id": "taif", "name": "الطائف", "geoId": "107968", "region": "west", "lat": 21.27028, "lng": 40.41583},
    {"id": "medina", "name": "المدينة المنورة", "geoId": "109223", "region": "west", "lat": 24.46861, "lng": 39.61417},
    {"id": "dammam", "name": "الدمام", "geoId": "110336", "region": "east", "lat": 26.43442, "lng": 50.10326},
    {"id": "khobar", "name": "الخبر", "geoId": "109323", "region": "east", "lat": 26.27944, "lng": 50.20833},
    {"id": "jubail", "name": "الجبيل", "geoId": "109435", "region": "east", "lat": 27.0174, "lng": 49.62251},
    {"id": "hofuf", "name": "الهفوف", "geoId": "109571", "region": "east", "lat": 25.36467, "lng": 49.58764},
    {"id": "tabuk", "name": "تبوك", "geoId": "101628", "lat": 28.3998, "lng": 36.57151},
    {"id": "hail", "name": "حائل", "geoId": "106281", "lat": 27.52188, "lng": 41.69073},
    {"id": "buraydah", "name": "بريدة", "geoId": "107304", "lat": 26.32599, "lng": 43.97497},
    {"id": "abha", "name": "أبها", "geoId": "110690", "region": "south", "lat": 18.21639, "lng": 42.50528},
    {"id": "jazan", "name": "جازان", "geoId": "105299", "region": "south", "lat": 16.88917, "lng": 42.55111},
    {"id": "najran", "name": "نجران", "geoId": "103630", "region": "south", "lat": 17.49326, "lng": 44.12766},
    {"id": "yanbu", "name": "ينبع", "geoId": "100425", "region": "west", "lat": 24.08954, "lng": 38.0618},
    {"id": "arar", "name": "عرعر", "geoId": "108512", "region": "north", "lat": 30.97531, "lng": 41.03808},
    {"id": "sakaka", "name": "سكاكا", "geoId": "102527", "region": "north", "lat": 29.96974, "lng": 40.20641},
];
