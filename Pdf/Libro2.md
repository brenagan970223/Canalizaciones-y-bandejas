# Libro de Cálculo — Canalización Eléctrica
> Hoja: **11. Canalización** — Sistemas DC y AC (Solar Fotovoltaico + Interconexión)

---

## Fórmulas Utilizadas

| Fórmula | Expresión | Descripción |
|---|---|---|
| Sección transversal del conductor | `Ac = π × (d_ext / 2)²` | Área del conductor con aislamiento en mm² |
| Ocupación total conductores | `Ocup = Ac × Cantidad` | Suma de áreas de todos los conductores en mm² |
| Área sección conduit/tubería | `A_conduit = π × (d_int / 2)²` | Área interior de la tubería en mm² |
| Factor de ocupación (llenado) | `F = Ocup / A_conduit` | Relación entre área ocupada y área disponible (NEC: máx 40%) |
| Área conduit requerida | `A_conduit_req = Ocup / 0.40` | Área mínima de tubería para cumplir NEC 40% de llenado |

---

## Tabla de Referencia de Conductores

### Conductores Solar (PV Wire / THHN)

| Sección mm² | Diámetro exterior (mm) | Equivalente AWG | Diámetro THHN (mm) |
|---|---|---|---|
| 1.5 mm² | 4.74 | 14 AWG | 2.89 |
| 2.5 mm² | 5.21 | 12 AWG | 3.36 |
| 4 mm²   | 5.76 | 10 AWG | 4.21 |
| 6 mm²   | 6.34 | 8 AWG  | 5.53 |
| 10 mm²  | 7.33 | 6 AWG  | 6.47 |
| 16 mm²  | 8.44 | 4 AWG  | 8.23 |
| 25 mm²  | 10.31 | 2 AWG | 9.72 |
| 35 mm²  | 11.66 | 1 AWG | 11.05 |
| 50 mm²  | 13.58 | 1/0 AWG | 12.03 |
| 70 mm²  | 15.55 | 2/0 AWG | 13.12 |
| 95 mm²  | 17.94 | 3/0 AWG | 14.35 |
| 120 mm² | 19.96 | 4/0 AWG | 15.74 |
| 150 mm² | 22.23 | 250 MCM | 17.86 |
| 185 mm² | 24.72 | 300 MCM | 19.22 |
| 240 mm² | 31.31 | 350 MCM | 20.46 |
| 253.35 mm² | 34.85 | 500 MCM | 23.48 |

### Conductores THHN (solo diámetro exterior)

| AWG | Diámetro exterior (mm) |
|---|---|
| 14 AWG | 2.89 |
| 12 AWG | 3.36 |
| 10 AWG | 4.21 |
| 8 AWG  | 5.53 |
| 6 AWG  | 6.47 |
| 4 AWG  | 8.23 |
| 2 AWG  | 9.72 |
| 1 AWG  | 11.05 |
| 1/0 AWG | 12.03 |
| 2/0 AWG | 13.12 |
| 3/0 AWG | 14.35 |
| 4/0 AWG | 15.74 |
| 250 MCM | 17.86 |
| 300 MCM | 19.22 |
| 350 MCM | 20.46 |
| 500 MCM | 23.48 |

### Diámetros interiores de tuberías (referencia rápida)

| Tubería | Diámetro interior (mm) |
|---|---|
| 1/2" | 15.8 |
| 3/4" | 20.0 |
| 1"   | 25.0 |
| 1¼"  | 34.0 |
| 1½"  | 39.0 |
| 2"   | 50.0 |
| 2½"  | 62.0 |
| 3"   | 81.0 |
| 4"   | 104.0 |
| 6"   | 151.2 |

---

## Cálculos por Circuito

### SISTEMA DC — Paneles a Tablero DC (Circuito 1 — mayor carga)

#### Conductores

| Cable | Cantidad | Ø exterior (mm) | Sección Ac (mm²) | Ocupación (mm²) |
|---|---|---|---|---|
| 6 mm² (Solar) | 16 | 6.34 | 31.57 | 505.11 |
| 6 AWG (THHN)  | 1  | 6.47 | 32.88 | 32.88  |
| **TOTAL**     |    |      |       | **537.99** |

> **Fórmula aplicada:** `Ac = π × (6.34/2)² = 31.57 mm²` → `Ocup = 31.57 × 16 = 505.11 mm²`

#### Canalización seleccionada

| Tipo | Cantidad | Ø interior (mm) | Área disponible (mm²) | Ocupación de conductores |
|---|---|---|---|---|
| IMC / Coraza Liquid Tight 2" | 1 | 50 | 1963.50 | 27.40 % |

> **Verificación NEC:** `537.99 / 1963.50 = 27.4%` ≤ 40% ✔

---

### SISTEMA DC — Paneles a Tablero DC (Circuito 2 — menor carga)

#### Conductores

| Cable | Cantidad | Ø exterior (mm) | Sección Ac (mm²) | Ocupación (mm²) |
|---|---|---|---|---|
| 6 mm² (Solar) | 8 | 6.34 | 31.57 | 252.56 |
| 6 AWG (THHN)  | 1 | 6.47 | 32.88 | 32.88  |
| **TOTAL**     |   |      |       | **285.44** |

#### Canalización seleccionada

| Tipo | Cantidad | Ø interior (mm) | Área disponible (mm²) | Ocupación de conductores |
|---|---|---|---|---|
| Coraza Liquid Tight / IMC 2" | 1 | 50 | 1963.50 | 14.54 % |

> **Verificación NEC:** `285.44 / 1963.50 = 14.5%` ≤ 40% ✔
> **Nota:** Cambiar a tubería de 1/2" si se optimiza el recorrido.

---

### SISTEMA AC — Acometida Inversor 1-2 a Interconexión

#### Conductores

| Cable | Cantidad | Ø exterior (mm) | Sección Ac (mm²) | Ocupación (mm²) |
|---|---|---|---|---|
| 1/0 AWG | 3 | 12.03 | 113.66 | 340.99 |
| 6 AWG   | 1 | 6.47  | 32.88  | 32.88  |
| **TOTAL** |  |       |        | **373.87** |

#### Canalización seleccionada

| Tipo | Cantidad | Ø interior (mm) | Área disponible (mm²) | Ocupación de conductores |
|---|---|---|---|---|
| IMC 2" | 1 | 50 | 1963.50 | 19.04 % |

> **Verificación NEC:** `373.87 / 1963.50 = 19.0%` ≤ 40% ✔

---

### SISTEMA AC — Acometida por Inversor

#### Conductores

| Cable | Cantidad | Ø exterior (mm) | Sección Ac (mm²) | Ocupación (mm²) |
|---|---|---|---|---|
| 4 AWG | 3 | 8.23 | 53.20 | 159.59 |
| 6 AWG | 1 | 6.47 | 32.88 | 32.88  |
| **TOTAL** |  |     |      | **192.47** |

#### Canalización seleccionada

| Tipo | Cantidad | Ø interior (mm) | Área disponible (mm²) | Ocupación de conductores |
|---|---|---|---|---|
| Coraza Liquid Tight 2" | 1 | 50 | 1963.50 | 9.80 % |

> **Verificación NEC:** `192.47 / 1963.50 = 9.8%` ≤ 40% ✔

---

### SISTEMA AC — Acometida Inversor 2

#### Conductores

| Cable | Cantidad | Ø exterior (mm) | Sección Ac (mm²) | Ocupación (mm²) |
|---|---|---|---|---|
| 2 AWG | 4 | 9.72 | 74.20 | 296.81 |
| 4 AWG | 1 | 8.23 | 53.20 | 53.20  |
| **TOTAL** |  |     |      | **350.01** |

#### Canalización seleccionada

| Tipo | Cantidad | Ø interior (mm) | Área disponible (mm²) | Ocupación de conductores |
|---|---|---|---|---|
| Coraza Liquid Tight / PVC DB 2" | 1 | 50 | 1963.50 | 17.83 % |

> **Verificación NEC:** `350.01 / 1963.50 = 17.8%` ≤ 40% ✔

---

## Resumen General de Circuitos

| Circuito | Sistema | Conductores | Tubería | Llenado |
|---|---|---|---|---|
| Paneles → Tab. DC (cto. 1) | DC | 16×6mm² + 1×6AWG | IMC 2" | 27.4% ✔ |
| Paneles → Tab. DC (cto. 2) | DC | 8×6mm² + 1×6AWG  | IMC 2" | 14.5% ✔ |
| Acometida Inv. 1-2 → Intercon. | AC | 3×1/0AWG + 1×6AWG | IMC 2" | 19.0% ✔ |
| Acometida por Inversor | AC | 3×4AWG + 1×6AWG | Liquid Tight 2" | 9.8% ✔ |
| Acometida Inversor 2 | AC | 4×2AWG + 1×4AWG | Liquid Tight/PVC 2" | 17.8% ✔ |

---

## Notas Normativas

- **NEC / NTC 2050 — Llenado máximo de tuberías:** 40% del área interior para 3 o más conductores (Chapter 9, Table 1).
- **Área del conductor:** Se calcula usando el diámetro exterior total con aislamiento `Ac = π × (d_ext)² / 4`.
- **Área de tubería 2":** `A = π × (50/2)² = 1963.50 mm²` (diámetro interior 50 mm).
- Los cables tipo **PV Wire (Solar)** y **THHN** tienen diferentes diámetros exteriores para la misma sección — usar siempre el d_ext con aislamiento del catálogo del fabricante.
