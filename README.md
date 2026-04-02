# 🛰️ spatial-gis
### **Advanced Spatial Mapping & Parametric Geometry Showcase**

This repository is a technical demonstration of high-precision spatial data management and **Parametric Drafting** within a web environment. It showcases how to bridge the gap between "free-hand" GIS drawing and engineering-grade accuracy using real-time geometry manipulation.

---

## 🚀 Technical Highlights

* **Parametric Geometry Engine:** A core feature allowing users to override spatial coordinates via numerical distance inputs (meters). It uses **vector-bearing calculations** to shift vertices without distorting the intended angle.
* **Dynamic Spatial Feedback:** Real-time calculation of Geodesic distances and area using **Turf.js**, providing instant visual validation for every drawing action.
* **Ortho-Snapping Logic:** An integrated drafting assistant that snaps lines to 90-degree increments, ensuring perfectly orthogonal polygons (standardized shapes).
* **Vertex Intelligence:** Each vertex is indexed (1, 2, 3...) and tracked, allowing for granular manipulation of complex geometries within a **PostGIS** environment.
* **Monorepo Architecture:** Seamless integration between a **Next.js 14** frontend and a **NestJS** backend, optimized for spatial data persistence (SRID 4326).

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | [Next.js 14](https://nextjs.org/), Tailwind CSS, MapLibre GL |
| **Backend** | [NestJS](https://nestjs.com/), TypeORM (Spatial Support) |
| **Database** | PostgreSQL + [PostGIS Extension](https://postgis.net/) |
| **Geometry Logic** | [Turf.js](https://turfjs.org/) |

---

## 📁 Repository Structure

```text
spatial-gis/
├── frontend/     # Drafting Engine & Spatial Visualizer (Next.js)
└── backend/      # API Layer & PostGIS Geometry Management (NestJS)
```

---

## ⚙️ Quick Start

### **1. Spatial Database Setup**
The backend requires **PostgreSQL** with the **PostGIS** extension enabled to handle geometry types.
```sql
CREATE DATABASE spatial_db;
\c spatial_db;
CREATE EXTENSION postgis;
```

### **2. Installation**
Navigate to each directory and install dependencies:
```bash
# In /backend and /frontend
npm install
```

### **3. Running the Showcase**
1.  Start the **Backend** (NestJS): `npm run start:dev`
2.  Start the **Frontend** (Next.js): `npm run dev`
3.  Open [http://localhost:3000](http://localhost:3000)

---

## 🧠 Core Spatial Logic (The "Meat")

The most critical part of this showcase is the **Coordinate Propagation** logic. When an edge length is edited:
1.  The system identifies the anchor vertex ($V_n$) and the target vertex ($V_{n+1}$).
2.  It calculates the current **bearing** (angle) between them.
3.  It uses the new distance input ($d$) to compute the new coordinates for $V_{n+1}$ using:
    $$P_{new} = \text{destination}(V_n, d, \text{bearing})$$
4.  The entire polygon is re-rendered instantly, maintaining topological integrity and recalculating the total area ($m^2$).

---

## 🤝 Showcase Intent
This project is intended as a showcase for spatial methods. It demonstrates a robust pattern for building CAD-like precision tools on top of web-based mapping libraries.

---
**© 2026 spatial-gis | Engineered by Valey**
