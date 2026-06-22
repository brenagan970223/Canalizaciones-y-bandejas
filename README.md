# Herramienta de Canalizaciones y Bandejas Portacables

Aplicación web para el dimensionamiento y verificación de canalizaciones eléctricas según la normativa colombiana **NTC 2050** y el **RETIE — Resolución 40117 de 2024**.

---

## Inicio rápido

```bash
cd app
npm install
npm run dev
# Abrir http://localhost:5173
```

---

## Herramientas

### 1. Verificador de Canalizaciones (conduit / tubería)

Calcula el llenado de tuberías eléctricas por tramo.

**Entradas por tramo:**
- Nombre del tramo
- Tipo de canalización: tubería (conduit) o bandeja escalera
- Conductores: tipo, calibre (mm² / AWG / kcmil), cantidad
- Altura de bandeja si aplica

**Resultado:**
- Tubería recomendada en pulgadas (½" → 6") con diámetro interior
- Área ocupada vs área disponible
- Porcentaje de ocupación con verificación normativa

**Reglas aplicadas — NTC 2050 Capítulo 9, Tabla 1:**
| Conductores | Factor máximo |
|---|---|
| 1 conductor | 53 % |
| 2 conductores | 31 % |
| 3 o más | 40 % |

---

### 2. Selector de Bandejas Portacables

Recomienda las dimensiones de bandeja portacables por tramo.

**Entradas por tramo:**
- Nombre del tramo
- Tipo de bandeja: Escalera / Fondo ventilado / Fondo sólido
- Altura de pared H (50, 80, 100, 150 mm)
- Conductores: tipo, calibre (mm² / AWG / kcmil), cantidad

**Resultado:**
- Ancho W recomendado (100 → 600 mm) y alto H seleccionado
- Diagrama de sección transversal con cotas W y H
- Porcentaje de ocupación y norma aplicada

**Reglas aplicadas:**

| Escenario | Norma | Criterio |
|---|---|---|
| Conductores < 4/0 AWG (< 107.21 mm²) | RETIE 2024 Tabla 3.17.6.2.a · NTC 2050 Art. 392.22(A) | Área total ≤ límite de tabla por ancho W |
| Conductores ≥ 4/0 AWG (≥ 107.21 mm²) | NTC 2050 Art. 392.22(A)(1) | Capa única: ΣOD ≤ W (escalera) / ΣOD ≤ 0.9W (fondo sólido) |
| Cables de control / señal | NTC 2050 Art. 392.22(A)(2) | Área ≤ 50% W×H, H máx. 150 mm (escalera) / 40% (fondo sólido) |
| PV Wire (solar DC) | NTC 2050 Art. 690.31(C)(2) | Área ≤ 50% W×H (escalera) / 40% (fondo sólido) |

---

## Calibres disponibles

Las dos herramientas aceptan tres sistemas de unidades con un toggle visible:

- **mm²** — 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 253.35 mm²
- **AWG** — 14 AWG → 4/0 AWG
- **kcmil** — 250, 300, 350, 500 MCM

Los diámetros exteriores con aislamiento corresponden a conductores tipo **THHN/THWN-2** (AWG) y **PV Wire / Solar** (mm²) según NTC 2050 Capítulo 9, Tabla 5.

---

## Sistema de proyectos

Cada proyecto contiene tramos de canalizaciones (conduit) **y** tramos de bandejas en un solo archivo.

| Acción | Descripción |
|---|---|
| **💾 Guardar** | Guarda el proyecto en el navegador (localStorage) |
| **📂 Proyectos** | Lista de proyectos guardados — cargar o eliminar |
| **⬇ Exportar** | Descarga el proyecto como archivo `.json` en el PC |
| **⬆ Importar** | Carga un archivo `.json` exportado previamente |
| **📄 Informe PDF** | Genera un informe unificado con todos los tramos calculados |

> Los proyectos guardados con **Guardar** persisten solo en el navegador actual.  
> Para usar el proyecto en otro equipo, use **Exportar / Importar**.

---

## Informe PDF

El botón **📄 Informe PDF** genera un documento HTML optimizado para impresión que contiene:

- Encabezado con nombre del proyecto y fecha
- **Sección 1** — tabla resumen de tramos de canalizaciones (si existen calculados)
- **Sección 2** — tabla resumen de tramos de bandejas (si existen calculados)
- Normativa de referencia al final

Al abrirse, el diálogo de impresión del navegador se activa automáticamente. Seleccionar **Guardar como PDF** en la impresora.

> Solo se incluyen en el informe los tramos que hayan sido calculados.

---

## Estructura del repositorio

```
├── app/                        # Aplicación React + Vite
│   └── src/
│       ├── components/
│       │   ├── BandejaSimple.jsx       # Selector de bandejas
│       │   └── ConduitCalculator.jsx   # Verificador de canalizaciones
│       ├── data/
│       │   ├── conduitData.js          # ODs de conductores y diámetros de tuberías
│       │   ├── fillTables.js           # Tablas RETIE 2024 §3.17.6.2
│       │   ├── ampacityTables.js       # Tablas de ampacidad NTC 2050 §310.15
│       │   ├── conductorData.js        # Resistencias y reactancias
│       │   └── egcTable.js             # Tabla EGC NTC 2050 §250.122
│       ├── hooks/
│       │   └── useProyectos.js         # Gestión de proyectos en localStorage
│       └── App.jsx                     # Estado global, proyectos, informe unificado
├── Pdf/
│   ├── NTC-2050.md                     # Código Eléctrico Colombiano (convertido)
│   ├── Resolución_40117_de_2024.md     # RETIE 2024 (convertido)
│   └── Libro2.md                       # Tablas de referencia del proyecto
└── Metodología de dimensionamiento y m.md   # Metodología técnica base
```

---

## Normativa de referencia

| Norma | Descripción |
|---|---|
| NTC 2050 (2a actualización) | Código Eléctrico Colombiano — adopta NFPA 70 / NEC 2017 |
| RETIE — Resolución 40117 de 2024 | Reglamento Técnico de Instalaciones Eléctricas |
| NTC 2050 Art. 392 | Bandejas portacables |
| NTC 2050 Cap. 9, Tabla 1 | Llenado de tuberías conduit |
| NTC 2050 Art. 310.15 | Ampacidad de conductores |
| NTC 2050 Art. 250.122 | Conductor de puesta a tierra (EGC) |
| NTC 2050 Art. 690.31 | Sistemas fotovoltaicos — cableado |
