# Informe de la API pública de Mapa Reve

Fecha: 2026-12-11T12:53:29.812Z

## Operadores (CPOs)

- Ruta: `/cpos?limit=2`
- Respuesta: HTTP 200 · application/json · 0.7 KB · 901 ms
- Cabeceras de interés: `current-page: 1`, `link: <https://www.mapareve.es/api/external/v1/cpos?page=1&limit=2>; rel="first", <https://www.mapareve.es/api/external/v1/cpos?page=2&limit=2>; rel="next", <https://www.mapareve.es/api/external/v1/cpos?page=76&limit=2>; rel="last"`, `page-items: 2`, `total-count: 152`, `total-pages: 76`
- Estructura: array de 2

```json
[
  {
    "id": "0238e1df-384b-415b-a47c-c2adcad35ffa",
    "cif": "B56139215",
    "party_id": "ELC",
    "name": "CHARG-ELECTRA SPAIN SL ",
    "address": "Calle Serrano n 60",
    "country": "ES",
    "region": "28",
    "state": "13",
    "city": "Madrid",
    "city_code": "079",
    "postal_code": "28006",
    "phone": "661310245",
    "website": "www.go-electra.com",
    "last_updated": "2025-11-05T15:12:58.329Z"
  },
  {
    "id": "02528016-3c46-4857-87c2-4e442e2b61e5",
    "cif": "B15624646",
    "party_id": "912",
    "name": "Darsen Motor S.L.",
    "address": "Avenida das Mariñas 286",
    "country": "ES",
    "region": "15",
    "state": "12",
    "city": "Oleiros",
    "city_code": "058",
    "postal_code": "15172",
    "website": "www.porsche-acoruna.com",
    "last_updated": "2023-07-31T11:39:43.550Z",
    "confirmed_at": "2023-07-31T11:39:43.550Z"
  }
]
```

## Ubicaciones, page=0

- Ruta: `/locations?limit=2&page=0`
- Respuesta: HTTP 400 · application/json · 0.1 KB · 526 ms
- Estructura: objeto con claves: status_code, status_message, timestamp

```json
{
  "status_code": 2001,
  "status_message": "page no tiene un valor válido",
  "timestamp": "2026-12-11T12:53:32Z"
}
```

## Ubicaciones, page=1

- Ruta: `/locations?limit=2&page=1`
- Respuesta: HTTP 200 · application/json · 3.7 KB · 799 ms
- Cabeceras de interés: `current-page: 1`, `link: <https://www.mapareve.es/api/external/v1/locations?page=1&limit=2>; rel="first", <https://www.mapareve.es/api/external/v1/locations?page=2&limit=2>; rel="next", <https://www.mapareve.es/api/external/v1/locations?page=7308&limit=2>; rel="last"`, `page-items: 2`, `total-count: 14616`, `total-pages: 7308`
- Estructura: array de 2

```json
[
  {
    "id": "0008b082-0aa2-4d5c-800d-79ddfaa28af9",
    "country_code": "ES",
    "party_id": "ESX",
    "cpo_name": "ENDESA X WAY, S.L.",
    "version": "V22",
    "name": "SN2312120134",
    "address": "Ctra. de Utrera, 1, 41013 Montequinto,",
    "city": "Montequinto",
    "postal_code": "41013",
    "region": "41",
    "state": "01",
    "city_code": "091",
    "country": "ESP",
    "coordinates": {
      "latitude": "37.354083",
      "longitude": "-5.953212"
    },
    "evses": [
      {
        "id": "9d7378a6-8ce1-481b-86e4-279aa99f9fe9",
        "evse_id": "ES*ESX*ESN2312120134*1",
        "accessibility": "NODISPONIBLE",
        "capabilities": [
          "CHARGING_PROFILE_CAPABLE",
          "REMOTE_START_STOP_CAPABLE",
          "RESERVABLE",
          "RFID_READER",
          "UNLOCK_CAPABLE"
        ],
        "connectors": [
          {
            "id": "a610371b-1bda-4e9c-8d78-a035aabe9e45",
            "standard": "IEC_62196_T2_COMBO",
            "format": "SOCKET",
            "power_type": "DC",
            "max_electric_power": 150000,
            "max_voltage": 380,
            "max_amperage": 395,
            "last_static_updated": "2026-10-29T09:33:21.000Z"
          }
        ],
        "coordinates": {
          "latitude": "37.354083",
          "longitude": "-5.953212"
        },
        "physical_reference": "*ESN2312120134*1",
        "last_static_updated": "2026-12-10T22:08:13.680Z"
      },
      {
        "id": "626235ab-66d2-400c-912d-63da7c386313",
        "evse_id": "ES*ESX*ESN2312120134*2",
        "accessibility": "NODISPONIBLE",
        "capabilities": [
          "CHARGING_PROFILE_CAPABLE",
          "REMOTE_START_STOP_CAPABLE",
          "RESERVABLE",
          "RFID_READER",
          "UNLOCK_CAPABLE"
        ],
        "connectors": [
          {
            "id": "84322129-2b3e-457d-b9f8-ddbeebb12f2a",
            "standard": "IEC_62196_T2_COMBO",
            "format": "SOCKET",
            "power_type": "DC",
            "max_electric_power": 150000,
            "max_voltage": 380,
            "max_amperage": 395,
            "last_static_updated": "2026-10-29T09:33:21.000Z"
          }
        ],
        "coordinates": {
          "latitude": "37.354083",
          "longitude": "-5.953212"
        },
        "physical_reference": "*ESN2312120134*2",
        "last_static_updated": "2026-12-11T11:20:38.129Z"
      }
    ],
    "directions": [
      {
        "language": "ES",
        "text": "MARKET|Carrefour montequinto||| - Acceso Gratuito| - Estacionamiento Exterior - Planta 0 - Plaza no numerada - Acceso por A-376 - WC disponible - Adaptado a personas con movilidad reducida - Servicio de restauración cercano"
      },
      {
        "language": "ES",
        "text": "LCR 25/11/2026: WO 30314"
      }
    ],
    "owner": "ENDESA X WAY, S.L. - www.endesaxway.com",
    "time_zone": "Europe/Madrid",
    "opening_times": {
      "twentyfourseven": true
    },
    "charging_when_closed": true,
    "last_updated": "2026-12-11T11:20:38.128Z"
  },
  {
    "id": "0008eb32-d6c0-4485-a41f-1d81566db05b",
    "country_code": "ES",
    "party_id": "REP",
    "cpo_name": "REPSOL SOLUCIONES ENERGÉTICAS SA",
    "version": "V211",
    "name": "Repsol, Elorrio, Vía Pública",
    "address": "Nizeto Urkizu Kalea 4",
    "city": "Elorrio",
    "postal_code": "48230",
    "region": "48",
    "state": "16",
    "city_code": "032",
    "country": "ESP",
    "coordinates": {
      "latitude": "43.130332",
      "longitude": "-2.541078"
    },
    "evses": [
      {
        "id": "145c147d-b5b2-4fc2-b716-4db23d2a9173",
        "evse_id": "ES*REP*E3125*2",
        "accessibility": "NODISPONIBLE",
        "capabilities": [
          "REMOTE_START_STOP_CAPABLE",
          "RFID_READER"
        ],
        "connectors": [
          {
            "id": "84c7e233-0656-4f56-8ec5-83dc221836cb",
            "standard": "IEC_62196_T2",
            "format": "SOCKET",
            "power_type": "AC_3_PHASE",
            "max_electric_power": 22080,
            "max_voltage": 230,
            "max_amperage": 32,
            "last_static_updated": "2026-12-05T13:59:55.000Z"
          }
        ],
        "coordinates": {
          "latitude": "43.130332",
          "longitude": "-2.541078"
        },
        "physical_reference": "B",
        "last_static_updated": "2026-12-10T02:12:59.897Z"
      },
      {
        "id": "8fbdef07-5013-4f37-8915-ff373f969259",
        "evse_id": "ES*REP*E3125*1",
        "accessibility": "NODISPONIBLE",
        "capabilities": [
          "REMOTE_START_STOP_CAPABLE",
          "RFID_READER"
        ],
        "connectors": [
          {
            "id": "0480510c-2d90-414b-a359-af7e12a386ee",
            "standard": "IEC_62196_T2",
            "format": "SOCKET",
            "power_type": "AC_3_PHASE",
            "max_electric_power": 22080,
            "max_voltage": 230,
            "max_amperage": 32,
            "last_static_updated": "2026-12-05T13:59:55.000Z"
          }
        ],
        "coordinates": {
          "latitude": "43.130332",
          "longitude": "-2.541078"
        },
        "physical_reference": "A",
        "last_static_updated": "2026-12-10T02:12:59.901Z"
      }
    ],
    "owner": "REPSOL SOLUCIONES ENERGÉTICAS SA - WWW.REPSOL.COM",
    "time_zone": "Europe/Madrid",
    "charging_when_closed": true,
    "last_updated": "2026-12-05T14:00:58.459Z"
  }
]
```

## Tarifas de conectores, page=0

- Ruta: `/connectors/tariffs?limit=2&page=0`
- Respuesta: HTTP 400 · application/json · 0.1 KB · 203 ms
- Estructura: objeto con claves: status_code, status_message, timestamp

```json
{
  "status_code": 2001,
  "status_message": "page no tiene un valor válido",
  "timestamp": "2026-12-11T12:53:36Z"
}
```

## Tarifas de conectores, page=1

- Ruta: `/connectors/tariffs?limit=2&page=1`
- Respuesta: HTTP 200 · application/json · 2.0 KB · 1335 ms
- Cabeceras de interés: `current-page: 1`, `link: <https://www.mapareve.es/api/external/v1/connectors/tariffs?page=1&limit=2>; rel="first", <https://www.mapareve.es/api/external/v1/connectors/tariffs?page=2&limit=2>; rel="next", <https://www.mapareve.es/api/external/v1/connectors/tariffs?page=23056&limit=2>; rel="last"`, `page-items: 2`, `total-count: 46112`, `total-pages: 23056`
- Estructura: array de 2

```json
[
  {
    "evse_id": "a4def383-9e38-4f28-b35f-07579389c045",
    "connector_id": "000272da-498b-4223-b0aa-acf8962c41b6",
    "tariffs": [
      {
        "id": "1c7dca46-7df6-48ca-b184-13566050bd9d",
        "currency": "EUR",
        "start_date_time": "2025-02-27T23:00:00.000Z",
        "end_date_time": "2099-02-28T22:59:59.000Z",
        "elements": [
          {
            "price_components": [
              {
                "type": "FLAT",
                "price": 0.8265,
                "vat": 21,
                "step_size": 1
              }
            ],
            "restrictions": {
              "reservation": "RESERVATION_EXPIRES"
            }
          },
          {
            "price_components": [
              {
                "type": "FLAT",
                "price": 0,
                "vat": 21,
                "step_size": 1
              }
            ]
          },
          {
            "price_components": [
              {
                "type": "ENERGY",
                "price": 0.387,
                "vat": 21,
                "step_size": 1
              }
            ]
          },
          {
            "price_components": [
              {
                "type": "PARKING_TIME",
                "price": 0,
                "vat": 21,
                "step_size": 60
              }
            ],
            "restrictions": {
              "max_duration": 1860
            }
          },
          {
            "price_components": [
              {
                "type": "PARKING_TIME",
                "price": 2.478,
                "vat": 21,
                "step_size": 60
              }
            ],
            "restrictions": {
              "min_duration": 1860,
              "max_duration": 600000
            }
          }
        ],
        "last_tariff_updated": "2025-12-17T10:45:16.085Z"
      }
    ],
    "last_tariff_updated": "2025-12-17T10:45:16.085Z"
  },
  {
    "evse_id": "0f079cac-dbcd-488d-ad39-ce79cac8d7ef",
    "connector_id": "00037fa5-f73d-4514-8a1b-6512b7e020ad",
    "tariffs": [
      {
        "id": "55f9b764-b76c-49bb-a937-e5edd89a3177",
        "currency": "EUR",
        "elements": [
          {
            "price_components": [
              {
                "type": "ENERGY",
                "price": 0.334,
                "vat": 21,
                "step_size": 1
              },
              {
                "type": "PARKING_TIME",
                "price": 1.482,
                "vat": 21,
                "step_size": 1
              }
            ],
            "restrictions": {
              "start_date": "2025-11-19"
            }
          },
          {
            "price_components": [
              {
                "type": "ENERGY",
                "price": 0.314,
                "vat": 21,
                "step_size": 1
              },
              {
                "type": "PARKING_TIME",
                "price": 1.482,
                "vat": 21,
                "step_size": 1
              }
            ],
            "restrictions": {
              "start_date": "2023-12-04",
              "end_date": "2024-12-05"
            }
          },
          {
            "price_components": [
              {
                "type": "ENERGY",
                "price": 0.314,
                "vat": 21,
                "step_size": 1
              },
              {
                "type": "PARKING_TIME",
                "price": 1.482,
                "vat": 21,
                "step_size": 1
              }
            ],
            "restrictions": {
              "start_date": "2024-12-05",
              "end_date": "2025-10-29"
            }
          },
          {
            "price_components": [
              {
                "type": "ENERGY",
                "price": 0.334,
                "vat": 21,
                "step_size": 1
              },
              {
                "type": "PARKING_TIME",
                "price": 1.482,
                "vat": 21,
                "step_size": 1
              }
            ],
            "restrictions": {
              "start_date": "2025-10-29",
              "end_date": "2025-11-19"
            }
          }
        ],
        "last_tariff_updated": "2026-09-03T02:23:46.617Z"
      }
    ],
    "last_tariff_updated": "2026-09-03T02:23:46.617Z"
  }
]
```

## Estado operativo, page=1

- Ruta: `/evses/operational_status?limit=2&page=1`
- Respuesta: HTTP 200 · application/json · 0.3 KB · 850 ms
- Cabeceras de interés: `current-page: 1`, `link: <https://www.mapareve.es/api/external/v1/evses/operational_status?page=1&limit=2>; rel="first", <https://www.mapareve.es/api/external/v1/evses/operational_status?page=2&limit=2>; rel="next", <https://www.mapareve.es/api/external/v1/evses/operational_status?page=22413&limit=2>; rel="last"`, `page-items: 2`, `total-count: 44826`, `total-pages: 22413`
- Estructura: array de 2

```json
[
  {
    "id": "00031286-1e9b-4f68-b515-80eb6320b23a",
    "evse_id": "ES*ESX*ESN2210112430*3",
    "operational_status": true,
    "last_operational_status_updated": "2026-12-10T23:38:11.426Z"
  },
  {
    "id": "00068563-3f46-44fa-8fa9-82a0fa66db7b",
    "evse_id": "ES*ZUN*E3903ER03",
    "operational_status": true,
    "last_operational_status_updated": "2026-12-10T17:50:51.252Z"
  }
]
```
