## Package reads (GET list + detail)

| Run | Scenario | n | P50 ms | P95 ms | P99 ms | RPS | Error % |
|---|---|---:|---:|---:|---:|---:|---:|
| A | Mesh off / baseline | 3 | 57.0 | 178.9 | 318.7 | 114.7 | 0.00 |
| B | Mesh on / baseline | 3 | 101.7 | 379.1 | 501.5 | 85.3 | 0.00 |
| C | Mesh off / delay | 3 | 341.2 | 2560.1 | 2645.9 | 13.8 | 0.00 |
| D | Mesh on / delay | 3 | 2022.3 | 5013.1 | 5029.0 | 10.2 | 12.37 |
| E | Mesh off / error | 3 | 27.3 | 119.6 | 259.1 | 139.0 | 30.42 |
| F | Mesh on / error | 3 | 10.0 | 52.0 | 74.0 | 166.7 | 2.65 |

## Bookings (POST, booking-service -> package-service)

| Run | Scenario | n | P50 ms | P95 ms | P99 ms | RPS | Error % |
|---|---|---:|---:|---:|---:|---:|---:|
| A | Mesh off / baseline | 3 | 91.1 | 258.1 | 419.1 | 1.8 | 0.00 |
| B | Mesh on / baseline | 3 | 215.2 | 564.6 | 677.9 | 1.6 | 0.00 |
| C | Mesh off / delay | 3 | 2538.5 | 2620.7 | 2676.7 | 0.8 | 0.00 |
| D | Mesh on / delay | 3 | 483.6 | 2628.2 | 2665.1 | 0.8 | 0.00 |
| E | Mesh off / error | 3 | 53.3 | 132.3 | 231.0 | 1.9 | 28.32 |
| F | Mesh on / error | 3 | 21.8 | 46.2 | 91.2 | 1.9 | 29.07 |
